import path from "node:path";
import { config } from "../../core/config";
import { downloadImage, fetchJson } from "../../core/http";
import { type ImageProvider, type ImageRequest, type ImageResult, orientationOf } from "./types";

const q = (r: ImageRequest) => (r.query || r.prompt).slice(0, 100);

export class PexelsProvider implements ImageProvider {
  readonly id = "pexels";
  constructor(private key = config.pexelsKey) {}
  async isAvailable() {
    return this.key ? { ok: true as const } : { ok: false as const, reason: "PEXELS_API_KEY tanımlı değil (ücretsiz anahtar: pexels.com/api)" };
  }
  async fetch(req: ImageRequest): Promise<ImageResult | null> {
    const o = orientationOf(req.width, req.height);
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(q(req))}&orientation=${o}&per_page=5&size=large`;
    const j = await fetchJson<{ photos?: any[] }>(url, { headers: { Authorization: this.key } });
    const p = j.photos?.[0];
    if (!p) return null;
    const file = await downloadImage(p.src.large2x ?? p.src.original, path.join(req.workDir, `${req.sceneId}-pexels`));
    return {
      file,
      provider: this.id,
      license: { name: "Pexels License", url: "https://www.pexels.com/license/", commercialUse: true, attributionRequired: false, sourceUrl: p.url },
      credit: `Fotoğraf: ${p.photographer} / Pexels (${p.url})`,
    };
  }
}

export class PixabayProvider implements ImageProvider {
  readonly id = "pixabay";
  constructor(private key = config.pixabayKey) {}
  async isAvailable() {
    return this.key ? { ok: true as const } : { ok: false as const, reason: "PIXABAY_API_KEY tanımlı değil (ücretsiz anahtar: pixabay.com/api/docs)" };
  }
  async fetch(req: ImageRequest): Promise<ImageResult | null> {
    const o = orientationOf(req.width, req.height);
    const orient = o === "portrait" ? "vertical" : o === "landscape" ? "horizontal" : "all";
    const url = `https://pixabay.com/api/?key=${this.key}&q=${encodeURIComponent(q(req))}&image_type=photo&orientation=${orient}&per_page=5&safesearch=true`;
    const j = await fetchJson<{ hits?: any[] }>(url);
    const h = j.hits?.[0];
    if (!h) return null;
    const file = await downloadImage(h.largeImageURL, path.join(req.workDir, `${req.sceneId}-pixabay`));
    return {
      file,
      provider: this.id,
      license: { name: "Pixabay Content License", url: "https://pixabay.com/service/license-summary/", commercialUse: true, attributionRequired: false, sourceUrl: h.pageURL },
      credit: `Görsel: ${h.user} / Pixabay (${h.pageURL})`,
    };
  }
}

/** Openverse: anahtarsız. Yalnızca ticari kullanıma uygun ve lisansı açık (cc0, pdm, by) sonuçlar kabul edilir. */
const OPENVERSE_OK = new Set(["cc0", "pdm", "by"]);
export class OpenverseProvider implements ImageProvider {
  readonly id = "openverse";
  async isAvailable() {
    return { ok: true as const };
  }
  async fetch(req: ImageRequest): Promise<ImageResult | null> {
    const o = orientationOf(req.width, req.height);
    const ar = o === "portrait" ? "tall" : o === "landscape" ? "wide" : "square";
    const url =
      `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q(req))}` +
      `&license=cc0,pdm,by&license_type=commercial&aspect_ratio=${ar}&size=large&mature=false&page_size=8`;
    const j = await fetchJson<{ results?: any[] }>(url, { headers: { "user-agent": "remotion-video-factory/1.0" } });
    const r = (j.results ?? []).find((x) => x.url && x.license && OPENVERSE_OK.has(String(x.license).toLowerCase()));
    if (!r) return null; // lisansı belirsiz/uygunsuz sonuçlar kullanılmaz
    const file = await downloadImage(r.url, path.join(req.workDir, `${req.sceneId}-openverse`));
    const lic = String(r.license).toLowerCase();
    return {
      file,
      provider: this.id,
      license: {
        name: `${lic.toUpperCase()}${r.license_version ? " " + r.license_version : ""}`,
        url: r.license_url,
        commercialUse: true,
        attributionRequired: lic === "by",
        attribution: r.attribution,
        sourceUrl: r.foreign_landing_url,
      },
      credit: r.attribution ?? `${r.title ?? "görsel"} — ${r.creator ?? "?"} (${r.foreign_landing_url})`,
    };
  }
}
