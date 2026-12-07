#!/usr/bin/env node
/** vf — Remotion Video Factory komut satırı. OpenCode komutları bu CLI'yi çağırır. */
import fs from "node:fs/promises";
import path from "node:path";
import { Command } from "commander";
import { config } from "../core/config";
import { log } from "../core/logger";
import { FORMAT_PRESETS, TEMPLATE_IDS } from "../core/schema";
import { TEMPLATE_META } from "../scene-engine/templateMeta";
import { NotApprovedError, type BuildStep, buildProject } from "../project/build";
import { approve, editScene, setSettings, translateProject } from "../project/ops";
import { createFromInput, runAll } from "../project/pipeline";
import { listProjects, listVersions, loadProject, readLicenses, resolveProject, restoreVersion, setCurrent } from "../project/store";
import { PreflightError, renderProject } from "../render/render";
import { qcProject } from "../qc/fix";
import { reportMarkdown } from "../qc/checks";
import { addMedia, generateAmbient, generateSfx, listMedia, verifyLibrary } from "../media/library";
import { installVoice, listRemoteVoices } from "../providers/tts/piperVoices";
import { formatDoctor, runDoctor } from "./doctor";

const program = new Command();
program.name("vf").description("Remotion Video Factory").version("1.0.0");

function summarizePlan(pf: Awaited<ReturnType<typeof loadProject>>) {
  const total = pf.scenes.at(-1)?.endSec ?? 0;
  console.log(`\nBaşlık: ${pf.settings.title}\nŞablon: ${pf.settings.template} · ${pf.settings.width}x${pf.settings.height} @${pf.settings.fps} · dil=${pf.settings.language} · toplam ${total.toFixed(1)}s (üst sınır ${Math.min(pf.settings.targetDurationSec, pf.settings.maxDurationSec)}s)\n`);
  for (const s of pf.scenes) console.log(`  ${s.id}  ${s.startSec.toFixed(1).padStart(5)}–${s.endSec.toFixed(1).padEnd(5)}s  ${s.title}\n       ${s.narration.slice(0, 110)}${s.narration.length > 110 ? "…" : ""}`);
  console.log();
}

async function handle<T>(fn: () => Promise<T>) {
  try {
    return await fn();
  } catch (e) {
    const err = e as Error;
    log.error(`${err.name !== "Error" ? err.name + ": " : ""}${err.message}`);
    if (process.env.VF_LOG_LEVEL === "debug") console.error(err.stack);
    process.exitCode = err instanceof NotApprovedError ? 3 : err instanceof PreflightError ? 4 : 1;
  }
}

program.command("doctor").description("Sistem gereksinimlerini denetler").action(() => handle(async () => {
  const items = await runDoctor();
  console.log(formatDoctor(items));
  if (items.some((i) => i.status === "fail" && i.required)) process.exitCode = 1;
}));

program.command("templates").description("Şablonları listeler").action(() => {
  for (const id of TEMPLATE_IDS) console.log(`${id.padEnd(18)} ${TEMPLATE_META[id].description}`);
  console.log(`\nFormatlar: ${Object.entries(FORMAT_PRESETS).map(([k, v]) => `${k}=${v.width}x${v.height}`).join(", ")}`);
});

program.command("create [topic...]").description("Yeni proje: konu/metin/taslak → senaryo → sahne planı (AUTO modda tüm hat çalışır)")
  .option("--text-file <file>", "kaynak metin dosyası")
  .option("--draft <file>", "hazır senaryo taslağı (JSON)")
  .option("--title <t>")
  .option("-d, --duration <sec>", "hedef süre (en çok 60)", "45")
  .option("-t, --template <id>", "şablon", "cinematic")
  .option("-f, --format <preset>", "vertical|landscape|square|4k-landscape|4k-vertical", "vertical")
  .option("--fps <n>", "kare hızı", "30")
  .option("-l, --lang <code>", "dil kodu (tr, en...)")
  .option("--mode <m>", "auto | approval", "auto")
  .option("--gender <g>", "female | male", "female")
  .option("--style <s>", "energetic | serious | documentary | friendly", "documentary")
  .option("--no-voice", "seslendirmeyi AÇIKÇA kapat (sessiz anlatımsız video)")
  .option("--no-music", "müziği kapat")
  .option("--no-llm", "LLM kullanma (yalnızca çıkarımsal mod)")
  .option("--plan-only", "yalnızca planı oluştur, derleme/render yapma")
  .action((topicParts: string[], o) => handle(async () => {
    const duration = Math.min(60, Math.max(5, Number(o.duration)));
    if (Number(o.duration) > 60) log.warn("Süre 60 sn ile sınırlandı.");
    const topic = topicParts.join(" ").trim() || undefined;
    const r = await createFromInput({
      topic, textFile: o.textFile, draftFile: o.draft, title: o.title, noLlm: !o.llm,
      settings: {
        targetDurationSec: duration, template: o.template, format: o.format, fps: Number(o.fps), language: o.lang, mode: o.mode,
        voice: { enabled: o.voice, provider: "auto", gender: o.gender, style: o.style, voiceName: null },
        music: { enabled: o.music, file: null, mood: "calm", volume: 0.12 },
      } as any,
    });
    log.ok(`Proje oluşturuldu: ${r.dir}`);
    log.info(`Senaryo kaynağı: ${r.source}`);
    for (const w of r.warnings) log.warn(w);
    summarizePlan(r.pf);
    if (o.planOnly || o.mode === "approval") {
      console.log(o.mode === "approval" ? `Onay modu: planı inceleyin (${path.join(r.dir, "script.md")}). Onay için: npm run vf -- approve  (sonra: npm run vf -- build && npm run vf -- render)` : "Plan hazır. Devam: npm run vf -- build && npm run vf -- render && npm run vf -- check");
      return;
    }
    const res = await runAll(r.dir);
    printRun(res);
  }));

function printRun(res: Awaited<ReturnType<typeof runAll>>) {
  for (const w of res.build.warnings) log.warn(w);
  log.ok(`MP4: ${res.render.file} (${res.render.durationSec.toFixed(1)}s, ${res.render.width}x${res.render.height}, render ${res.render.seconds.toFixed(0)}s)`);
  console.log("\n" + reportMarkdown(res.qc));
  if (res.qc.status === "fail") process.exitCode = 2;
}

program.command("approve [project]").description("Onay modunda planı onaylar").action((p) => handle(async () => {
  const dir = await resolveProject(p);
  await approve(dir);
  log.ok("Plan onaylandı. Sonraki: npm run vf -- build  →  render");
}));

program.command("status [project]").description("Proje özeti, sürümler, lisanslar").action((p) => handle(async () => {
  const dir = await resolveProject(p);
  const pf = await loadProject(dir);
  console.log(`Proje klasörü: ${dir}`);
  summarizePlan(pf);
  const v = await listVersions(dir);
  console.log(`Sürümler: ${v.map((x) => `v${x.version}`).join(", ")} (son: ${v.at(-1)?.reason})`);
  const lic = await readLicenses(dir);
  console.log(`Lisans kayıtları: ${lic.length}${lic.some((l) => l.attributionRequired) ? " — ATIF GEREKLİ içerik var, CREDITS.md'ye bakın" : ""}`);
  try { console.log("Son render:", (await fs.readFile(path.join(dir, "renders", "latest.json"), "utf8")).replace(/\s+/g, " ")); } catch { console.log("Henüz render yok."); }
}));

program.command("list").description("Projeleri listeler").action(() => handle(async () => { for (const p of await listProjects()) console.log(p); }));
program.command("use <project>").description("Geçerli projeyi seçer").action((p) => handle(async () => { await setCurrent(await resolveProject(p)); log.ok(`Geçerli proje: ${p}`); }));

program.command("build [project]").description("Görsel + ses + müzik + altyazı üretir (artımlı: yalnızca değişenler)")
  .option("--only <steps>", "images,audio,music,subtitles (virgülle)")
  .option("--scenes <list>", "sahne numaraları (ör. 3 veya 2,4)")
  .option("--force", "önbelleği yok say")
  .action((p, o) => handle(async () => {
    const dir = await resolveProject(p);
    const only = o.only ? (String(o.only).split(",").map((s) => s.trim()) as BuildStep[]) : undefined;
    const scenes = o.scenes ? String(o.scenes).split(",").map(Number) : undefined;
    const r = await buildProject(dir, { only, scenes, force: o.force });
    for (const w of r.warnings) log.warn(w);
    log.ok(`Derleme ${r.status}. Yeniden üretilen görseller: [${r.rebuilt.images}] sesler: [${r.rebuilt.audio}] · toplam ${r.totalDurationSec.toFixed(1)}s`);
  }));

program.command("render [project]").description("Remotion ile MP4 render eder").option("--out <name>").option("--no-check", "QC çalıştırma").option("--no-fix", "QC güvenli düzeltmeleri uygulama")
  .action((p, o) => handle(async () => {
    const dir = await resolveProject(p);
    const r = await renderProject(dir, { outName: o.out });
    log.ok(`MP4: ${r.file} (${r.durationSec.toFixed(1)}s, ${r.width}x${r.height}, ${r.seconds.toFixed(0)}s sürdü)`);
    if (o.check) {
      const qc = await qcProject(dir, r.file, o.fix);
      console.log("\n" + reportMarkdown(qc));
      if (qc.status === "fail") process.exitCode = 2;
    }
  }));

program.command("check [project]").description("Son MP4'ü kalite kontrolünden geçirir").option("--file <mp4>").option("--fix", "güvenli düzeltmeleri uygula")
  .action((p, o) => handle(async () => {
    const dir = await resolveProject(p);
    let file = o.file as string | undefined;
    if (!file) {
      const latest = JSON.parse(await fs.readFile(path.join(dir, "renders", "latest.json"), "utf8").catch(() => "{}"));
      if (latest.status === "failed") throw new Error(`Son render BAŞARISIZ: ${latest.error}`);
      file = latest.file ? path.join(dir, latest.file) : undefined;
    }
    if (!file) throw new Error("Render çıktısı yok. Önce: npm run vf -- render");
    const qc = await qcProject(dir, path.resolve(file), !!o.fix);
    console.log(reportMarkdown(qc));
    if (qc.status === "fail") process.exitCode = 2;
  }));

program.command("run [project]").description("build → render → check (+güvenli düzeltme)").action((p) => handle(async () => printRun(await runAll(await resolveProject(p)))));

const scene = program.command("scene").description("Sahne düzenleme (revizyon)");
scene.command("set <ref>").description("Sahne alanlarını değiştirir (1,2,3 veya s03)")
  .option("--title <t>").option("--narration <t>").option("--visual <t>").option("--query <q>").option("--text <t>", "ekranda görünen metin")
  .option("--animation <a>").option("--transition <t>").option("--duration <sec>").option("--image <file>", "kendi görselinizi yükleyin")
  .option("--regen-image", "görseli yeniden üret/ara").option("--regen-voice", "seslendirmeyi yeniden üret")
  .option("--project <p>")
  .action((ref, o) => handle(async () => {
    const dir = await resolveProject(o.project);
    const r = await editScene(dir, /^\d+$/.test(ref) ? Number(ref) : ref, {
      title: o.title, narration: o.narration, visual: o.visual, query: o.query, onScreenText: o.text, animation: o.animation, transition: o.transition,
      durationSec: o.duration ? Number(o.duration) : undefined, imagePath: o.image, regenImage: o.regenImage, regenVoice: o.regenVoice,
    });
    log.ok(`${r.scene.id} güncellendi (sürüm v${r.version}). Etkilenen bileşenler için: npm run vf -- build  →  render`);
  }));

const settings = program.command("settings").description("Proje ayarları");
settings.command("set <pairs...>").description("anahtar=değer (ör. subtitles.fontScale=1.4 voice.gender=male template=minimal format=landscape)")
  .option("--project <p>").action((pairs, o) => handle(async () => {
    const dir = await resolveProject(o.project);
    const r = await setSettings(dir, pairs);
    log.ok(`Ayarlar güncellendi (v${r.version}). Sonraki: npm run vf -- build && npm run vf -- render`);
  }));
settings.command("show").option("--project <p>").action((o) => handle(async () => console.log(JSON.stringify((await loadProject(await resolveProject(o.project))).settings, null, 2))));

program.command("translate <lang> [project]").description("Anlatımı çevirir (LLM gerekir)").action((lang, p) => handle(async () => {
  const dir = await resolveProject(p);
  const pf = await translateProject(dir, lang);
  log.ok(`Çevrildi (${lang}). Ses ve altyazı yeniden üretilecek: npm run vf -- build && npm run vf -- render`);
  summarizePlan(pf);
}));

program.command("versions [project]").description("Sürüm geçmişi").action((p) => handle(async () => { for (const v of await listVersions(await resolveProject(p))) console.log(`v${String(v.version).padStart(3, "0")}  ${v.at}  ${v.reason}`); }));
program.command("restore <version> [project]").description("Önceki sürümü geri yükler (mevcut durum yeni sürüm olarak korunur)").action((v, p) => handle(async () => { await restoreVersion(await resolveProject(p), Number(v)); log.ok(`v${v} geri yüklendi (yeni sürüm olarak kaydedildi).`); }));

const media = program.command("media").description("Müzik/efekt kütüphanesi (lisans takipli)");
media.command("add <file>").requiredOption("--type <t>", "music|sfx").requiredOption("--title <t>").requiredOption("--author <a>").requiredOption("--license <id>", "cc0, pdm, cc-by-4.0, cc-by-3.0, pixabay-content-license, user-owned").option("--source <url>", "kaynak URL", "").option("--mood <m>", "ruh hali", "calm")
  .action((file, o) => handle(async () => { const it = await addMedia({ file, type: o.type, title: o.title, author: o.author, license: o.license, sourceUrl: o.source, mood: o.mood }); log.ok(`Eklendi: ${it.id} (${it.license.name})`); }));
media.command("list").action(() => handle(async () => { for (const i of await listMedia()) console.log(`${i.id}  ${i.type.padEnd(5)} ${i.mood.padEnd(8)} ${i.durationSec}s  ${i.title} — ${i.author} [${i.license.name}]`); }));
media.command("verify").action(() => handle(async () => { const x = await verifyLibrary(); if (x.length) { x.forEach((i) => log.error(`${i.id}: ${i.problem}`)); process.exitCode = 1; } else log.ok("Kütüphane doğrulandı."); }));
media.command("generate <kind>").description("CC0 ambiyans müzik (calm|epic|upbeat|dark) veya efekt (whoosh|hit) üretir").action((k) => handle(async () => {
  const it = ["whoosh", "hit"].includes(k) ? await generateSfx(k as "whoosh" | "hit") : await generateAmbient(k);
  log.ok(`Üretildi: ${it.id}`);
}));

const voices = program.command("voices").description("Piper yerel ses modelleri");
voices.command("list").option("--lang <code>", "dil öneki (tr, en...)", "tr").action((o) => handle(async () => {
  const v = await listRemoteVoices(o.lang);
  if (!v.length) { log.warn(`'${o.lang}' için Piper sesi bulunamadı. Alternatifler: edge-tts (ücretsiz bulut), espeak-ng, kendi ses dosyanız.`); return; }
  for (const x of v) console.log(`${x.key}  (${x.quality})`);
}));
voices.command("install <key>").action((key) => handle(async () => {
  const lang = key.split("-")[0];
  const v = (await listRemoteVoices(lang.split("_")[0])).find((x) => x.key === key);
  if (!v) throw new Error(`'${key}' bulunamadı. Liste: npm run vf -- voices list --lang ${lang.split("_")[0]}`);
  const f = await installVoice(v);
  log.ok(`Kuruldu: ${f.join(", ")}`);
}));

program.command("demo").description("Örnek projeyi (examples/sample-project) yerel görsellerle üretir").option("--no-voice", "seslendirmeyi AÇIKÇA kapat").action((o) => handle(async () => {
  const { runDemo } = await import("./demo");
  await runDemo(o.voice);
}));

program.parseAsync(process.argv).then(() => { void config; });
