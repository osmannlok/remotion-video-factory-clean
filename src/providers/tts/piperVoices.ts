import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../../core/config";
import { fetchJson } from "../../core/http";

const BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/main";

export interface PiperVoiceInfo {
  key: string;
  name: string;
  language: { code: string; name_english: string };
  quality: string;
  files: Record<string, { size_bytes: number }>;
}

/** Piper ses kataloğunu indirir ve dile göre süzer. Türkçe ses bulunabilirliği KURULUM SIRASINDA doğrulanır. */
export async function listRemoteVoices(langPrefix: string): Promise<PiperVoiceInfo[]> {
  const all = await fetchJson<Record<string, PiperVoiceInfo>>(`${BASE}/voices.json`, {}, 30000);
  return Object.values(all).filter((v) => v.language.code.toLowerCase().startsWith(langPrefix.toLowerCase()));
}

export async function installVoice(v: PiperVoiceInfo, dir = config.piper.modelsDir): Promise<string[]> {
  await fs.mkdir(dir, { recursive: true });
  const wanted = Object.keys(v.files).filter((f) => f.endsWith(".onnx") || f.endsWith(".onnx.json"));
  const saved: string[] = [];
  for (const f of wanted) {
    const dest = path.join(dir, path.basename(f));
    const r = await fetch(`${BASE}/${f}`, { signal: AbortSignal.timeout(600_000), redirect: "follow" });
    if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
    await fs.writeFile(dest, Buffer.from(await r.arrayBuffer()));
    saved.push(dest);
  }
  return saved;
}
