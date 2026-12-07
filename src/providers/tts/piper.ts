import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../../core/config";
import { commandExists, run } from "../../core/exec";
import { fileHasAudio, toWav } from "./common";
import type { Gender, TtsProvider, TtsRequest, TtsResult, VoiceStyle } from "./types";

/** Bilinen Piper seslerinin cinsiyeti (model dosyaları cinsiyet bilgisi taşımaz). */
export const PIPER_GENDER: Record<string, Gender> = {
  "tr_TR-dfki": "male", "tr_TR-fahrettin": "male", "tr_TR-fettah": "male",
  "en_US-amy": "female", "en_US-lessac": "female", "en_US-kathleen": "female", "en_US-ryan": "male", "en_US-joe": "male", "en_US-hfc_male": "male", "en_US-hfc_female": "female",
  "en_GB-alba": "female", "en_GB-jenny_dioco": "female", "en_GB-northern_english_male": "male",
  "de_DE-thorsten": "male", "de_DE-eva_k": "female", "fr_FR-siwis": "female", "fr_FR-gilles": "male", "es_ES-davefx": "male", "es_ES-sharvard": "male",
};

const LENGTH_SCALE: Record<VoiceStyle, number> = { energetic: 0.9, serious: 1.05, documentary: 1.0, friendly: 0.96 };

export interface PiperModel { name: string; file: string; lang: string; gender: Gender | null }

export async function listPiperModels(dir = config.piper.modelsDir): Promise<PiperModel[]> {
  let files: string[] = [];
  try {
    files = await fs.readdir(dir);
  } catch {
    return [];
  }
  return files
    .filter((f) => f.endsWith(".onnx"))
    .map((f) => {
      const name = f.replace(/\.onnx$/, "");
      const key = name.split("-").slice(0, 2).join("-");
      return { name, file: path.join(dir, f), lang: name.split("_")[0].toLowerCase(), gender: PIPER_GENDER[key] ?? null };
    });
}

export class PiperProvider implements TtsProvider {
  readonly id = "piper";
  constructor(private bin = config.piper.bin, private dir = config.piper.modelsDir) {}

  private async pick(lang: string, gender: Gender, voiceName?: string | null): Promise<PiperModel | null> {
    const models = await listPiperModels(this.dir);
    if (voiceName) return models.find((m) => m.name === voiceName) ?? null;
    return models.find((m) => m.lang === lang && m.gender === gender) ?? null;
  }

  async isAvailable(lang: string, gender: Gender, voiceName?: string | null) {
    if (!(await commandExists(this.bin))) return { ok: false as const, reason: `'${this.bin}' bulunamadı (pip install piper-tts)` };
    const m = await this.pick(lang, gender, voiceName);
    if (!m) return { ok: false as const, reason: `${lang}/${gender} için Piper modeli yok (${this.dir}). Kurulum: npm run vf -- voices list --lang ${lang}` };
    return { ok: true as const };
  }

  async synthesize(req: TtsRequest): Promise<TtsResult | null> {
    const m = await this.pick(req.lang, req.gender, req.voiceName);
    if (!m) return null;
    const help = await run(this.bin, ["--help"]);
    const underscore = /--output_file/.test(help.stdout + help.stderr);
    const out = req.outFile + ".piper.wav";
    const args = ["-m", m.file, "-f", out, underscore ? "--length_scale" : "--length-scale", String(LENGTH_SCALE[req.style])];
    const r = await run(this.bin, args, { input: req.text, timeoutMs: 120_000 });
    if (r.code !== 0 || !(await fileHasAudio(out))) throw new Error(`piper başarısız (kod ${r.code}): ${r.stderr.trim().slice(0, 200)}`);
    await toWav(out, req.outFile);
    await fs.rm(out, { force: true });
    return { file: req.outFile, provider: this.id, voice: m.name };
  }
}
