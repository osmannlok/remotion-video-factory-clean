export type Gender = "female" | "male";
export type VoiceStyle = "energetic" | "serious" | "documentary" | "friendly";

export interface TtsRequest {
  text: string;
  lang: string;
  gender: Gender;
  style: VoiceStyle;
  voiceName?: string | null;
  sceneId: string;
  sceneIndex: number;
  /** Çıktı WAV dosyası (mutlak) */
  outFile: string;
  uploadsDir: string;
}

export interface TtsResult {
  file: string;
  provider: string;
  voice: string;
}

export type Availability = { ok: true } | { ok: false; reason: string };

export interface TtsProvider {
  readonly id: string;
  /** Bu dil ve cinsiyet için kullanılabilir mi? */
  isAvailable(lang: string, gender: Gender, voiceName?: string | null): Promise<Availability>;
  synthesize(req: TtsRequest): Promise<TtsResult | null>;
}

export interface TtsAttempt {
  provider: string;
  status: "used" | "skipped" | "error" | "no-result";
  detail?: string;
}

export class TtsUnavailableError extends Error {
  constructor(public lang: string, public gender: Gender, public attempts: TtsAttempt[]) {
    super(
      `Seslendirme üretilemedi (dil=${lang}, cinsiyet=${gender}).\n` +
        attempts.map((a) => `  - ${a.provider}: ${a.status}${a.detail ? " — " + a.detail : ""}`).join("\n") +
        `\n\nVideo SESSİZ üretilmedi ve ücretli servise GEÇİLMEDİ. Alternatifler:\n` +
        `  1) Yerel Piper kur: pip install piper-tts && npm run vf -- voices list --lang ${lang}  (sonra: voices install <anahtar>)\n` +
        `  2) Ücretsiz bulut: pipx install edge-tts (internet gerekir)\n` +
        `  3) Yerel yedek: sudo apt install espeak-ng (robotik ama çevrimdışı)\n` +
        `  4) Kendi seslendirmenizi projedeki assets/uploads/ klasörüne voice-01.mp3, voice-02.mp3 ... adıyla koyun\n` +
        `  5) Sessiz/yalnız müzikli video istiyorsanız bunu AÇIKÇA belirtin: vf settings set voice.enabled=false`,
    );
    this.name = "TtsUnavailableError";
  }
}
