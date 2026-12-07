/**
 * Güvenli otomatik düzeltmeler. Orijinal dosya renders/backup/ altına yedeklenir,
 * düzeltilmiş dosya doğrulanmadan yerine konmaz.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { run, ffprobeJson } from "../core/exec";
import { log } from "../core/logger";
import { atomicWrite, loadProject } from "../project/store";
import { type QcReport, reportMarkdown, runQc } from "./checks";

async function replaceWithBackup(dir: string, file: string, fixed: string): Promise<void> {
  const j = await ffprobeJson(fixed); // düzeltilen dosya açılabiliyor mu?
  if (!j.streams?.length) throw new Error("düzeltilen dosya geçersiz");
  const backupDir = path.join(dir, "renders", "backup");
  await fs.mkdir(backupDir, { recursive: true });
  await fs.copyFile(file, path.join(backupDir, `${path.basename(file, ".mp4")}.${Date.now()}.mp4`));
  await fs.rename(fixed, file);
}

export async function applyFixes(dir: string, report: QcReport): Promise<string[]> {
  const applied: string[] = [];
  const kinds = new Set(report.checks.filter((c) => c.status !== "pass" && c.fixable).map((c) => c.fixable!));
  const file = report.file;
  if (kinds.has("loudness")) {
    const tmp = file.replace(/\.mp4$/, ".fix.mp4");
    const r = await run("ffmpeg", ["-y", "-v", "error", "-i", file, "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", tmp], { timeoutMs: 300_000 });
    if (r.code === 0) {
      await replaceWithBackup(dir, file, tmp);
      applied.push("Ses seviyesi −16 LUFS'a normalize edildi (video akışı yeniden kodlanmadı).");
    } else {
      await fs.rm(tmp, { force: true });
      log.warn(`loudnorm düzeltmesi başarısız: ${r.stderr.slice(0, 200)}`);
    }
  } else if (kinds.has("faststart")) {
    const tmp = file.replace(/\.mp4$/, ".fix.mp4");
    const r = await run("ffmpeg", ["-y", "-v", "error", "-i", file, "-c", "copy", "-movflags", "+faststart", tmp]);
    if (r.code === 0) {
      await replaceWithBackup(dir, file, tmp);
      applied.push("moov atom başa taşındı (faststart).");
    } else await fs.rm(tmp, { force: true });
  }
  return applied;
}

/** QC çalıştırır; --fix ise düzeltmeleri uygular ve yeniden doğrular. Raporları reports/ altına yazar. */
export async function qcProject(dir: string, file: string, fix: boolean): Promise<QcReport> {
  const pf = await loadProject(dir);
  let report = await runQc(dir, pf, file);
  if (fix && report.checks.some((c) => c.status !== "pass" && c.fixable)) {
    const applied = await applyFixes(dir, report);
    if (applied.length) {
      const again = await runQc(dir, pf, file);
      again.fixesApplied = applied;
      report = again;
    }
  }
  await fs.mkdir(path.join(dir, "reports"), { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  await atomicWrite(path.join(dir, "reports", `qc-${stamp}.json`), JSON.stringify(report, null, 2));
  await atomicWrite(path.join(dir, "reports", "qc-latest.md"), reportMarkdown(report));
  // latest.json'a QC sonucunu işle
  try {
    const lp = path.join(dir, "renders", "latest.json");
    const latest = JSON.parse(await fs.readFile(lp, "utf8"));
    latest.qc = report.status;
    await atomicWrite(lp, JSON.stringify(latest, null, 2));
  } catch {
    /* latest.json yoksa sorun değil */
  }
  return report;
}
