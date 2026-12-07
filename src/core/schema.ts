/**
 * Sahne ve proje şemaları. Bu dosya hem Node (CLI) hem de Remotion (tarayıcı)
 * tarafından içe aktarılır: Node'a özgü modül (fs, path...) KULLANMAYIN.
 */
import { z } from "zod";

export const TEMPLATE_IDS = [
  "cinematic",
  "documentary",
  "modern-typography",
  "minimal",
  "dynamic-social",
  "news-info",
  "product-showcase",
  "educational",
  "storytelling",
  "motion-graphics",
  "editorial",
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export const ANIMATIONS = [
  "kenburns-in",
  "kenburns-out",
  "pan-left",
  "pan-right",
  "zoom-pulse",
  "slow-drift",
  "none",
] as const;
export type AnimationType = (typeof ANIMATIONS)[number];

export const TRANSITIONS = ["fade", "slide", "wipe", "zoom", "none"] as const;
export type TransitionType = (typeof TRANSITIONS)[number];

export const TEXT_ANIMATIONS = ["word-reveal", "slide-up", "typewriter", "fade"] as const;
export type TextAnimation = (typeof TEXT_ANIMATIONS)[number];

export const VOICE_STYLES = ["energetic", "serious", "documentary", "friendly"] as const;

export const FORMAT_PRESETS = {
  vertical: { width: 1080, height: 1920 },
  landscape: { width: 1920, height: 1080 },
  square: { width: 1080, height: 1080 },
  "4k-landscape": { width: 3840, height: 2160 },
  "4k-vertical": { width: 2160, height: 3840 },
} as const;
export type FormatPreset = keyof typeof FORMAT_PRESETS;

export const MAX_VIDEO_SECONDS = 60;

export const CueSchema = z.object({
  /** Sahne başlangıcına göre saniye */
  start: z.number().min(0),
  end: z.number().min(0),
  text: z.string(),
});
export type Cue = z.infer<typeof CueSchema>;

export const SceneSchema = z.object({
  id: z.string(), // "s01"
  title: z.string(),
  durationSec: z.number().positive(),
  /** Zaman çizelgesi (planlayıcı hesaplar) */
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  narration: z.string(),
  onScreenText: z.string().default(""),
  visualPrompt: z.string(),
  searchQuery: z.string().default(""),
  /** Proje klasörüne göre göreli yol, ör. assets/images/s01.jpg */
  imageFile: z.string().nullable().default(null),
  imageCredit: z.string().nullable().default(null),
  animation: z.enum(ANIMATIONS).default("kenburns-in"),
  transition: z.enum(TRANSITIONS).default("fade"),
  /** Seslendirme dosyası (proje klasörüne göreli) */
  voiceFile: z.string().nullable().default(null),
  voiceDurationSec: z.number().nullable().default(null),
  voiceOffsetSec: z.number().min(0).default(0.1),
  sfxFile: z.string().nullable().default(null),
  subtitles: z.array(CueSchema).default([]),
  /** Artımlı yeniden üretim için girdi özetleri */
  cache: z
    .object({
      imageHash: z.string().nullable().default(null),
      audioHash: z.string().nullable().default(null),
    })
    .default({}),
});
export type Scene = z.infer<typeof SceneSchema>;

export const SettingsSchema = z.object({
  title: z.string(),
  language: z.string().default("tr"),
  template: z.enum(TEMPLATE_IDS).default("cinematic"),
  mode: z.enum(["auto", "approval"]).default("auto"),
  approved: z.boolean().default(false),
  format: z.string().default("vertical"),
  width: z.number().int().positive().default(1080),
  height: z.number().int().positive().default(1920),
  fps: z.number().int().positive().default(30),
  targetDurationSec: z.number().positive().default(45),
  maxDurationSec: z.number().positive().max(MAX_VIDEO_SECONDS).default(MAX_VIDEO_SECONDS),
  voice: z
    .object({
      enabled: z.boolean().default(true),
      provider: z.string().default("auto"),
      gender: z.enum(["female", "male"]).default("female"),
      style: z.enum(VOICE_STYLES).default("documentary"),
      voiceName: z.string().nullable().default(null),
    })
    .default({}),
  music: z
    .object({
      enabled: z.boolean().default(true),
      /** Proje klasörüne göreli yol */
      file: z.string().nullable().default(null),
      mood: z.string().default("calm"),
      volume: z.number().min(0).max(1).default(0.12),
    })
    .default({}),
  subtitles: z
    .object({
      enabled: z.boolean().default(true),
      fontScale: z.number().min(0.5).max(2).default(1),
      position: z.enum(["bottom", "center", "top"]).default("bottom"),
      highlight: z.boolean().default(true),
    })
    .default({}),
  textAnimation: z.enum(TEXT_ANIMATIONS).default("word-reveal"),
  speedFactor: z.number().min(0.5).max(2).default(1),
  render: z
    .object({
      concurrency: z.number().int().min(1).max(8).default(1),
      crf: z.number().int().min(10).max(35).default(20),
      x264Preset: z.string().default("medium"),
    })
    .default({}),
});
export type Settings = z.infer<typeof SettingsSchema>;

export const ProjectFileSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  settings: SettingsSchema,
  scenes: z.array(SceneSchema),
});
export type ProjectFile = z.infer<typeof ProjectFileSchema>;

/** LLM veya ajan tarafından yazılan taslak (senaryo) formatı */
export const DraftSceneSchema = z.object({
  title: z.string().min(1),
  narration: z.string().min(1),
  visual: z.string().min(1),
  searchQuery: z.string().optional(),
  onScreenText: z.string().optional(),
});
export const DraftSchema = z.object({
  title: z.string().min(1),
  language: z.string().optional(),
  scenes: z.array(DraftSceneSchema).min(1).max(20),
});
export type Draft = z.infer<typeof DraftSchema>;

export interface TimelineIssue {
  level: "error" | "warning";
  message: string;
}

/** Sahne süreleri ve toplam süre doğrulaması (render öncesi ve sonrası kullanılır). */
export function validateTimeline(scenes: Scene[], ceilingSec: number): TimelineIssue[] {
  const issues: TimelineIssue[] = [];
  const hardMax = Math.min(ceilingSec, MAX_VIDEO_SECONDS);
  let cursor = 0;
  for (const s of scenes) {
    if (Math.abs(s.startSec - cursor) > 0.01) {
      issues.push({ level: "error", message: `${s.id}: başlangıç ${s.startSec}s, beklenen ${cursor.toFixed(2)}s (boşluk/çakışma)` });
    }
    if (Math.abs(s.endSec - s.startSec - s.durationSec) > 0.01) {
      issues.push({ level: "error", message: `${s.id}: endSec-startSec süre ile uyuşmuyor` });
    }
    cursor = s.endSec;
  }
  if (cursor > hardMax + 0.001) {
    issues.push({ level: "error", message: `Toplam süre ${cursor.toFixed(2)}s, üst sınır ${hardMax}s` });
  }
  return issues;
}

/** startSec/endSec değerlerini sürelerden yeniden hesaplar. */
export function retime(scenes: Scene[]): Scene[] {
  let t = 0;
  return scenes.map((s) => {
    const start = round2(t);
    const end = round2(t + s.durationSec);
    t = end;
    return { ...s, startSec: start, endSec: end };
  });
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function totalDuration(scenes: Scene[]): number {
  return scenes.length ? scenes[scenes.length - 1].endSec : 0;
}
