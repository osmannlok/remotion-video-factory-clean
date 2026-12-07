/**
 * Müzik/efekt medya kütüphanesi — lisans bilgisi OLMADAN içerik kabul edilmez.
 * Katalog: media-library/catalog.json
 */
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../core/config";
import { mediaDuration, run } from "../core/exec";

export interface LicenseDef {
  id: string;
  name: string;
  url: string;
  commercialUse: boolean;
  attributionRequired: boolean;
}

/** Kabul edilen lisanslar. NC (ticari olmayan) lisanslar bilerek yoktur. */
export const LICENSES: Record<string, LicenseDef> = {
  cc0: { id: "cc0", name: "CC0 1.0 (Kamu Malı)", url: "https://creativecommons.org/publicdomain/zero/1.0/", commercialUse: true, attributionRequired: false },
  pdm: { id: "pdm", name: "Public Domain Mark", url: "https://creativecommons.org/publicdomain/mark/1.0/", commercialUse: true, attributionRequired: false },
  "cc-by-4.0": { id: "cc-by-4.0", name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/", commercialUse: true, attributionRequired: true },
  "cc-by-3.0": { id: "cc-by-3.0", name: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/", commercialUse: true, attributionRequired: true },
  "pixabay-content-license": { id: "pixabay-content-license", name: "Pixabay Content License", url: "https://pixabay.com/service/license-summary/", commercialUse: true, attributionRequired: false },
  "user-owned": { id: "user-owned", name: "Kullanıcıya ait / kullanıcı lisanslı", url: "", commercialUse: true, attributionRequired: false },
  "generated-cc0": { id: "generated-cc0", name: "Bu sistem tarafından üretildi (CC0)", url: "https://creativecommons.org/publicdomain/zero/1.0/", commercialUse: true, attributionRequired: false },
};

export interface MediaItem {
  id: string;
  type: "music" | "sfx";
  file: string; // media-library köküne göreli
  title: string;
  author: string;
  mood: string;
  durationSec: number;
  sha256: string;
  license: LicenseDef;
  sourceUrl: string;
  attributionText: string;
  addedAt: string;
}

interface Catalog { version: 1; items: MediaItem[] }

const catalogPath = () => path.join(config.mediaLibraryDir, "catalog.json");

async function load(): Promise<Catalog> {
  try {
    return JSON.parse(await fs.readFile(catalogPath(), "utf8")) as Catalog;
  } catch {
    return { version: 1, items: [] };
  }
}
async function save(c: Catalog) {
  await fs.mkdir(config.mediaLibraryDir, { recursive: true });
  const tmp = catalogPath() + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(c, null, 2));
  await fs.rename(tmp, catalogPath());
}

async function sha256(file: string) {
  return crypto.createHash("sha256").update(await fs.readFile(file)).digest("hex");
}

export interface AddMediaInput {
  file: string;
  type: "music" | "sfx";
  title: string;
  author: string;
  license: string;
  sourceUrl: string;
  mood?: string;
  attributionText?: string;
}

export async function addMedia(i: AddMediaInput): Promise<MediaItem> {
  const lic = LICENSES[i.license.toLowerCase()];
  if (!lic) throw new Error(`Lisans '${i.license}' kabul listesinde değil. Kabul edilenler: ${Object.keys(LICENSES).join(", ")}`);
  if (!lic.commercialUse) throw new Error("Ticari kullanıma izin vermeyen lisans reddedildi.");
  if (!i.author.trim() || (!i.sourceUrl.trim() && lic.id !== "user-owned" && lic.id !== "generated-cc0")) {
    throw new Error("Yazar ve kaynak URL zorunludur (lisans izlenebilirliği).");
  }
  await fs.access(i.file);
  const dur = await mediaDuration(i.file);
  const hash = await sha256(i.file);
  const cat = await load();
  const dup = cat.items.find((x) => x.sha256 === hash);
  if (dup) return dup;
  const ext = path.extname(i.file).toLowerCase() || ".mp3";
  const id = `${i.type}-${hash.slice(0, 8)}`;
  const rel = path.join(i.type, `${id}${ext}`);
  await fs.mkdir(path.join(config.mediaLibraryDir, i.type), { recursive: true });
  await fs.copyFile(i.file, path.join(config.mediaLibraryDir, rel));
  const item: MediaItem = {
    id, type: i.type, file: rel, title: i.title, author: i.author, mood: i.mood ?? "calm",
    durationSec: Math.round(dur * 100) / 100, sha256: hash, license: lic, sourceUrl: i.sourceUrl,
    attributionText: i.attributionText ?? (lic.attributionRequired ? `"${i.title}" — ${i.author} (${lic.name}) ${i.sourceUrl}` : ""),
    addedAt: new Date().toISOString(),
  };
  cat.items.push(item);
  await save(cat);
  return item;
}

export async function listMedia(type?: "music" | "sfx"): Promise<MediaItem[]> {
  const c = await load();
  return c.items.filter((x) => !type || x.type === type);
}

export async function pickMedia(type: "music" | "sfx", mood: string): Promise<MediaItem | null> {
  const items = await listMedia(type);
  return items.find((x) => x.mood === mood) ?? items[0] ?? null;
}

export interface VerifyIssue { id: string; problem: string }

export async function verifyLibrary(): Promise<VerifyIssue[]> {
  const issues: VerifyIssue[] = [];
  for (const it of await listMedia()) {
    const abs = path.join(config.mediaLibraryDir, it.file);
    try {
      const h = await sha256(abs);
      if (h !== it.sha256) issues.push({ id: it.id, problem: "dosya içeriği katalogdaki özetle uyuşmuyor (değiştirilmiş)" });
    } catch {
      issues.push({ id: it.id, problem: "dosya eksik" });
    }
    if (!it.license?.commercialUse) issues.push({ id: it.id, problem: "ticari kullanım lisansı yok" });
    if (!it.author || (!it.sourceUrl && it.license.id !== "generated-cc0" && it.license.id !== "user-owned")) issues.push({ id: it.id, problem: "yazar/kaynak eksik" });
  }
  return issues;
}

const MOODS: Record<string, { freqs: number[]; trem: number; cutoff: number }> = {
  calm: { freqs: [110, 164.81, 220, 277.18], trem: 0.15, cutoff: 900 },
  epic: { freqs: [55, 82.41, 110, 164.81], trem: 0.4, cutoff: 1400 },
  upbeat: { freqs: [130.81, 196, 261.63, 329.63], trem: 1.6, cutoff: 1800 },
  dark: { freqs: [65.41, 77.78, 98, 130.81], trem: 0.2, cutoff: 700 },
};

/** ffmpeg ile basit, telifsiz (CC0) ambiyans müzik üretir ve kütüphaneye ekler. */
export async function generateAmbient(mood: string, seconds = 62): Promise<MediaItem> {
  const m = MOODS[mood] ?? MOODS.calm;
  const tmpDir = path.join(config.mediaLibraryDir, ".tmp");
  await fs.mkdir(tmpDir, { recursive: true });
  const out = path.join(tmpDir, `ambient-${mood}.wav`);
  const inputs = m.freqs.flatMap((f) => ["-f", "lavfi", "-i", `sine=frequency=${f}:duration=${seconds}:sample_rate=48000`]);
  const n = m.freqs.length;
  const labels = m.freqs.map((_, i) => `[a${i}]`).join("");
  const fc =
    m.freqs.map((_, i) => `[${i}:a]volume=${(0.9 / n).toFixed(3)}[a${i}]`).join(";") +
    `;${labels}amix=inputs=${n}:normalize=0,tremolo=f=${m.trem}:d=0.35,lowpass=f=${m.cutoff},aecho=0.8:0.7:700:0.35,afade=t=in:d=3,afade=t=out:st=${seconds - 4}:d=4,volume=1.4`;
  const r = await run("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex", fc, "-ac", "2", out], { timeoutMs: 120_000 });
  if (r.code !== 0) throw new Error(`ambiyans müzik üretilemedi: ${r.stderr.slice(0, 300)}`);
  const item = await addMedia({
    file: out, type: "music", title: `Ambiyans (${mood})`, author: "Remotion Video Factory (üretilmiş)",
    license: "generated-cc0", sourceUrl: "", mood,
  });
  await fs.rm(out, { force: true });
  return item;
}

export async function generateSfx(kind: "whoosh" | "hit"): Promise<MediaItem> {
  const tmpDir = path.join(config.mediaLibraryDir, ".tmp");
  await fs.mkdir(tmpDir, { recursive: true });
  const out = path.join(tmpDir, `${kind}.wav`);
  const args =
    kind === "whoosh"
      ? ["-f", "lavfi", "-i", "anoisesrc=d=0.8:c=pink:r=48000", "-af", "bandpass=f=1200:w=900,afade=t=in:d=0.3,afade=t=out:st=0.4:d=0.4,volume=2"]
      : ["-f", "lavfi", "-i", "sine=frequency=60:duration=0.6:sample_rate=48000", "-af", "afade=t=out:d=0.55,volume=3"];
  const r = await run("ffmpeg", ["-y", "-v", "error", ...args, out]);
  if (r.code !== 0) throw new Error(`efekt üretilemedi: ${r.stderr.slice(0, 300)}`);
  const item = await addMedia({
    file: out, type: "sfx", title: kind, author: "Remotion Video Factory (üretilmiş)", license: "generated-cc0", sourceUrl: "", mood: kind,
  });
  await fs.rm(out, { force: true });
  return item;
}
