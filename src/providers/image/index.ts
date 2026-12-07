import { config } from "../../core/config";
import { log } from "../../core/logger";
import { ComfyUiProvider } from "./comfyui";
import { OpenverseProvider, PexelsProvider, PixabayProvider } from "./stock";
import type { Attempt, ImageProvider, ImageRequest, ImageResult } from "./types";
import { UserImageProvider } from "./user";

export * from "./types";

export function buildImageChain(ids = config.imageProviders): ImageProvider[] {
  const map: Record<string, () => ImageProvider> = {
    user: () => new UserImageProvider(),
    comfyui: () => new ComfyUiProvider(),
    pexels: () => new PexelsProvider(),
    pixabay: () => new PixabayProvider(),
    openverse: () => new OpenverseProvider(),
  };
  return ids.filter((i) => map[i]).map((i) => map[i]());
}

/**
 * Sağlayıcıları sırayla dener; biri başarısız olursa (hata, sonuç yok, kullanılamıyor) sonrakine geçer.
 * ASLA fırlatmaz: sonuç yoksa result=null ve her denemenin kaydı döner (kullanıcıya bildirilir).
 */
export async function fetchWithFallback(
  req: ImageRequest,
  chain: ImageProvider[],
): Promise<{ result: ImageResult | null; attempts: Attempt[] }> {
  const attempts: Attempt[] = [];
  for (const p of chain) {
    try {
      const av = await p.isAvailable();
      if (!av.ok) {
        attempts.push({ provider: p.id, status: "skipped", detail: av.reason });
        continue;
      }
      const res = await p.fetch(req);
      if (res) {
        attempts.push({ provider: p.id, status: "used" });
        return { result: res, attempts };
      }
      attempts.push({ provider: p.id, status: "no-result" });
    } catch (e) {
      const detail = (e as Error).message;
      log.warn(`görsel sağlayıcı ${p.id} hata verdi: ${detail}`);
      attempts.push({ provider: p.id, status: "error", detail });
    }
  }
  return { result: null, attempts };
}
