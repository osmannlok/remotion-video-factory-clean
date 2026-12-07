import { config } from "../../core/config";
import type { LlmProvider } from "./types";

/**
 * OpenAI uyumlu uç (OpenRouter ":free", Groq ücretsiz katman, Google AI Studio uyumluluk ucu vb.).
 * Ücretli kullanıma karşı koruma:
 *  - OpenRouter: model kimliği ":free" ile bitmeli veya /models fiyatı 0 olmalı.
 *  - Diğer uçlar: kullanıcı .env içinde LLM_CONFIRMED_FREE=1 ile ücretsiz olduğunu açıkça onaylamalı.
 * Bu sağlayıcı OpenCode'un model/anahtarlarını KULLANMAZ.
 */
export class OpenAiCompatibleProvider implements LlmProvider {
  readonly id = "openai-compatible";
  constructor(private c = config.openaiCompat) {}

  async check() {
    if (!this.c.baseUrl || !this.c.model) return { ok: false as const, reason: "openai-compatible: LLM_BASE_URL / LLM_MODEL tanımlı değil" };
    if (!this.c.apiKey) return { ok: false as const, reason: "openai-compatible: LLM_API_KEY tanımlı değil" };
    const host = new URL(this.c.baseUrl).host;
    if (host.includes("openrouter.ai")) {
      if (this.c.model.endsWith(":free")) return { ok: true as const };
      try {
        const r = await fetch(`${this.c.baseUrl}/models`, { signal: AbortSignal.timeout(8000) });
        const j = (await r.json()) as { data?: { id: string; pricing?: { prompt?: string; completion?: string } }[] };
        const m = j.data?.find((x) => x.id === this.c.model);
        if (m && Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0) return { ok: true as const };
      } catch {
        /* düş */
      }
      return { ok: false as const, reason: `openai-compatible: '${this.c.model}' ücretsiz olarak doğrulanamadı (OpenRouter'da ':free' modeller kullanın)` };
    }
    if (!this.c.confirmedFree) {
      return { ok: false as const, reason: `openai-compatible: ${host} için ücretsiz erişim doğrulanamıyor. Ücretsiz katman kullandığınızı doğruluyorsanız .env içine LLM_CONFIRMED_FREE=1 ekleyin` };
    }
    return { ok: true as const };
  }

  async complete(system: string, user: string): Promise<string> {
    const r = await fetch(`${this.c.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.c.apiKey}` },
      body: JSON.stringify({
        model: this.c.model,
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!r.ok) throw new Error(`LLM HTTP ${r.status}`); // gövdeyi loglama: anahtar sızıntısı riski yok ama gereksiz
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    return j.choices?.[0]?.message?.content ?? "";
  }
}
