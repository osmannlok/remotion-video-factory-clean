/**
 * Otomatik sahne motoru:
 *  metin analizi → süre hesabı → senaryo (taslak) → sahne sayısı → görsel açıklaması
 *  → animasyon → anlatım → altyazı → sahne JSON.
 */
import {
  type Draft, type Scene, type Settings, DraftSchema, FORMAT_PRESETS, retime, round2, validateTimeline,
} from "../core/schema";
import { computeSubtitleLayout } from "../core/subtitleLayout";
import {
  analyzeText, capitalize, countWords, keywords, splitSentences, tokenize, wordsPerSecond,
} from "./analyze";
import { buildCues } from "./subtitles";
import { TEMPLATE_META } from "./templateMeta";

export const MIN_SCENE_SEC = 2.5;
/** Konuşma öncesi (0.25s) ve sonrası (~0.55s) boşluk */
export const SCENE_PAD_SEC = 0.8;

export class ScriptTooLongError extends Error {
  constructor(
    public totalSec: number,
    public ceilingSec: number,
    public overWords: number,
  ) {
    super(
      `Senaryo çok uzun: tahmini ${totalSec.toFixed(1)}s, izin verilen ${ceilingSec}s. ` +
        `Yaklaşık ${overWords} kelime kısaltın (veya süreyi artırın; üst sınır 60s).`,
    );
    this.name = "ScriptTooLongError";
  }
}

export function recommendedSceneCount(targetSec: number): number {
  return Math.max(3, Math.min(12, Math.round(targetSec / 6)));
}

export function ceilingOf(settings: Pick<Settings, "targetDurationSec" | "maxDurationSec">): number {
  return Math.min(settings.targetDurationSec, settings.maxDurationSec, 60);
}

export function defaultSettings(partial: Partial<Settings> & { title: string }): Settings {
  const preset = partial.format && partial.format in FORMAT_PRESETS ? FORMAT_PRESETS[partial.format as keyof typeof FORMAT_PRESETS] : null;
  const tpl = partial.template ?? "cinematic";
  return {
    language: "tr",
    template: tpl,
    mode: "auto",
    approved: false,
    format: "vertical",
    width: preset?.width ?? 1080,
    height: preset?.height ?? 1920,
    fps: 30,
    targetDurationSec: 45,
    maxDurationSec: 60,
    voice: { enabled: true, provider: "auto", gender: "female", style: "documentary", voiceName: null },
    music: { enabled: true, file: null, mood: "calm", volume: 0.12 },
    subtitles: { enabled: true, fontScale: 1, position: "bottom", highlight: true },
    textAnimation: TEMPLATE_META[tpl].textAnimation,
    speedFactor: 1,
    render: { concurrency: 1, crf: 20, x264Preset: "medium" },
    ...partial,
  } as Settings;
}

export function naturalSceneSec(narration: string, lang: string, style?: string): number {
  const speech = countWords(narration) / wordsPerSecond(lang, style);
  return Math.max(MIN_SCENE_SEC, round2(speech + SCENE_PAD_SEC));
}

export interface PlanResult {
  scenes: Scene[];
  warnings: string[];
}

/** Taslaktan (senaryo) tam sahne listesi üretir. Toplam süre tavanı aşılırsa ScriptTooLongError atar. */
export function planFromDraft(draftIn: Draft, settings: Settings): PlanResult {
  const draft = DraftSchema.parse(draftIn);
  const lang = settings.language;
  const style = settings.voice.style;
  const meta = TEMPLATE_META[settings.template];
  const ceiling = ceilingOf(settings);
  const warnings: string[] = [];

  let durations = draft.scenes.map((s) => naturalSceneSec(s.narration, lang, style));
  let sum = durations.reduce((a, b) => a + b, 0);
  if (sum > ceiling + 0.001) {
    const over = Math.ceil(((sum - ceiling) * wordsPerSecond(lang, style)) / 1);
    throw new ScriptTooLongError(sum, ceiling, over);
  }
  if (sum < ceiling * 0.85) {
    const f = Math.min(ceiling / sum, 1.35);
    durations = durations.map((d) => Math.floor(d * f * 100) / 100);
    sum = durations.reduce((a, b) => a + b, 0);
    warnings.push(`Anlatım hedef süreden kısa; sahneler ${f.toFixed(2)}x uzatıldı (toplam ${sum.toFixed(1)}s / hedef ${ceiling}s).`);
  }

  const layout = computeSubtitleLayout(settings.width, settings.height, settings.subtitles.fontScale, settings.subtitles.position);
  const n = draft.scenes.length;
  let scenes: Scene[] = draft.scenes.map((d, i) => {
    const anim = i === 0 ? "kenburns-in" : i === n - 1 && meta.animations.includes("kenburns-out") ? "kenburns-out" : meta.animations[i % meta.animations.length];
    const trans = i === 0 ? "fade" : meta.transitions[i % meta.transitions.length];
    const dur = durations[i];
    return {
      id: `s${String(i + 1).padStart(2, "0")}`,
      title: d.title,
      durationSec: dur,
      startSec: 0,
      endSec: dur,
      narration: d.narration.trim(),
      onScreenText: (d.onScreenText ?? d.title).trim(),
      visualPrompt: `${d.visual}, ${meta.styleHint}`,
      searchQuery: d.searchQuery ?? keywords(`${d.title} ${d.visual}`, "en", 3).join(" "),
      imageFile: null,
      imageCredit: null,
      animation: anim,
      transition: trans,
      voiceFile: null,
      voiceDurationSec: null,
      voiceOffsetSec: 0.1,
      sfxFile: null,
      subtitles: [],
      cache: { imageHash: null, audioHash: null },
    };
  });
  scenes = retime(scenes).map((s) => ({
    ...s,
    subtitles: buildCues(s.narration, s.voiceOffsetSec, Math.max(s.voiceOffsetSec + 0.5, s.durationSec - 0.35), layout.maxCharsPerLine),
  }));

  const issues = validateTimeline(scenes, ceiling);
  const errs = issues.filter((i) => i.level === "error");
  if (errs.length) throw new Error("Zaman çizelgesi hatası: " + errs.map((e) => e.message).join("; "));
  if (n < 3) warnings.push(`Yalnızca ${n} sahne var; ${recommendedSceneCount(ceiling)} sahne önerilir.`);
  return { scenes, warnings };
}

/**
 * LLM kullanmadan, kaynak metinden çıkarımsal (extractive) taslak üretir.
 * Metin bütçeye sığmıyorsa en önemsiz cümleler atılır; atılanlar uyarı olarak bildirilir.
 */
export function draftFromSourceText(text: string, settings: Settings): { draft: Draft; warnings: string[] } {
  const lang = settings.language;
  const a = analyzeText(text, lang);
  const sentences = splitSentences(text);
  const kw = new Set(a.keywords);
  const score = sentences.map((s, i) => {
    const toks = tokenize(s, lang);
    const k = toks.filter((t) => kw.has(t)).length;
    return k / Math.sqrt(Math.max(4, toks.length)) + (i === 0 ? 1 : 0) + (i === sentences.length - 1 ? 0.2 : 0);
  });
  const ceiling = ceilingOf(settings);
  const wps = wordsPerSecond(lang, settings.voice.style);
  const warnings: string[] = [];

  let keep = sentences.map((_, i) => i);
  const build = (idx: number[]): Draft => {
    const chosen = idx.map((i) => sentences[i]);
    const nScenes = Math.min(chosen.length, recommendedSceneCount(ceiling));
    const totalWords = chosen.reduce((s, c) => s + countWords(c), 0);
    const per = totalWords / nScenes;
    const groups: string[][] = [[]];
    let acc = 0;
    for (const s of chosen) {
      const cur = groups[groups.length - 1];
      if (acc >= per && groups.length < nScenes) {
        groups.push([s]);
        acc = countWords(s);
      } else {
        cur.push(s);
        acc += countWords(s);
      }
    }
    const usedTitles = new Set<string>();
    return {
      title: settings.title,
      language: lang,
      scenes: groups.map((g, i) => {
        const narration = g.join(" ");
        const kws = keywords(narration, lang, 4);
        const pick = kws.find((k) => !usedTitles.has(k)) ?? kws[0];
        if (pick) usedTitles.add(pick);
        const title = capitalize(pick ?? `Bölüm ${i + 1}`, lang);
        return {
          title,
          narration,
          onScreenText: title,
          visual: `${kws.slice(0, 3).join(", ") || title}, no text, no watermark`,
          searchQuery: kws.slice(0, 2).join(" "),
        };
      }),
    };
  };

  for (let guard = 0; guard < 200; guard++) {
    const draft = build(keep);
    try {
      planFromDraft(draft, settings);
      const dropped = sentences.length - keep.length;
      if (dropped > 0) warnings.push(`${dropped} cümle süre sınırına (${ceiling}s) sığmadığı için çıkarıldı. Önemli bir bölüm eksikse metni kısaltıp tekrar verin.`);
      return { draft, warnings };
    } catch (e) {
      if (!(e instanceof ScriptTooLongError)) throw e;
      if (keep.length <= 1) throw e;
      // en düşük puanlı cümleyi (ilk cümle hariç) çıkar
      let worst = -1;
      let ws = Infinity;
      for (const i of keep) if (score[i] < ws && i !== 0) (ws = score[i]), (worst = i);
      if (worst < 0) throw e;
      keep = keep.filter((i) => i !== worst);
    }
  }
  throw new Error("Kaynak metin süreye sığdırılamadı.");
}
