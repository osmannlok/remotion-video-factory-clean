/**
 * Proje arşivi. Her video ayrı klasördür; hiçbir işlem proje klasörü dışına yazmaz.
 *
 * projects/<slug>-<tarih>/
 *   project.json          ← güncel ayarlar + sahneler
 *   script.md             ← okunabilir senaryo
 *   assets/{images,audio,music,sfx,uploads}
 *   subtitles/final.srt
 *   renders/              ← MP4 çıktıları
 *   versions/vNNN.json    ← her kayıtta anlık görüntü; versions/index.json günlük
 *   licenses.json, CREDITS.md
 *   reports/              ← build ve QC raporları
 */
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../core/config";
import { type ProjectFile, ProjectFileSchema, type Scene } from "../core/schema";

export const SUBDIRS = ["assets/images", "assets/audio", "assets/music", "assets/sfx", "assets/uploads", "subtitles", "renders", "versions", "reports"];

export function slugify(s: string): string {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", İ: "i", Ö: "o", Ş: "s", Ü: "u" };
  return (
    s
      .replace(/[çğıöşüÇĞİÖŞÜ]/g, (c) => map[c] ?? c)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "video"
  );
}

function stamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/** Göreli yolu proje klasörü içinde tutar; kaçış girişimlerini reddeder. */
export function safeJoin(projectDir: string, rel: string): string {
  const abs = path.resolve(projectDir, rel);
  const root = path.resolve(projectDir) + path.sep;
  if (!abs.startsWith(root)) throw new Error(`Proje dışına çıkan yol reddedildi: ${rel}`);
  return abs;
}

export async function atomicWrite(file: string, data: string) {
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, data);
  await fs.rename(tmp, file);
}

export async function createProject(title: string, pf: ProjectFile, scriptText?: string): Promise<string> {
  await fs.mkdir(config.projectsDir, { recursive: true });
  const dir = path.join(config.projectsDir, `${slugify(title)}-${stamp()}`);
  await fs.mkdir(dir, { recursive: false });
  for (const d of SUBDIRS) await fs.mkdir(path.join(dir, d), { recursive: true });
  await saveProject(dir, pf, "ilk plan");
  if (scriptText) await fs.writeFile(path.join(dir, "assets", "uploads", "_kaynak-metin.txt"), scriptText);
  await setCurrent(dir);
  return dir;
}

interface VersionEntry { version: number; at: string; reason: string }

async function readIndex(dir: string): Promise<VersionEntry[]> {
  try {
    return JSON.parse(await fs.readFile(path.join(dir, "versions", "index.json"), "utf8"));
  } catch {
    return [];
  }
}

/** project.json'u kaydeder, versions/vNNN.json anlık görüntüsü alır ve script.md'yi günceller. */
export async function saveProject(dir: string, pf: ProjectFile, reason: string): Promise<number> {
  const parsed = ProjectFileSchema.parse(pf);
  const idx = await readIndex(dir);
  const version = (idx.at(-1)?.version ?? 0) + 1;
  const json = JSON.stringify(parsed, null, 2);
  await fs.mkdir(path.join(dir, "versions"), { recursive: true });
  await atomicWrite(path.join(dir, "versions", `v${String(version).padStart(3, "0")}.json`), json);
  idx.push({ version, at: new Date().toISOString(), reason });
  await atomicWrite(path.join(dir, "versions", "index.json"), JSON.stringify(idx, null, 2));
  await atomicWrite(path.join(dir, "project.json"), json);
  await atomicWrite(path.join(dir, "script.md"), scriptMarkdown(parsed));
  return version;
}

export async function loadProject(dir: string): Promise<ProjectFile> {
  const raw = await fs.readFile(path.join(dir, "project.json"), "utf8");
  return ProjectFileSchema.parse(JSON.parse(raw));
}

export async function listVersions(dir: string): Promise<VersionEntry[]> {
  return readIndex(dir);
}

export async function restoreVersion(dir: string, version: number): Promise<void> {
  const file = path.join(dir, "versions", `v${String(version).padStart(3, "0")}.json`);
  const pf = ProjectFileSchema.parse(JSON.parse(await fs.readFile(file, "utf8")));
  await saveProject(dir, pf, `v${version} sürümü geri yüklendi`);
}

export function scriptMarkdown(pf: ProjectFile): string {
  const total = pf.scenes.at(-1)?.endSec ?? 0;
  const lines = [`# ${pf.settings.title}`, "", `Dil: ${pf.settings.language} · Şablon: ${pf.settings.template} · Süre: ${total.toFixed(1)}s · ${pf.settings.width}x${pf.settings.height} @ ${pf.settings.fps}fps`, ""];
  for (const s of pf.scenes) {
    lines.push(`## ${s.id} — ${s.title} (${s.startSec.toFixed(1)}–${s.endSec.toFixed(1)}s)`, "", `**Anlatım:** ${s.narration}`, "", `**Görsel:** ${s.visualPrompt}`, `**Animasyon:** ${s.animation} · **Geçiş:** ${s.transition}`, "");
  }
  return lines.join("\n");
}

export async function setCurrent(dir: string) {
  await fs.mkdir(config.projectsDir, { recursive: true });
  await fs.writeFile(path.join(config.projectsDir, ".current"), path.basename(dir));
}

export async function listProjects(): Promise<string[]> {
  try {
    const ents = await fs.readdir(config.projectsDir, { withFileTypes: true });
    return ents.filter((e) => e.isDirectory()).map((e) => e.name).sort();
  } catch {
    return [];
  }
}

/** Ad, mutlak yol, "last"/boş (= .current) kabul eder. Yalnızca projects/ altındaki klasörler çözülür. */
export async function resolveProject(ref?: string): Promise<string> {
  let name = ref;
  if (!name || name === "last" || name === "current") {
    try {
      name = (await fs.readFile(path.join(config.projectsDir, ".current"), "utf8")).trim();
    } catch {
      const all = await listProjects();
      name = all.at(-1);
    }
    if (!name) throw new Error("Hiç proje yok. Önce: npm run vf -- create ...");
  }
  const abs = path.isAbsolute(name) ? path.resolve(name) : path.resolve(config.projectsDir, name);
  const root = path.resolve(config.projectsDir) + path.sep;
  if (!abs.startsWith(root)) throw new Error(`Proje, ${config.projectsDir} dışında olamaz: ${abs}`);
  await fs.access(path.join(abs, "project.json")).catch(() => {
    throw new Error(`Proje bulunamadı: ${abs}`);
  });
  return abs;
}

export interface LicenseRecord {
  key: string; // dosya yolu
  kind: "image" | "music" | "sfx" | "voice";
  scene?: string;
  provider: string;
  license: string;
  licenseUrl?: string;
  commercialUse: boolean;
  attributionRequired: boolean;
  credit?: string;
  sourceUrl?: string;
  at: string;
}

export async function readLicenses(dir: string): Promise<LicenseRecord[]> {
  try {
    return JSON.parse(await fs.readFile(path.join(dir, "licenses.json"), "utf8"));
  } catch {
    return [];
  }
}

/** Kayıt ekler/günceller (aynı dosya yolu tekrar yazılmaz) ve CREDITS.md'yi yeniler. */
export async function recordLicense(dir: string, rec: Omit<LicenseRecord, "at">): Promise<void> {
  const all = (await readLicenses(dir)).filter((r) => r.key !== rec.key);
  all.push({ ...rec, at: new Date().toISOString() });
  await atomicWrite(path.join(dir, "licenses.json"), JSON.stringify(all, null, 2));
  const lines = ["# Kaynaklar ve Lisanslar", "", "Bu dosya otomatik üretilir. Yayınlamadan önce 'Atıf gerekli' satırlarını açıklamaya ekleyin.", ""];
  for (const r of all) {
    lines.push(`- **${r.kind}** ${r.scene ? `(${r.scene}) ` : ""}\`${r.key}\` — ${r.provider}; lisans: ${r.license}${r.attributionRequired ? " — **ATIF GEREKLİ**" : ""}${r.credit ? `\n  - ${r.credit}` : ""}`);
  }
  await atomicWrite(path.join(dir, "CREDITS.md"), lines.join("\n") + "\n");
}

export function sceneByRef(scenes: Scene[], ref: string | number): Scene {
  const s = typeof ref === "number" ? scenes[ref - 1] : scenes.find((x) => x.id === ref);
  if (!s) throw new Error(`Sahne bulunamadı: ${ref}`);
  return s;
}
