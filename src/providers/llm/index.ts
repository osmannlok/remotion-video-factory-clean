import { config } from "../../core/config";
import { type Draft, DraftSchema, type Settings } from "../../core/schema";
import { log } from "../../core/logger";
import { recommendedSceneCount, ceilingOf } from "../../scene-engine/plan";
import { wordsPerSecond } from "../../scene-engine/analyze";
import { OllamaProvider } from "./ollama";
import { OpenAiCompatibleProvider } from "./openaiCompatible";
import { LlmUnavailableError, type LlmProvider } from "./types";

export { LlmUnavailableError } from "./types";
export type { LlmProvider } from "./types";

export function buildLlmChain(ids = config.llmProviders): LlmProvider[] {
  const map: Record<string, () => LlmProvider> = {
    ollama: () => new OllamaProvider(),
    "openai-compatible": () => new OpenAiCompatibleProvider(),
  };
  return ids.filter((i) => map[i]).map((i) => map[i]());
}

export async function pickLlm(chain: LlmProvider[] = buildLlmChain()): Promise<LlmProvider> {
  const reasons: string[] = [];
  for (const p of chain) {
    const c = await p.check();
    if (c.ok) return p;
    reasons.push(c.reason);
  }
  throw new LlmUnavailableError(reasons);
}

export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Yanıtta JSON bulunamadı");
  return JSON.parse(text.slice(start, end + 1));
}

function scriptPrompt(topic: string, settings: Settings, sourceText?: string) {
  const ceiling = ceilingOf(settings);
  const n = recommendedSceneCount(ceiling);
  const wps = wordsPerSecond(settings.language, settings.voice.style);
  const budget = Math.floor((ceiling - n * 0.8) * wps * 0.95);
  const langName = settings.language === "tr" ? "Türkçe" : settings.language === "en" ? "English" : settings.language;
  const system =
    `Sen kısa dikey videolar için senaryo yazan bir yazarsın. Yalnızca geçerli JSON döndür. ` +
    `Şema: {"title":string,"scenes":[{"title":string,"narration":string,"visual":string,"searchQuery":string,"onScreenText":string}]}. ` +
    `narration ${langName} yazılır; visual ve searchQuery İngilizce yazılır (görsel arama/üretim için), görselde yazı/logo olmamalı.`;
  const user =
    `Konu: ${topic}\n` +
    (sourceText ? `Kaynak metin:\n${sourceText}\n` : "") +
    `Video süresi: ${ceiling} saniye. Yaklaşık ${n} sahne yaz. Tüm narration alanlarının toplamı EN FAZLA ${budget} kelime olsun. ` +
    `Her sahne tek bir fikir anlatsın; ilk sahne dikkat çekici bir açılış, son sahne kısa bir kapanış olsun. onScreenText en fazla 4 kelime.`;
  return { system, user };
}

/** LLM ile senaryo taslağı üretir; geçersiz JSON'da bir kez hata mesajıyla yeniden dener. */
export async function generateDraft(topic: string, settings: Settings, opts: { sourceText?: string; provider?: LlmProvider } = {}): Promise<Draft> {
  const provider = opts.provider ?? (await pickLlm());
  log.info(`LLM sağlayıcısı: ${provider.id}`);
  const { system, user } = scriptPrompt(topic, settings, opts.sourceText);
  let lastErr = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await provider.complete(system, attempt === 0 ? user : `${user}\n\nÖnceki yanıt geçersizdi (${lastErr}). Sadece şemaya uygun JSON döndür.`);
    try {
      return DraftSchema.parse(extractJson(raw));
    } catch (e) {
      lastErr = (e as Error).message.slice(0, 200);
    }
  }
  throw new Error(`LLM geçerli bir senaryo üretemedi: ${lastErr}`);
}

/** Anlatım metnini başka bir dile çevirir (yalnızca LLM varsa). */
export async function translateNarrations(texts: string[], toLang: string, provider?: LlmProvider): Promise<string[]> {
  const p = provider ?? (await pickLlm());
  const system = `Çevirmensin. Yalnızca JSON döndür: {"items":[string,...]}. Aynı sayıda öğe ve aynı sırayı koru. Hedef dil kodu: ${toLang}. Sesli anlatıma uygun, doğal ve kısa tut.`;
  const raw = await p.complete(system, JSON.stringify({ items: texts }));
  const j = extractJson(raw) as { items?: string[] };
  if (!Array.isArray(j.items) || j.items.length !== texts.length) throw new Error("Çeviri yanıtı beklenen biçimde değil");
  return j.items.map(String);
}
