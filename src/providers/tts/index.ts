import { config } from "../../core/config";
import { log } from "../../core/logger";
import { EdgeTtsProvider } from "./edge";
import { EspeakProvider } from "./espeak";
import { PiperProvider } from "./piper";
import { type TtsAttempt, type TtsProvider, type TtsRequest, type TtsResult, TtsUnavailableError } from "./types";
import { UserVoiceProvider } from "./user";

export * from "./types";

export function buildTtsChain(preferred = "auto", ids = config.ttsProviders): TtsProvider[] {
  const map: Record<string, () => TtsProvider> = {
    piper: () => new PiperProvider(),
    edge: () => new EdgeTtsProvider(),
    espeak: () => new EspeakProvider(),
  };
  const order = preferred !== "auto" && map[preferred] ? [preferred] : ids;
  // Kullanıcının yüklediği ses dosyaları her zaman önce denenir
  return [new UserVoiceProvider(), ...order.filter((i) => map[i]).map((i) => map[i]())];
}

/**
 * Seslendirme sağlayıcılarını sırayla dener. Hiçbiri çalışmazsa TtsUnavailableError fırlatır:
 * sessiz video üretmez ve ücretli servise geçmez.
 */
export async function synthesizeWithFallback(req: TtsRequest, chain: TtsProvider[]): Promise<{ result: TtsResult; attempts: TtsAttempt[] }> {
  const attempts: TtsAttempt[] = [];
  for (const p of chain) {
    try {
      const av = await p.isAvailable(req.lang, req.gender, req.voiceName);
      if (!av.ok) {
        attempts.push({ provider: p.id, status: "skipped", detail: av.reason });
        continue;
      }
      const res = await p.synthesize(req);
      if (res) {
        attempts.push({ provider: p.id, status: "used" });
        return { result: res, attempts };
      }
      attempts.push({ provider: p.id, status: "no-result" });
    } catch (e) {
      log.warn(`TTS sağlayıcı ${p.id} hata verdi: ${(e as Error).message}`);
      attempts.push({ provider: p.id, status: "error", detail: (e as Error).message });
    }
  }
  throw new TtsUnavailableError(req.lang, req.gender, attempts.filter((a) => a.provider !== "user" || a.status === "error"));
}
