import fs from "node:fs/promises";
import path from "node:path";
import type { ImageProvider, ImageRequest, ImageResult } from "./types";

const EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

/** assets/uploads/ içinde s01.*, scene-01.*, sahne-01.* veya 01.* adlı dosyayı bulur. */
export class UserImageProvider implements ImageProvider {
  readonly id = "user";
  async isAvailable() {
    return { ok: true as const };
  }

  async fetch(req: ImageRequest): Promise<ImageResult | null> {
    let files: string[];
    try {
      files = await fs.readdir(req.uploadsDir);
    } catch {
      return null;
    }
    const nn = String(req.sceneIndex).padStart(2, "0");
    const wanted = new Set([req.sceneId, `s${nn}`, `scene-${nn}`, `sahne-${nn}`, nn].map((s) => s.toLowerCase()));
    const hit = files.find((f) => {
      const ext = path.extname(f).toLowerCase();
      return EXTS.has(ext) && wanted.has(path.basename(f, path.extname(f)).toLowerCase());
    });
    if (!hit) return null;
    return {
      file: path.join(req.uploadsDir, hit),
      provider: this.id,
      license: { name: "Kullanıcı tarafından sağlandı", commercialUse: true, attributionRequired: false },
    };
  }
}
