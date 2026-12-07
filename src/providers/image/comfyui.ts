import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../../core/config";
import { fetchJson } from "../../core/http";
import type { ImageProvider, ImageRequest, ImageResult } from "./types";

const NEGATIVE = "text, watermark, logo, signature, blurry, low quality, deformed, extra fingers, nsfw";

/**
 * ComfyUI (yerel). 6 GB VRAM için varsayılan: SDXL-Turbo, 512x896, 2 adım.
 * Her görselden sonra /free ile model VRAM'den boşaltılır (başka işlemler için yer açar).
 */
export class ComfyUiProvider implements ImageProvider {
  readonly id = "comfyui";
  constructor(private c = config.comfy, private workflowPath = path.join(config.rootDir, "config", "comfyui", "workflow-sdxl-turbo.json")) {}

  async isAvailable() {
    try {
      await fetchJson(`${this.c.url}/system_stats`, {}, 2500);
    } catch {
      return { ok: false as const, reason: `ComfyUI ${this.c.url} adresinde çalışmıyor (isteğe bağlı; başlatmak: python main.py --lowvram)` };
    }
    try {
      const info = await fetchJson<any>(`${this.c.url}/object_info/CheckpointLoaderSimple`, {}, 5000);
      const names: string[] = info?.CheckpointLoaderSimple?.input?.required?.ckpt_name?.[0] ?? [];
      if (names.length && !names.includes(this.c.ckpt)) {
        return { ok: false as const, reason: `ComfyUI: '${this.c.ckpt}' checkpoint'i bulunamadı (mevcut: ${names.slice(0, 5).join(", ")})` };
      }
    } catch {
      /* nesne bilgisi alınamazsa devam et */
    }
    return { ok: true as const };
  }

  private async buildWorkflow(req: ImageRequest): Promise<Record<string, any>> {
    const raw = await fs.readFile(this.workflowPath, "utf8");
    const seed = Math.floor(Math.random() * 2 ** 31);
    // Yönlendirme: kare başına en-boy oranını koru; 6 GB için ~0.46 MP sınırı
    const portrait = req.height > req.width;
    const w = portrait ? Math.min(this.c.width, this.c.height) : Math.max(this.c.width, this.c.height);
    const h = portrait ? Math.max(this.c.width, this.c.height) : Math.min(this.c.width, this.c.height);
    const wf = JSON.parse(raw);
    const sub = (v: any): any => {
      if (typeof v === "string") {
        const m = v.match(/^\{\{(\w+)\}\}$/);
        if (m) {
          switch (m[1]) {
            case "SEED": return seed;
            case "STEPS": return this.c.steps;
            case "WIDTH": return Math.round(req.width === req.height ? 512 : w);
            case "HEIGHT": return Math.round(req.width === req.height ? 512 : h);
            case "CKPT": return this.c.ckpt;
            case "PROMPT": return req.prompt;
            case "NEGATIVE": return NEGATIVE;
          }
        }
        return v;
      }
      if (Array.isArray(v)) return v.map(sub);
      if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sub(x)]));
      return v;
    };
    return sub(wf);
  }

  async fetch(req: ImageRequest): Promise<ImageResult | null> {
    const prompt = await this.buildWorkflow(req);
    const queued = await fetchJson<{ prompt_id: string }>(
      `${this.c.url}/prompt`,
      { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt, client_id: "video-factory" }) },
      15000,
    );
    const id = queued.prompt_id;
    const deadline = Date.now() + 240_000;
    let img: { filename: string; subfolder: string; type: string } | null = null;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1000));
      const hist = await fetchJson<Record<string, any>>(`${this.c.url}/history/${id}`, {}, 10000);
      const entry = hist[id];
      if (entry?.status?.status_str === "error") throw new Error("ComfyUI iş akışı hata verdi (VRAM yetersiz olabilir; --lowvram deneyin)");
      const outs = entry?.outputs ? Object.values<any>(entry.outputs) : [];
      const found = outs.flatMap((o) => o.images ?? [])[0];
      if (found) {
        img = found;
        break;
      }
    }
    if (!img) throw new Error("ComfyUI zaman aşımı (240s)");
    const r = await fetch(`${this.c.url}/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder)}&type=${img.type}`, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`ComfyUI /view HTTP ${r.status}`);
    await fs.mkdir(req.workDir, { recursive: true });
    const file = path.join(req.workDir, `${req.sceneId}-comfyui.png`);
    await fs.writeFile(file, Buffer.from(await r.arrayBuffer()));
    // VRAM'i serbest bırak (hata olsa da sorun değil)
    fetch(`${this.c.url}/free`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ unload_models: true, free_memory: true }) }).catch(() => {});
    return {
      file,
      provider: this.id,
      license: {
        name: `Yerel üretim (${this.c.ckpt})`,
        commercialUse: true,
        attributionRequired: false,
        attribution: `Model lisansını kontrol edin: ${this.c.ckpt} (SDXL-Turbo için Stability AI lisansı ticari kullanımda üyelik gerektirebilir)`,
      },
      credit: `Yerel yapay zekâ görseli (${this.c.ckpt})`,
    };
  }
}
