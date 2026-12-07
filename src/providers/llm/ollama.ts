import { config } from "../../core/config";
import type { LlmProvider } from "./types";

export class OllamaProvider implements LlmProvider {
  readonly id = "ollama";
  constructor(private host = config.ollama.host, private model = config.ollama.model) {}

  async check() {
    try {
      const r = await fetch(`${this.host}/api/tags`, { signal: AbortSignal.timeout(3000) });
      if (!r.ok) return { ok: false as const, reason: `ollama: HTTP ${r.status}` };
      const j = (await r.json()) as { models?: { name: string }[] };
      const names = (j.models ?? []).map((m) => m.name);
      const has = names.some((n) => n === this.model || n.startsWith(this.model + ":") || n.split(":")[0] === this.model.split(":")[0] && this.model.includes(":") === false);
      if (!has) return { ok: false as const, reason: `ollama: model '${this.model}' yüklü değil (yüklü: ${names.join(", ") || "yok"}). Çalıştırın: ollama pull ${this.model}` };
      return { ok: true as const };
    } catch (e) {
      return { ok: false as const, reason: `ollama: ${this.host} adresine ulaşılamadı (ollama serve çalışıyor mu?)` };
    }
  }

  async complete(system: string, user: string): Promise<string> {
    const r = await fetch(`${this.host}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        stream: false,
        format: "json",
        options: { temperature: 0.7, num_ctx: 4096 },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(300_000),
    });
    if (!r.ok) throw new Error(`ollama HTTP ${r.status}`);
    const j = (await r.json()) as { message?: { content?: string } };
    return j.message?.content ?? "";
  }
}
