import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { config } from "../core/config";
import { commandExists, run } from "../core/exec";
import { fetchJson } from "../core/http";
import { listPiperModels } from "../providers/tts/piper";
import { listMedia } from "../media/library";

export interface DoctorItem { name: string; status: "ok" | "warn" | "fail"; detail: string; fix?: string; required?: boolean }

export async function findChrome(): Promise<string | null> {
  if (config.chromePath) return config.chromePath;
  for (const c of ["chromium", "chromium-browser", "google-chrome", "google-chrome-stable"]) if (await commandExists(c)) return c;
  return null;
}

export async function runDoctor(): Promise<DoctorItem[]> {
  const out: DoctorItem[] = [];
  const add = (i: DoctorItem) => out.push(i);

  // İşletim sistemi
  let osName = `${os.platform()} ${os.release()}`;
  try {
    const rel = await fs.readFile("/etc/os-release", "utf8");
    osName = rel.match(/PRETTY_NAME="?([^"\n]+)/)?.[1] ?? osName;
  } catch { /* yok */ }
  add({ name: "İşletim sistemi", status: /ubuntu/i.test(osName) ? "ok" : "warn", detail: osName, fix: "Ubuntu 22.04/24.04 önerilir; diğer Linux dağıtımlarında da çalışması beklenir." });

  const major = Number(process.versions.node.split(".")[0]);
  add({ name: "Node.js", status: major >= 20 ? "ok" : "fail", detail: `v${process.versions.node}`, required: true, fix: "Node.js LTS (≥20) kurun: https://nodejs.org veya nvm install --lts" });

  for (const bin of ["ffmpeg", "ffprobe"]) {
    if (await commandExists(bin)) {
      const v = (await run(bin, ["-version"])).stdout.split("\n")[0];
      add({ name: bin, status: "ok", detail: v.slice(0, 60), required: true });
    } else add({ name: bin, status: "fail", detail: "bulunamadı", required: true, fix: "sudo apt install ffmpeg" });
  }
  if (await commandExists("ffmpeg")) {
    const enc = (await run("ffmpeg", ["-hide_banner", "-encoders"])).stdout;
    add({ name: "ffmpeg libx264+aac", status: /libx264/.test(enc) && /\baac\b/.test(enc) ? "ok" : "warn", detail: /libx264/.test(enc) ? "libx264 var" : "libx264 yok", fix: "sudo apt install ffmpeg (tam sürüm)" });
  }

  const chrome = await findChrome();
  add({ name: "Chromium", status: chrome ? "ok" : "warn", detail: chrome ?? "sistemde yok", fix: "Remotion ilk render'da chrome-headless-shell indirir (internet gerekir). Çevrimdışı için: npx remotion browser ensure  veya  sudo apt install chromium  ve .env'de CHROME_PATH" });

  for (const [bin, req] of [["python3", false], ["git", false]] as const) {
    add({ name: bin, status: (await commandExists(bin)) ? "ok" : "warn", detail: (await commandExists(bin)) ? "var" : "yok", required: req, fix: `sudo apt install ${bin === "python3" ? "python3 python3-pip pipx" : bin}` });
  }

  const gb = os.totalmem() / 2 ** 30;
  add({ name: "RAM", status: gb >= 8 ? "ok" : "warn", detail: `${gb.toFixed(1)} GB (boş ${(os.freemem() / 2 ** 30).toFixed(1)} GB)`, fix: "8 GB altında 1080p render yavaşlar; swap ekleyin ve VF_GL=swangle kullanın." });

  const df = await run("df", ["-Pk", config.rootDir]);
  const avail = Number(df.stdout.trim().split("\n").pop()?.split(/\s+/)[3] ?? 0) / 1024 / 1024;
  add({ name: "Boş disk", status: avail >= 10 ? "ok" : "warn", detail: `${avail.toFixed(0)} GB`, fix: "Render ve görseller için en az 10 GB boş alan önerilir." });

  if (await commandExists("nvidia-smi")) {
    const r = await run("nvidia-smi", ["--query-gpu=name,memory.total,memory.used", "--format=csv,noheader"]);
    add({ name: "NVIDIA GPU", status: "ok", detail: r.stdout.trim().split("\n")[0] || "algılandı", fix: "Opsiyonel: ComfyUI için kullanılır. Remotion render GPU gerektirmez." });
  } else add({ name: "NVIDIA GPU", status: "warn", detail: "nvidia-smi yok (CPU modu çalışır)", fix: "Yerel görsel üretimi için NVIDIA sürücüsü kurun (isteğe bağlı)." });

  const fonts = await run("sh", ["-c", "fc-list 2>/dev/null | grep -ciE 'noto|dejavu' || true"]);
  add({ name: "Türkçe karakterli yazı tipleri", status: Number(fonts.stdout.trim()) > 0 ? "ok" : "warn", detail: `${fonts.stdout.trim() || 0} eşleşme`, fix: "sudo apt install fonts-noto-core fonts-dejavu-core" });

  // Yapay zekâ servisleri (hepsi isteğe bağlı)
  try {
    const j = await fetchJson<{ models?: { name: string }[] }>(`${config.ollama.host}/api/tags`, {}, 2500);
    const names = (j.models ?? []).map((m) => m.name);
    const has = names.some((n) => n.startsWith(config.ollama.model.split(":")[0]));
    add({ name: "Ollama", status: has ? "ok" : "warn", detail: has ? `çalışıyor, model: ${config.ollama.model}` : `çalışıyor ama '${config.ollama.model}' yok (yüklü: ${names.join(", ") || "-"})`, fix: `ollama pull ${config.ollama.model}` });
  } catch {
    add({ name: "Ollama", status: "warn", detail: "çalışmıyor (isteğe bağlı)", fix: "https://ollama.com kurun, sonra: ollama pull qwen2.5:7b. Alternatif: senaryoyu OpenCode ajanı taslak olarak yazar." });
  }
  try {
    await fetchJson(`${config.comfy.url}/system_stats`, {}, 2500);
    add({ name: "ComfyUI", status: "ok", detail: config.comfy.url });
  } catch {
    add({ name: "ComfyUI", status: "warn", detail: "çalışmıyor (isteğe bağlı)", fix: "docs/INSTALL.md → 'ComfyUI (isteğe bağlı)'. Olmadan stok görseller/kendi görselleriniz kullanılır." });
  }

  // TTS
  const piperBin = await commandExists(config.piper.bin);
  const models = await listPiperModels();
  add({ name: "Piper (yerel TTS)", status: piperBin && models.length ? "ok" : "warn", detail: `${piperBin ? "program var" : "program yok"}, ${models.length} model (${models.map((m) => m.name).join(", ") || "-"})`, fix: "pip install piper-tts  →  npm run vf -- voices list --lang tr  →  voices install ..." });
  add({ name: "edge-tts (ücretsiz bulut TTS)", status: (await commandExists(config.edgeBin)) ? "ok" : "warn", detail: (await commandExists(config.edgeBin)) ? "var" : "yok", fix: "pipx install edge-tts" });
  add({ name: "espeak-ng (yedek TTS)", status: (await commandExists(config.espeakBin)) ? "ok" : "warn", detail: (await commandExists(config.espeakBin)) ? "var" : "yok", fix: "sudo apt install espeak-ng" });
  const anyTts = piperBin && models.length || (await commandExists(config.edgeBin)) || (await commandExists(config.espeakBin));
  add({ name: "Seslendirme sağlayıcısı (en az biri)", status: anyTts ? "ok" : "fail", detail: anyTts ? "var" : "HİÇBİRİ YOK — video seslendirmesiz üretilemez", required: false, fix: "Yukarıdaki üç seçenekten birini kurun veya kendi ses dosyalarınızı yükleyin." });

  // Anahtarlar: yalnızca var/yok (değer asla yazdırılmaz)
  const keys: [string, string][] = [["PEXELS_API_KEY", config.pexelsKey], ["PIXABAY_API_KEY", config.pixabayKey], ["LLM_API_KEY", config.openaiCompat.apiKey]];
  add({ name: "İsteğe bağlı API anahtarları", status: "ok", detail: keys.map(([k, v]) => `${k}: ${v ? "tanımlı" : "yok"}`).join(", ") });

  const items = await listMedia().catch(() => []);
  add({ name: "Medya kütüphanesi", status: "ok", detail: `${items.length} kayıt (müzik yoksa CC0 ambiyans otomatik üretilir)` });
  try {
    await fs.access(path.join(config.rootDir, "node_modules", "remotion"));
    add({ name: "Remotion paketleri", status: "ok", detail: "node_modules mevcut", required: true });
  } catch {
    add({ name: "Remotion paketleri", status: "fail", detail: "kurulu değil", required: true, fix: "npm install" });
  }
  return out;
}

export function formatDoctor(items: DoctorItem[]): string {
  const icon = { ok: "✔", warn: "⚠", fail: "✖" } as const;
  const lines: string[] = [];
  for (const i of items) {
    lines.push(`${icon[i.status]} ${i.name.padEnd(38)} ${i.detail}`);
    if (i.status !== "ok" && i.fix) lines.push(`    → ${i.fix}`);
  }
  const hardFail = items.some((i) => i.status === "fail" && i.required);
  lines.push("", hardFail ? "SONUÇ: Zorunlu gereksinimler eksik — yukarıdaki ✖ satırlarını giderin." : "SONUÇ: Zorunlu gereksinimler tamam. ⚠ satırları isteğe bağlı/öneri niteliğindedir.");
  return lines.join("\n");
}
