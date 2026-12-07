import fs from "node:fs/promises";
import path from "node:path";

export async function fetchJson<T>(url: string, init: RequestInit = {}, timeoutMs = 15000): Promise<T> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  if (!r.ok) throw new Error(`HTTP ${r.status} (${new URL(url).host})`);
  return (await r.json()) as T;
}

const MAX_BYTES = 40 * 1024 * 1024;

/** URL'yi diske indirir (en çok 40 MB, yalnızca image/* içerik türü). Dosya uzantısını içerik türünden belirler. */
export async function downloadImage(url: string, destNoExt: string, timeoutMs = 45000): Promise<string> {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: "follow" });
  if (!r.ok) throw new Error(`indirme HTTP ${r.status}`);
  const ct = (r.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!ct.startsWith("image/")) throw new Error(`beklenmeyen içerik türü: ${ct}`);
  const ext = ct === "image/png" ? ".png" : ct === "image/webp" ? ".webp" : ".jpg";
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > MAX_BYTES) throw new Error("dosya çok büyük");
  await fs.mkdir(path.dirname(destNoExt), { recursive: true });
  const dest = destNoExt + ext;
  await fs.writeFile(dest, buf);
  return dest;
}
