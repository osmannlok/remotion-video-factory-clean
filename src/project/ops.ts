/** Proje üzerinde güvenli düzenleme işlemleri (revizyon sistemi). Her işlem sürüm kaydı oluşturur. */
import fs from "node:fs/promises";
import path from "node:path";
import {
  ANIMATIONS, type Scene, type Settings, SettingsSchema, TRANSITIONS, retime, validateTimeline, FORMAT_PRESETS, type ProjectFile,
} from "../core/schema";
import { computeSubtitleLayout } from "../core/subtitleLayout";
import { ScriptTooLongError, ceilingOf, naturalSceneSec } from "../scene-engine/plan";
import { TEMPLATE_META } from "../scene-engine/templateMeta";
import { buildCues } from "../scene-engine/subtitles";
import { translateNarrations } from "../providers/llm";
import { loadProject, safeJoin, saveProject, sceneByRef } from "./store";

export function refreshSubtitles(scenes: Scene[], settings: Settings): Scene[] {
  const L = computeSubtitleLayout(settings.width, settings.height, settings.subtitles.fontScale, settings.subtitles.position);
  return scenes.map((s) => {
    const start = s.voiceOffsetSec;
    const end = s.voiceDurationSec ? start + s.voiceDurationSec : Math.max(start + 0.5, s.durationSec - 0.35);
    return { ...s, subtitles: buildCues(s.narration, start, Math.min(end, s.durationSec - 0.05), L.maxCharsPerLine) };
  });
}

function assertFits(scenes: Scene[], settings: Settings) {
  const ceiling = ceilingOf(settings);
  const total = scenes.at(-1)?.endSec ?? 0;
  if (total > ceiling + 0.001) throw new ScriptTooLongError(total, ceiling, Math.ceil((total - ceiling) * 2.3));
  const errs = validateTimeline(scenes, ceiling).filter((i) => i.level === "error");
  if (errs.length) throw new Error(errs.map((e) => e.message).join("; "));
}

export interface SceneEdit {
  title?: string;
  narration?: string;
  visual?: string;
  query?: string;
  onScreenText?: string;
  animation?: string;
  transition?: string;
  durationSec?: number;
  /** Kullanıcının görsel dosyası (mutlak/göreli yol) */
  imagePath?: string;
  /** Görseli yeniden üret/ara */
  regenImage?: boolean;
  regenVoice?: boolean;
}

export async function editScene(dir: string, ref: string | number, edit: SceneEdit): Promise<{ scene: Scene; version: number }> {
  const pf = await loadProject(dir);
  const idx = pf.scenes.findIndex((s) => s === sceneByRef(pf.scenes, ref));
  const cur = pf.scenes[idx];
  const next: Scene = { ...cur, cache: { ...cur.cache } };
  if (edit.title !== undefined) next.title = edit.title;
  if (edit.onScreenText !== undefined) next.onScreenText = edit.onScreenText;
  if (edit.visual !== undefined) next.visualPrompt = `${edit.visual}, ${TEMPLATE_META[pf.settings.template].styleHint}`;
  if (edit.query !== undefined) next.searchQuery = edit.query;
  if (edit.animation !== undefined) {
    if (!(ANIMATIONS as readonly string[]).includes(edit.animation)) throw new Error(`Geçersiz animasyon '${edit.animation}'. Seçenekler: ${ANIMATIONS.join(", ")}`);
    next.animation = edit.animation as Scene["animation"];
  }
  if (edit.transition !== undefined) {
    if (!(TRANSITIONS as readonly string[]).includes(edit.transition)) throw new Error(`Geçersiz geçiş '${edit.transition}'. Seçenekler: ${TRANSITIONS.join(", ")}`);
    next.transition = edit.transition as Scene["transition"];
  }
  if (edit.narration !== undefined) {
    next.narration = edit.narration.trim();
    next.durationSec = naturalSceneSec(next.narration, pf.settings.language, pf.settings.voice.style);
    next.voiceFile = null;
    next.voiceDurationSec = null;
    next.cache.audioHash = null;
  }
  if (edit.durationSec !== undefined) next.durationSec = Math.max(2.5, edit.durationSec);
  if (edit.regenVoice) next.cache.audioHash = null;
  if (edit.regenImage || edit.visual !== undefined || edit.query !== undefined) next.cache.imageHash = null;
  if (edit.imagePath) {
    const src = path.resolve(edit.imagePath);
    const ext = path.extname(src).toLowerCase();
    if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) throw new Error("Yalnızca jpg, png, webp görseller desteklenir");
    await fs.access(src);
    const dest = safeJoin(dir, `assets/uploads/${cur.id}${ext}`);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(src, dest);
    next.cache.imageHash = null;
  }
  const scenes = pf.scenes.map((s, i) => (i === idx ? next : s));
  const timed = refreshSubtitles(retime(scenes), pf.settings);
  assertFits(timed, pf.settings); // sığmıyorsa kaydetmeden hata ver
  const version = await saveProject(dir, { ...pf, scenes: timed }, `sahne ${cur.id} düzenlendi: ${Object.entries(edit).filter(([, v]) => v !== undefined).map(([k]) => k).join(",")}`);
  return { scene: timed[idx], version };
}

function coerce(v: string): string | number | boolean | null {
  if (v === "true") return true;
  if (v === "false") return false;
  if (v === "null") return null;
  if (v.trim() !== "" && !isNaN(Number(v))) return Number(v);
  return v;
}

/** `voice.gender=male subtitles.fontScale=1.3 format=landscape` gibi ayarları uygular ve şemayla doğrular. */
export async function setSettings(dir: string, pairs: string[]): Promise<{ settings: Settings; version: number }> {
  const pf = await loadProject(dir);
  const draft: any = structuredClone(pf.settings);
  for (const p of pairs) {
    const eq = p.indexOf("=");
    if (eq < 1) throw new Error(`Biçim anahtar=değer olmalı: ${p}`);
    const key = p.slice(0, eq);
    const val = coerce(p.slice(eq + 1));
    const parts = key.split(".");
    let o = draft;
    for (const k of parts.slice(0, -1)) {
      if (typeof o[k] !== "object" || o[k] === null) throw new Error(`Bilinmeyen ayar: ${key}`);
      o = o[k];
    }
    const last = parts.at(-1)!;
    if (!(last in o)) throw new Error(`Bilinmeyen ayar: ${key}`);
    o[last] = val;
    if (key === "format") {
      const preset = (FORMAT_PRESETS as Record<string, { width: number; height: number }>)[String(val)];
      if (!preset) throw new Error(`Bilinmeyen format '${val}'. Seçenekler: ${Object.keys(FORMAT_PRESETS).join(", ")}`);
      draft.width = preset.width;
      draft.height = preset.height;
    }
    if (key === "template" && !pairs.some((x) => x.startsWith("textAnimation="))) {
      const meta = TEMPLATE_META[String(val) as keyof typeof TEMPLATE_META];
      if (!meta) throw new Error(`Bilinmeyen şablon '${val}'. Seçenekler: ${Object.keys(TEMPLATE_META).join(", ")}`);
      draft.textAnimation = meta.textAnimation;
    }
    if (key === "music.mood" || key === "music.enabled") draft.music.file = key === "music.mood" ? null : draft.music.file;
  }
  const settings = SettingsSchema.parse(draft);
  let scenes = pf.scenes;
  if (settings.template !== pf.settings.template) {
    const meta = TEMPLATE_META[settings.template];
    scenes = scenes.map((s, i) => ({ ...s, animation: meta.animations[i % meta.animations.length], transition: i === 0 ? "fade" : meta.transitions[i % meta.transitions.length], visualPrompt: s.visualPrompt }));
  }
  if (settings.width !== pf.settings.width || settings.height !== pf.settings.height) {
    scenes = scenes.map((s) => ({ ...s, cache: { ...s.cache, imageHash: null } })); // yön değişti: görseller yeniden
  }
  scenes = refreshSubtitles(scenes, settings);
  const version = await saveProject(dir, { ...pf, settings, scenes }, `ayar: ${pairs.join(" ")}`);
  return { settings, version };
}

export async function approve(dir: string): Promise<void> {
  const pf = await loadProject(dir);
  await saveProject(dir, { ...pf, settings: { ...pf.settings, approved: true } }, "plan onaylandı");
}

/** Anlatımı başka dile çevirir (LLM gerekir); süreleri yeniden hesaplar, ses/altyazıyı geçersiz kılar. */
export async function translateProject(dir: string, toLang: string): Promise<ProjectFile> {
  const pf = await loadProject(dir);
  const texts = pf.scenes.flatMap((s) => [s.narration, s.onScreenText || s.title]);
  const out = await translateNarrations(texts, toLang);
  const settings = { ...pf.settings, language: toLang };
  let scenes: Scene[] = pf.scenes.map((s, i) => ({
    ...s, narration: out[i * 2], onScreenText: out[i * 2 + 1], title: out[i * 2 + 1],
    durationSec: naturalSceneSec(out[i * 2], toLang, settings.voice.style), voiceFile: null, voiceDurationSec: null, cache: { ...s.cache, audioHash: null },
  }));
  scenes = refreshSubtitles(retime(scenes), settings);
  assertFits(scenes, settings);
  const next = { ...pf, settings, scenes };
  await saveProject(dir, next, `çeviri: ${toLang}`);
  return next;
}
