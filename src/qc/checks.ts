/**
 * Render sonrası kalite kontrol (ffprobe + ffmpeg). Her kontrol pass/warn/fail döndürür.
 * Başarısız bir render ASLA "başarılı" raporlanmaz: herhangi bir 'fail' → genel durum 'fail'.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { ffprobeJson, run } from "../core/exec";
import { type ProjectFile, MAX_VIDEO_SECONDS } from "../core/schema";
import { checkCueFits, computeSubtitleLayout } from "../core/subtitleLayout";
import { ceilingOf } from "../scene-engine/plan";
import { safeJoin } from "../project/store";

export type CheckStatus = "pass" | "warn" | "fail";
export interface CheckResult { id: string; label: string; status: CheckStatus; detail: string; fixable?: "loudness" | "faststart" }
export interface QcReport {
  status: CheckStatus;
  file: string;
  at: string;
  checks: CheckResult[];
  fixesApplied: string[];
}

const ok = (id: string, label: string, detail: string): CheckResult => ({ id, label, status: "pass", detail });
const bad = (id: string, label: string, detail: string, status: CheckStatus = "fail", fixable?: CheckResult["fixable"]): CheckResult => ({ id, label, status, detail, fixable });

export interface Interval { start: number; end: number }

export function parseBlackdetect(stderr: string): Interval[] {
  const out: Interval[] = [];
  for (const m of stderr.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)) out.push({ start: +m[1], end: +m[2] });
  return out;
}

export function parseSilencedetect(stderr: string, totalSec: number): Interval[] {
  const out: Interval[] = [];
  let open: number | null = null;
  for (const line of stderr.split("\n")) {
    const s = line.match(/silence_start:\s*(-?[\d.]+)/);
    const e = line.match(/silence_end:\s*(-?[\d.]+)/);
    if (s) open = Math.max(0, +s[1]);
    if (e && open !== null) {
      out.push({ start: open, end: +e[1] });
      open = null;
    }
  }
  if (open !== null) out.push({ start: open, end: totalSec });
  return out;
}

export function overlap(a: Interval, b: Interval): number {
  return Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
}

export function parseLoudness(stderr: string): { integrated: number | null; peak: number | null } {
  const sum = stderr.split("Summary:").pop() ?? "";
  const i = sum.match(/I:\s+(-?[\d.]+)\s+LUFS/);
  const p = sum.match(/Peak:\s+(-?[\d.]+)\s+dBFS/);
  return { integrated: i ? +i[1] : null, peak: p ? +p[1] : null };
}

export async function runQc(dir: string, pf: ProjectFile, file: string): Promise<QcReport> {
  const checks: CheckResult[] = [];
  const s = pf.settings;
  const ceiling = Math.min(ceilingOf(s), MAX_VIDEO_SECONDS);

  // 1) Dosya var mı / açılıyor mu
  let probe: any;
  try {
    const st = await fs.stat(file);
    if (st.size < 10_000) throw new Error(`dosya çok küçük (${st.size} bayt)`);
    probe = await ffprobeJson(file);
    checks.push(ok("opens", "Render başarılı ve video açılıyor", `${(st.size / 1e6).toFixed(2)} MB`));
  } catch (e) {
    checks.push(bad("opens", "Render başarılı ve video açılıyor", (e as Error).message));
    return finish(file, checks);
  }
  const v = probe.streams.find((x: any) => x.codec_type === "video");
  const a = probe.streams.find((x: any) => x.codec_type === "audio");
  const dur = parseFloat(probe.format.duration);
  const expected = pf.scenes.at(-1)?.endSec ?? 0;

  // 2) Süre
  if (dur > MAX_VIDEO_SECONDS + 0.05) checks.push(bad("duration-max", "Süre ≤ 60 sn", `${dur.toFixed(2)}s`));
  else if (dur > ceiling + 0.1) checks.push(bad("duration-max", "Süre hedef/üst sınırı aşmıyor", `${dur.toFixed(2)}s > ${ceiling}s`));
  else checks.push(ok("duration-max", "Süre üst sınırı aşmıyor", `${dur.toFixed(2)}s ≤ ${ceiling}s`));
  if (Math.abs(dur - expected) > 0.25) checks.push(bad("duration-match", "Süre sahne planıyla uyumlu", `video ${dur.toFixed(2)}s, plan ${expected.toFixed(2)}s`, "warn"));
  else checks.push(ok("duration-match", "Süre sahne planıyla uyumlu", `fark ${(dur - expected).toFixed(2)}s`));

  // 3) Çözünürlük, FPS, kodekler
  if (!v) checks.push(bad("video-stream", "Video akışı", "video akışı yok"));
  else {
    if (v.width !== s.width || v.height !== s.height) checks.push(bad("resolution", "Çözünürlük doğru", `${v.width}x${v.height}, beklenen ${s.width}x${s.height}`));
    else checks.push(ok("resolution", "Çözünürlük doğru", `${v.width}x${v.height}`));
    const [n, d] = String(v.avg_frame_rate).split("/").map(Number);
    const fps = d ? n / d : n;
    if (Math.abs(fps - s.fps) > 0.05) checks.push(bad("fps", "FPS doğru", `${fps.toFixed(2)}, beklenen ${s.fps}`));
    else checks.push(ok("fps", "FPS doğru", `${fps}`));
    if (v.codec_name !== "h264" || !["yuv420p", "yuvj420p"].includes(v.pix_fmt)) checks.push(bad("vcodec", "Video H.264/yuv420p", `${v.codec_name}/${v.pix_fmt}`, "warn"));
    else checks.push(ok("vcodec", "Video H.264/yuv420p", "h264/yuv420p"));
  }
  if (a && a.codec_name !== "aac") checks.push(bad("acodec", "Ses AAC", a.codec_name, "warn"));
  else if (a) checks.push(ok("acodec", "Ses AAC", "aac"));

  // 4) faststart (moov atom başta mı)
  const head = await fs.open(file, "r");
  const buf = Buffer.alloc(65536);
  const { bytesRead } = await head.read(buf, 0, 65536, 0);
  await head.close();
  const moov = buf.subarray(0, bytesRead).indexOf("moov");
  const mdat = buf.subarray(0, bytesRead).indexOf("mdat");
  if (moov < 0 || (mdat >= 0 && mdat < moov)) checks.push(bad("faststart", "Web için hızlı başlatma (faststart)", "moov atom dosya başında değil", "warn", "faststart"));
  else checks.push(ok("faststart", "Web için hızlı başlatma (faststart)", "moov başta"));

  // 5) Ses var mı / seviye / senkron
  const wantAudio = s.voice.enabled || (s.music.enabled && !!s.music.file);
  if (!a) {
    checks.push(wantAudio ? bad("audio", "Ses var", "ses akışı yok") : bad("audio", "Ses var", "sessiz video (ses kapalı seçilmiş)", "warn"));
  } else {
    checks.push(ok("audio", "Ses akışı var", `${a.sample_rate} Hz, ${a.channels} kanal`));
    const lim = Math.abs(parseFloat(a.duration ?? probe.format.duration) - dur);
    if (lim > 0.35) checks.push(bad("av-duration", "Ses/video süre farkı", `${lim.toFixed(2)}s`, "warn"));
    else checks.push(ok("av-duration", "Ses/video süre farkı", `${lim.toFixed(2)}s`));

    const ld = await run("ffmpeg", ["-nostats", "-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], { timeoutMs: 180_000 });
    const L = parseLoudness(ld.stderr);
    if (L.integrated === null) checks.push(bad("loudness", "Ses seviyesi", "ölçülemedi", "warn"));
    else if (L.integrated < -26 || L.integrated > -10) checks.push(bad("loudness", "Ses seviyesi uygun (−23…−12 LUFS)", `${L.integrated} LUFS (tepe ${L.peak} dBFS)`, "warn", "loudness"));
    else if (L.peak !== null && L.peak > -0.5) checks.push(bad("loudness", "Ses seviyesi uygun", `${L.integrated} LUFS, tepe ${L.peak} dBFS kırpılma riski`, "warn", "loudness"));
    else checks.push(ok("loudness", "Ses seviyesi uygun", `${L.integrated} LUFS (tepe ${L.peak} dBFS)`));

    // Senkron: konuşma pencerelerinde sessizlik olmamalı
    if (s.voice.enabled) {
      const sd = await run("ffmpeg", ["-nostats", "-i", file, "-vn", "-af", "silencedetect=noise=-45dB:d=0.4", "-f", "null", "-"], { timeoutMs: 180_000 });
      const silences = parseSilencedetect(sd.stderr, dur);
      const problems: string[] = [];
      for (const sc of pf.scenes) {
        if (!sc.voiceDurationSec) continue;
        const w: Interval = { start: sc.startSec + sc.voiceOffsetSec + 0.1, end: sc.startSec + sc.voiceOffsetSec + sc.voiceDurationSec - 0.1 };
        const len = w.end - w.start;
        if (len <= 0.3) continue;
        const sil = silences.reduce((acc, i) => acc + overlap(i, w), 0);
        if (sil / len > 0.6) problems.push(`${sc.id} (konuşma penceresinin %${Math.round((sil / len) * 100)}'i sessiz)`);
      }
      checks.push(problems.length ? bad("sync", "Seslendirme sahnelerle senkron", problems.join("; ")) : ok("sync", "Seslendirme sahnelerle senkron", "tüm konuşma pencerelerinde ses var"));
    }
  }

  // 6) Siyah ekran
  const bd = await run("ffmpeg", ["-nostats", "-i", file, "-an", "-vf", "blackdetect=d=0.5:pix_th=0.10", "-f", "null", "-"], { timeoutMs: 300_000 });
  const blacks = parseBlackdetect(bd.stderr).filter((i) => i.end - i.start >= 0.5);
  if (blacks.length) checks.push(bad("black", "Siyah ekran yok", blacks.map((b) => `${b.start.toFixed(1)}–${b.end.toFixed(1)}s`).join(", ")));
  else checks.push(ok("black", "Siyah ekran yok", "≥0.5 sn siyah bölüm bulunmadı"));

  // 7) Eksik dosyalar (proje)
  const missing: string[] = [];
  const need = async (rel: string | null | undefined) => {
    if (rel) await fs.access(safeJoin(dir, rel)).catch(() => missing.push(rel));
  };
  for (const sc of pf.scenes) {
    await need(sc.imageFile);
    await need(sc.voiceFile);
    await need(sc.sfxFile);
  }
  if (s.music.enabled) await need(s.music.file);
  const noImg = pf.scenes.filter((sc) => !sc.imageFile).map((sc) => sc.id);
  checks.push(missing.length ? bad("assets", "Görsel/ses dosyaları eksik değil", missing.join(", ")) : ok("assets", "Görsel/ses dosyaları eksik değil", "tüm başvurular mevcut"));
  if (noImg.length) checks.push(bad("images-present", "Her sahnede görsel var", `görselsiz (şablon arka planı): ${noImg.join(", ")}`, "warn"));

  // 8) Altyazı taşması
  const L2 = computeSubtitleLayout(s.width, s.height, s.subtitles.fontScale, s.subtitles.position);
  const overflow: string[] = [];
  if (s.subtitles.enabled) {
    for (const sc of pf.scenes) for (const c of sc.subtitles) {
      const p = checkCueFits(c.text, L2, s.width, s.height);
      if (p.length) overflow.push(`${sc.id}: "${c.text.slice(0, 30)}…" ${p.join(", ")}`);
      if (c.end > sc.durationSec + 0.01) overflow.push(`${sc.id}: altyazı sahne süresini aşıyor`);
    }
  }
  checks.push(overflow.length ? bad("subtitles", "Altyazılar ekran dışına taşmıyor", overflow.slice(0, 5).join(" | ")) : ok("subtitles", "Altyazılar ekran dışına taşmıyor", s.subtitles.enabled ? `yazı ${L2.fontSize}px, satır başına ≤${L2.maxCharsPerLine} karakter` : "altyazı kapalı"));

  return finish(file, checks);
}

function finish(file: string, checks: CheckResult[]): QcReport {
  const status: CheckStatus = checks.some((c) => c.status === "fail") ? "fail" : checks.some((c) => c.status === "warn") ? "warn" : "pass";
  return { status, file, at: new Date().toISOString(), checks, fixesApplied: [] };
}

export function reportMarkdown(r: QcReport): string {
  const icon = { pass: "✅", warn: "⚠️", fail: "❌" } as const;
  const lines = [`# Kalite Kontrol Raporu`, "", `Dosya: \`${path.basename(r.file)}\` · Genel durum: **${r.status.toUpperCase()}** · ${r.at}`, ""];
  for (const c of r.checks) lines.push(`- ${icon[c.status]} **${c.label}** — ${c.detail}${c.fixable ? ` _(otomatik düzeltilebilir: ${c.fixable})_` : ""}`);
  if (r.fixesApplied.length) lines.push("", "## Uygulanan düzeltmeler", ...r.fixesApplied.map((f) => `- ${f}`));
  return lines.join("\n") + "\n";
}
