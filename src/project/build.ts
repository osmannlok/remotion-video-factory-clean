/**
 * Artımlı derleme: görseller → seslendirme → süre uzlaştırma → müzik → altyazı.
 * Yalnızca girdisi değişen sahneler yeniden işlenir (cache.imageHash / cache.audioHash).
 */
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { run, mediaDuration } from "../core/exec";
import { log } from "../core/logger";
import { type ProjectFile, type Scene, retime, round2, validateTimeline } from "../core/schema";
import { computeSubtitleLayout } from "../core/subtitleLayout";
import { ceilingOf } from "../scene-engine/plan";
import { buildCues } from "../scene-engine/subtitles";
import { generateAmbient, pickMedia, LICENSES } from "../media/library";
import { config } from "../core/config";
import { type Attempt, buildImageChain, fetchWithFallback, type ImageProvider } from "../providers/image";
import { buildTtsChain, synthesizeWithFallback, type TtsAttempt, type TtsProvider, TtsUnavailableError } from "../providers/tts";
import { atomicWrite, loadProject, recordLicense, safeJoin, saveProject } from "./store";

export type BuildStep = "images" | "audio" | "music" | "subtitles";

export interface BuildOptions {
  only?: BuildStep[];
  /** 1 tabanlı sahne numaraları; boşsa hepsi */
  scenes?: number[];
  force?: boolean;
  imageChain?: ImageProvider[];
  ttsChain?: TtsProvider[];
}

export interface BuildReport {
  status: "ok" | "ok-with-warnings" | "blocked";
  at: string;
  warnings: string[];
  blockers: string[];
  steps: BuildStep[];
  imageAttempts: Record<string, Attempt[]>;
  ttsAttempts: Record<string, TtsAttempt[]>;
  totalDurationSec: number;
  rebuilt: { images: string[]; audio: string[] };
}

export class NotApprovedError extends Error {
  constructor() {
    super("Onay modu: senaryo/sahne planı henüz onaylanmadı. Planı inceleyin (script.md), sonra `npm run vf -- approve` çalıştırın.");
    this.name = "NotApprovedError";
  }
}

export class TimelineOverflowError extends Error {
  constructor(public overBySec: number, public ceilingSec: number, public scenesOver: string[]) {
    super(
      `Seslendirme süreleri toplam süreyi ${overBySec.toFixed(1)}s aşıyor (üst sınır ${ceilingSec}s). ` +
        `Kısaltılması gereken sahneler: ${scenesOver.join(", ")}. Anlatımı kısaltın (vf scene set) veya süreyi artırın (en fazla 60s).`,
    );
    this.name = "TimelineOverflowError";
  }
}

const hash = (...parts: unknown[]) => crypto.createHash("sha1").update(JSON.stringify(parts)).digest("hex").slice(0, 16);

const IMAGE_EXTS = [".jpg", ".png"];

async function exists(f: string) {
  try {
    await fs.access(f);
    return true;
  } catch {
    return false;
  }
}

/** Görseli JPEG'e çevirir ve (gerekirse) küçültür: en uzun kenar ≤ maxSide. RAM/disk tasarrufu. */
export async function prepareImage(src: string, dest: string, maxSide: number): Promise<void> {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  const vf = `scale='if(gt(iw,ih),min(${maxSide},iw),-2)':'if(gt(iw,ih),-2,min(${maxSide},ih))':flags=lanczos`;
  const r = await run("ffmpeg", ["-y", "-v", "error", "-i", src, "-vf", vf, "-frames:v", "1", "-q:v", "3", dest]);
  if (r.code !== 0) throw new Error(`görsel işlenemedi (${path.basename(src)}): ${r.stderr.trim().slice(0, 200)}`);
}

function selected(scenes: Scene[], only?: number[]): Scene[] {
  return only?.length ? scenes.filter((_, i) => only.includes(i + 1)) : scenes;
}

export async function buildProject(dir: string, opts: BuildOptions = {}): Promise<BuildReport> {
  let pf = await loadProject(dir);
  const { settings } = pf;
  if (settings.mode === "approval" && !settings.approved) throw new NotApprovedError();

  const steps = new Set<BuildStep>(opts.only?.length ? opts.only : ["images", "audio", "music", "subtitles"]);
  const report: BuildReport = {
    status: "ok", at: new Date().toISOString(), warnings: [], blockers: [], steps: [...steps],
    imageAttempts: {}, ttsAttempts: {}, totalDurationSec: 0, rebuilt: { images: [], audio: [] },
  };
  const ceiling = ceilingOf(settings);
  let scenes: Scene[] = pf.scenes.map((s) => ({ ...s }));
  const target = new Set(selected(scenes, opts.scenes).map((s) => s.id));

  // ---------- 1) GÖRSELLER ----------
  if (steps.has("images")) {
    const chain = opts.imageChain ?? buildImageChain();
    const maxSide = Math.min(4096, Math.round(Math.max(settings.width, settings.height) * 1.25));
    const workDir = safeJoin(dir, "assets/_work");
    const uploadsDir = safeJoin(dir, "assets/uploads");
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i];
      if (!target.has(s.id)) continue;
      const h = hash(s.visualPrompt, s.searchQuery, settings.width, settings.height);
      const have = s.imageFile && (await exists(safeJoin(dir, s.imageFile)));
      if (!opts.force && have && s.cache.imageHash === h) continue;
      log.step(`Görsel: ${s.id} — ${s.title}`);
      const { result, attempts } = await fetchWithFallback(
        { sceneId: s.id, sceneIndex: i + 1, prompt: s.visualPrompt, query: s.searchQuery, width: settings.width, height: settings.height, workDir, uploadsDir },
        chain,
      );
      report.imageAttempts[s.id] = attempts;
      if (!result) {
        scenes[i] = { ...s, imageFile: null, imageCredit: null, cache: { ...s.cache, imageHash: null } };
        report.warnings.push(`${s.id}: görsel bulunamadı/üretilemedi → şablon arka planı kullanılacak. Denemeler: ${attempts.map((a) => `${a.provider}=${a.status}${a.detail ? `(${a.detail.slice(0, 80)})` : ""}`).join(", ")}. Çözüm: assets/uploads/${s.id}.jpg olarak kendi görselinizi koyun veya ComfyUI/Pexels anahtarı ekleyin.`);
        continue;
      }
      const rel = `assets/images/${s.id}.jpg`;
      await prepareImage(result.file, safeJoin(dir, rel), maxSide);
      if (result.provider !== "user") await fs.rm(result.file, { force: true });
      scenes[i] = { ...s, imageFile: rel, imageCredit: result.credit ?? null, cache: { ...s.cache, imageHash: h } };
      await recordLicense(dir, {
        key: rel, kind: "image", scene: s.id, provider: result.provider, license: result.license.name, licenseUrl: result.license.url,
        commercialUse: result.license.commercialUse, attributionRequired: result.license.attributionRequired, credit: result.credit ?? result.license.attribution, sourceUrl: result.license.sourceUrl,
      });
      report.rebuilt.images.push(s.id);
    }
    await fs.rm(workDir, { recursive: true, force: true });
  }

  // ---------- 2) SESLENDİRME ----------
  if (steps.has("audio")) {
    if (!settings.voice.enabled) {
      scenes = scenes.map((s) => ({ ...s, voiceFile: null, voiceDurationSec: null, cache: { ...s.cache, audioHash: null } }));
      report.warnings.push("Seslendirme kullanıcı ayarıyla kapalı (voice.enabled=false): video anlatımsız üretilecek.");
    } else {
      const chain = opts.ttsChain ?? buildTtsChain(settings.voice.provider);
      const uploadsDir = safeJoin(dir, "assets/uploads");
      for (let i = 0; i < scenes.length; i++) {
        const s = scenes[i];
        if (!target.has(s.id)) continue;
        const h = hash(s.narration, settings.language, settings.voice, i + 1);
        const have = s.voiceFile && (await exists(safeJoin(dir, s.voiceFile)));
        if (!opts.force && have && s.cache.audioHash === h) continue;
        log.step(`Seslendirme: ${s.id}`);
        const rel = `assets/audio/${s.id}.wav`;
        try {
          const { result, attempts } = await synthesizeWithFallback(
            { text: s.narration, lang: settings.language, gender: settings.voice.gender, style: settings.voice.style, voiceName: settings.voice.voiceName, sceneId: s.id, sceneIndex: i + 1, outFile: safeJoin(dir, rel), uploadsDir },
            chain,
          );
          report.ttsAttempts[s.id] = attempts;
          const dur = await mediaDuration(safeJoin(dir, rel));
          scenes[i] = { ...s, voiceFile: rel, voiceDurationSec: round2(dur), cache: { ...s.cache, audioHash: h } };
          await recordLicense(dir, {
            key: rel, kind: "voice", scene: s.id, provider: result.provider, license: result.provider === "user" ? "Kullanıcı sağlandı" : `TTS: ${result.provider} / ${result.voice}`,
            commercialUse: true, attributionRequired: false,
            credit: result.provider === "piper" ? `Piper ses modeli ${result.voice}: model lisansını (genellikle MIT/CC) model kartından doğrulayın` : result.provider === "edge" ? "Microsoft Edge çevrimiçi TTS (resmî olmayan uç; ticari kullanım koşullarını kontrol edin)" : undefined,
          });
          report.rebuilt.audio.push(s.id);
        } catch (e) {
          if (e instanceof TtsUnavailableError) {
            report.status = "blocked";
            report.blockers.push(e.message);
            report.ttsAttempts[s.id] = e.attempts;
            await writeReport(dir, report);
            throw e;
          }
          throw e;
        }
      }
    }
    scenes = reconcileTiming(scenes, ceiling, report);
    if (settings.voice.enabled) scenes = await applyTempoIfNeeded(dir, scenes, ceiling, report);
  }

  // ---------- 3) MÜZİK ----------
  let nextSettings = settings;
  if (steps.has("music") && settings.music.enabled) {
    const cur = settings.music.file;
    if (!cur || !(await exists(safeJoin(dir, cur)))) {
      let item = await pickMedia("music", settings.music.mood);
      if (!item) {
        log.step(`Müzik kütüphanesi boş: '${settings.music.mood}' ambiyans müziği üretiliyor (CC0)`);
        item = await generateAmbient(settings.music.mood);
      }
      const ext = path.extname(item.file);
      const rel = `assets/music/bg${ext}`;
      await fs.copyFile(path.join(config.mediaLibraryDir, item.file), safeJoin(dir, rel));
      await recordLicense(dir, {
        key: rel, kind: "music", provider: "media-library", license: LICENSES[item.license.id]?.name ?? item.license.name, licenseUrl: item.license.url,
        commercialUse: item.license.commercialUse, attributionRequired: item.license.attributionRequired, credit: item.attributionText || `${item.title} — ${item.author}`, sourceUrl: item.sourceUrl,
      });
      nextSettings = { ...settings, music: { ...settings.music, file: rel } };
    }
  }

  // ---------- 4) ALTYAZI ----------
  const layout = computeSubtitleLayout(settings.width, settings.height, settings.subtitles.fontScale, settings.subtitles.position);
  if (steps.has("subtitles") || steps.has("audio")) {
    scenes = scenes.map((s) => {
      const start = s.voiceOffsetSec;
      const end = s.voiceDurationSec ? start + s.voiceDurationSec : Math.max(start + 0.5, s.durationSec - 0.35);
      return { ...s, subtitles: buildCues(s.narration, start, Math.min(end, s.durationSec - 0.05), layout.maxCharsPerLine) };
    });
    await atomicWrite(path.join(dir, "subtitles", "final.srt"), toSrt(scenes));
  }

  // ---------- KAYIT ----------
  const issues = validateTimeline(scenes, ceiling);
  const errors = issues.filter((x) => x.level === "error");
  if (errors.length) {
    report.status = "blocked";
    report.blockers.push(...errors.map((e) => e.message));
    await writeReport(dir, report);
    throw new Error("Zaman çizelgesi hatası: " + errors.map((e) => e.message).join("; "));
  }
  pf = { ...pf, settings: nextSettings, scenes };
  await saveProject(dir, pf, `derleme (${[...steps].join(",")})${opts.scenes?.length ? ` sahneler: ${opts.scenes.join(",")}` : ""}`);
  report.totalDurationSec = scenes.at(-1)?.endSec ?? 0;
  if (report.status === "ok" && report.warnings.length) report.status = "ok-with-warnings";
  await writeReport(dir, report);
  return report;
}

async function writeReport(dir: string, r: BuildReport) {
  await fs.mkdir(path.join(dir, "reports"), { recursive: true });
  await atomicWrite(path.join(dir, "reports", "build-report.json"), JSON.stringify(r, null, 2));
}

const TAIL_SEC = 0.15;

/** Sesin sığması için sahne süresini uzatır (yalnızca gerekirse); üst sınırı aşarsa uyarı için dokunmaz. */
export function reconcileTiming(scenes: Scene[], ceiling: number, report: Pick<BuildReport, "warnings">): Scene[] {
  const grown = scenes.map((s) => {
    if (!s.voiceDurationSec) return s;
    const need = round2(s.voiceOffsetSec + s.voiceDurationSec + TAIL_SEC);
    return need > s.durationSec ? { ...s, durationSec: need } : s;
  });
  const timed = retime(grown);
  const total = timed.at(-1)?.endSec ?? 0;
  if (total > ceiling + 0.001) return timed; // üst sınır aşımı applyTempoIfNeeded'da ele alınır
  const changed = timed.filter((s, i) => s.durationSec !== scenes[i].durationSec).map((s) => s.id);
  if (changed.length) report.warnings.push(`Seslendirme sürelerine göre uzatılan sahneler: ${changed.join(", ")} (toplam ${total.toFixed(1)}s).`);
  return timed;
}

/** Toplam süre aşılıyorsa taşan sahnelerde konuşmayı en fazla 1.25x hızlandırır (ses perdesi korunur); yetmezse hata verir. */
export async function applyTempoIfNeeded(dir: string, scenes: Scene[], ceiling: number, report: Pick<BuildReport, "warnings">): Promise<Scene[]> {
  let total = scenes.at(-1)?.endSec ?? 0;
  if (total <= ceiling + 0.001) return scenes;
  const out = scenes.map((s) => ({ ...s }));
  // Önce sahne sürelerini planlanan değere indirip taşan konuşmaları hızlandırmayı dene
  for (let i = 0; i < out.length; i++) {
    const s = out[i];
    if (!s.voiceFile || !s.voiceDurationSec) continue;
    const avail = Math.max(1, Math.max(2.5, s.durationSec) - s.voiceOffsetSec - TAIL_SEC);
    const f = Math.min(1.25, s.voiceDurationSec / avail);
    if (f > 1.02) {
      const abs = safeJoin(dir, s.voiceFile);
      const tmp = abs + ".tempo.wav";
      const r = await run("ffmpeg", ["-y", "-v", "error", "-i", abs, "-filter:a", `atempo=${f.toFixed(3)}`, tmp]);
      if (r.code === 0) {
        await fs.rename(tmp, abs);
        const d = await mediaDuration(abs);
        out[i] = { ...s, voiceDurationSec: round2(d) };
        report.warnings.push(`${s.id}: süre sınırı için konuşma ${f.toFixed(2)}x hızlandırıldı.`);
      }
    }
  }
  // Süreleri yeniden hesapla: her sahne = max(2.5, konuşma + pay) — mevcut planlanan süreyi geçmeyecek şekilde sıkıştır
  const squeezed = out.map((s) => {
    if (!s.voiceDurationSec) return s;
    const need = round2(s.voiceOffsetSec + s.voiceDurationSec + TAIL_SEC);
    return { ...s, durationSec: Math.max(2.5, need) };
  });
  const timed = retime(squeezed);
  total = timed.at(-1)?.endSec ?? 0;
  if (total > ceiling + 0.001) {
    const over = timed.filter((s) => s.voiceDurationSec && s.voiceOffsetSec + s.voiceDurationSec + TAIL_SEC > 6).map((s) => s.id);
    throw new TimelineOverflowError(total - ceiling, ceiling, over.length ? over : timed.map((s) => s.id));
  }
  return timed;
}

export function toSrt(scenes: Scene[]): string {
  const ts = (sec: number) => {
    const ms = Math.round(sec * 1000);
    const p = (n: number, l = 2) => String(n).padStart(l, "0");
    return `${p(Math.floor(ms / 3600000))}:${p(Math.floor((ms % 3600000) / 60000))}:${p(Math.floor((ms % 60000) / 1000))},${p(ms % 1000, 3)}`;
  };
  let n = 1;
  const blocks: string[] = [];
  for (const s of scenes) {
    for (const c of s.subtitles) blocks.push(`${n++}\n${ts(s.startSec + c.start)} --> ${ts(s.startSec + c.end)}\n${c.text}\n`);
  }
  return blocks.join("\n");
}

export { IMAGE_EXTS };
