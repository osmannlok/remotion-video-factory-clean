import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(here, "..", "..");

dotenv.config({ path: path.join(ROOT_DIR, ".env"), quiet: true } as dotenv.DotenvConfigOptions);

function list(name: string, def: string): string[] {
  return (process.env[name] ?? def)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function abs(p: string): string {
  return path.isAbsolute(p) ? p : path.resolve(ROOT_DIR, p);
}

export const config = {
  rootDir: ROOT_DIR,
  projectsDir: abs(process.env.VF_PROJECTS_DIR ?? "./projects"),
  mediaLibraryDir: abs(process.env.VF_MEDIA_LIBRARY_DIR ?? "./media-library"),
  llmProviders: list("LLM_PROVIDERS", "ollama,openai-compatible"),
  imageProviders: list("IMAGE_PROVIDERS", "user,comfyui,pexels,pixabay,openverse"),
  ttsProviders: list("TTS_PROVIDERS", "piper,edge,espeak"),
  ollama: {
    host: process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434",
    model: process.env.OLLAMA_MODEL ?? "qwen2.5:7b",
  },
  openaiCompat: {
    baseUrl: (process.env.LLM_BASE_URL ?? "").replace(/\/$/, ""),
    apiKey: process.env.LLM_API_KEY ?? "",
    model: process.env.LLM_MODEL ?? "",
    confirmedFree: process.env.LLM_CONFIRMED_FREE === "1",
  },
  comfy: {
    url: (process.env.COMFYUI_URL ?? "http://127.0.0.1:8188").replace(/\/$/, ""),
    ckpt: process.env.COMFYUI_CKPT ?? "sd_xl_turbo_1.0_fp16.safetensors",
    width: Number(process.env.COMFYUI_WIDTH ?? 512),
    height: Number(process.env.COMFYUI_HEIGHT ?? 896),
    steps: Number(process.env.COMFYUI_STEPS ?? 2),
  },
  pexelsKey: process.env.PEXELS_API_KEY ?? "",
  pixabayKey: process.env.PIXABAY_API_KEY ?? "",
  piper: {
    bin: process.env.PIPER_BIN ?? "piper",
    modelsDir: abs(process.env.PIPER_MODELS_DIR ?? "./models/piper"),
  },
  edgeBin: process.env.EDGE_TTS_BIN ?? "edge-tts",
  espeakBin: process.env.ESPEAK_BIN ?? "espeak-ng",
  chromePath: process.env.CHROME_PATH || undefined,
  gl: process.env.VF_GL || "swangle",
};

export type Config = typeof config;
