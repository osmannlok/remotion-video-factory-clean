import { describe, expect, it } from "vitest";
import { fetchWithFallback } from "../src/providers/image";
import type { ImageProvider, ImageRequest } from "../src/providers/image";
import { TtsUnavailableError, synthesizeWithFallback } from "../src/providers/tts";
import type { TtsProvider, TtsRequest } from "../src/providers/tts";
import { OpenAiCompatibleProvider } from "../src/providers/llm/openaiCompatible";

const req: ImageRequest = { sceneId: "s01", sceneIndex: 1, prompt: "p", query: "q", width: 1080, height: 1920, workDir: "/tmp/x", uploadsDir: "/tmp/y" };
const mk = (id: string, behavior: "ok" | "throw" | "none" | "unavailable"): ImageProvider => ({
  id,
  isAvailable: async () => (behavior === "unavailable" ? { ok: false, reason: "yok" } : { ok: true }),
  fetch: async () => {
    if (behavior === "throw") throw new Error("patladı");
    if (behavior === "none") return null;
    return { file: "/tmp/a.jpg", provider: id, license: { name: "CC0", commercialUse: true, attributionRequired: false } };
  },
});

describe("görsel sağlayıcı zinciri", () => {
  it("başarısız sağlayıcıdan sonrakine geçer", async () => {
    const { result, attempts } = await fetchWithFallback(req, [mk("a", "unavailable"), mk("b", "throw"), mk("c", "none"), mk("d", "ok")]);
    expect(result?.provider).toBe("d");
    expect(attempts.map((a) => a.status)).toEqual(["skipped", "error", "no-result", "used"]);
  });
  it("hepsi başarısız olursa fırlatmaz, null döner", async () => {
    const { result, attempts } = await fetchWithFallback(req, [mk("a", "throw"), mk("b", "none")]);
    expect(result).toBeNull();
    expect(attempts).toHaveLength(2);
  });
});

const treq: TtsRequest = { text: "merhaba", lang: "tr", gender: "female", style: "documentary", sceneId: "s01", sceneIndex: 1, outFile: "/tmp/o.wav", uploadsDir: "/tmp/u" };
const tts = (id: string, ok: boolean): TtsProvider => ({
  id,
  isAvailable: async () => (ok ? { ok: true } : { ok: false, reason: "kurulu değil" }),
  synthesize: async () => ({ file: "/tmp/o.wav", provider: id, voice: "v" }),
});

describe("TTS zinciri", () => {
  it("ilk kullanılabilir sağlayıcıyı kullanır", async () => {
    const { result } = await synthesizeWithFallback(treq, [tts("piper", false), tts("edge", true)]);
    expect(result.provider).toBe("edge");
  });
  it("hiçbiri yoksa TtsUnavailableError atar (sessiz video/ücretli geçiş yok) ve alternatif sunar", async () => {
    await expect(synthesizeWithFallback(treq, [tts("piper", false), tts("edge", false)])).rejects.toBeInstanceOf(TtsUnavailableError);
    await expect(synthesizeWithFallback(treq, [tts("piper", false)])).rejects.toThrow(/Alternatifler/);
  });
});

describe("LLM ücretsiz doğrulaması", () => {
  it("ücretsiz olduğu onaylanmamış uçları reddeder", async () => {
    const p = new OpenAiCompatibleProvider({ baseUrl: "https://api.example.com/v1", apiKey: "k-123456", model: "m", confirmedFree: false });
    const c = await p.check();
    expect(c.ok).toBe(false);
  });
  it("OpenRouter ':free' modelini kabul eder, ücretliyi etmez", async () => {
    const free = new OpenAiCompatibleProvider({ baseUrl: "https://openrouter.ai/api/v1", apiKey: "k-123456", model: "x/y:free", confirmedFree: false });
    expect((await free.check()).ok).toBe(true);
  });
  it("anahtar yoksa kullanılamaz", async () => {
    const p = new OpenAiCompatibleProvider({ baseUrl: "https://a/v1", apiKey: "", model: "m", confirmedFree: true });
    expect((await p.check()).ok).toBe(false);
  });
});
