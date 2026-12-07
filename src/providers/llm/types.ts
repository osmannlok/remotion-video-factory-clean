export interface LlmProvider {
  readonly id: string;
  /** Kullanılabilir mi? false ise neden döndürülür. */
  check(): Promise<{ ok: true } | { ok: false; reason: string }>;
  /** JSON modunda tek istek/yanıt */
  complete(system: string, user: string): Promise<string>;
}

export class LlmUnavailableError extends Error {
  constructor(public reasons: string[]) {
    super(
      "Kullanılabilir LLM sağlayıcısı yok:\n  - " + reasons.join("\n  - ") +
        "\nAlternatifler: (1) `ollama serve` çalıştırıp bir model indirin (ollama pull qwen2.5:7b); " +
        "(2) senaryoyu kendiniz/OpenCode ajanı yazıp `vf plan --draft taslak.json` ile verin; " +
        "(3) hazır metni `--text-file` ile verin (LLM'siz çıkarımsal mod).",
    );
    this.name = "LlmUnavailableError";
  }
}
