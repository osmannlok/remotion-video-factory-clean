/** Metin analizi: cümle bölme, dil tespiti, anahtar kelime, konuşma süresi tahmini. */

/** Saniyedeki ortalama kelime sayısı (TTS konuşma hızı tahmini). */
export const WORDS_PER_SECOND: Record<string, number> = { tr: 2.3, en: 2.6, de: 2.3, fr: 2.6, es: 2.8 };

export function wordsPerSecond(lang: string, voiceStyle?: string): number {
  const base = WORDS_PER_SECOND[lang] ?? 2.4;
  if (voiceStyle === "energetic") return base * 1.08;
  if (voiceStyle === "serious" || voiceStyle === "documentary") return base * 0.95;
  return base;
}

const STOP_TR = new Set(
  "ve ile bir bu şu o da de ki mi mı mu mü için gibi ama fakat çok daha en her ise ya veya ancak olarak olan olarak kadar sonra önce üzerinde içinde bunu şunu onu bunlar ne nasıl neden hem çünkü yani ise".split(" "),
);
const STOP_EN = new Set(
  "the a an and or of to in on for with is are was were be been it this that these those as at by from but not you your we our they their he she his her its into over than then so if about can will just more most very".split(" "),
);

export function splitSentences(text: string): string[] {
  return text
    .replace(/\r/g, "")
    .split(/\n{2,}|\n/)
    .flatMap((para) => para.split(/(?<=[.!?…])\s+/))
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 0);
}

export function tokenize(text: string, lang = "tr"): string[] {
  const loc = lang === "tr" ? "tr-TR" : "en-US";
  return text
    .toLocaleLowerCase(loc)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function detectLanguage(text: string): string {
  if (/[ğüşıöçĞÜŞİÖÇ]/.test(text)) return "tr";
  const toks = tokenize(text, "en");
  const tr = toks.filter((t) => STOP_TR.has(t)).length;
  const en = toks.filter((t) => STOP_EN.has(t)).length;
  return tr > en ? "tr" : "en";
}

export function keywords(text: string, lang: string, n = 6): string[] {
  const stop = lang === "tr" ? STOP_TR : STOP_EN;
  const freq = new Map<string, number>();
  for (const t of tokenize(text, lang)) {
    if (t.length < 4 || stop.has(t) || /^\d+$/.test(t)) continue;
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, n)
    .map(([w]) => w);
}

export function capitalize(s: string, lang = "tr"): string {
  if (!s) return s;
  const loc = lang === "tr" ? "tr-TR" : "en-US";
  return s.charAt(0).toLocaleUpperCase(loc) + s.slice(1);
}

export interface TextAnalysis {
  language: string;
  wordCount: number;
  sentenceCount: number;
  keywords: string[];
  estimatedSpeechSec: number;
}

export function analyzeText(text: string, language?: string): TextAnalysis {
  const lang = language ?? detectLanguage(text);
  const words = countWords(text);
  return {
    language: lang,
    wordCount: words,
    sentenceCount: splitSentences(text).length,
    keywords: keywords(text, lang, 8),
    estimatedSpeechSec: words / wordsPerSecond(lang),
  };
}
