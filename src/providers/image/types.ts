export interface LicenseInfo {
  name: string;
  url?: string;
  commercialUse: boolean;
  attributionRequired: boolean;
  attribution?: string;
  sourceUrl?: string;
}

export interface ImageRequest {
  sceneId: string;
  sceneIndex: number; // 1 tabanlı
  prompt: string;
  query: string;
  width: number;
  height: number;
  /** Ham dosyaların yazılacağı geçici klasör (mutlak) */
  workDir: string;
  /** Kullanıcının yüklediği görseller klasörü (mutlak) */
  uploadsDir: string;
}

export interface ImageResult {
  /** Mutlak yol (ham, henüz küçültülmemiş) */
  file: string;
  provider: string;
  license: LicenseInfo;
  credit?: string;
}

export type Availability = { ok: true } | { ok: false; reason: string };

export interface ImageProvider {
  readonly id: string;
  isAvailable(): Promise<Availability>;
  /** Sonuç bulunamazsa null; hata durumunda exception. */
  fetch(req: ImageRequest): Promise<ImageResult | null>;
}

export interface Attempt {
  provider: string;
  status: "used" | "skipped" | "no-result" | "error";
  detail?: string;
}

export type Orientation = "portrait" | "landscape" | "square";
export function orientationOf(w: number, h: number): Orientation {
  if (Math.abs(w - h) / Math.max(w, h) < 0.1) return "square";
  return h > w ? "portrait" : "landscape";
}
