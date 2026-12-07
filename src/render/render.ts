/**
 * Remotion ile gerçek MP4 render. Düşük RAM varsayılanları:
 * tek işlem (concurrency=1), JPEG kare formatı, yazılım (CPU) GL, kaynaklar yalnızca gerekli klasörlerden kopyalanır.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { config } from "../core/config";
import { log } from "../core/logger";
import { MAX_VIDEO_SECONDS, validateTimeline } from "../core/schema";
import { ceilingOf } from "../scene-engine/plan";
import { NotApprovedError } from "../project/build";
import { atomicWrite, loadProject, safeJoin } from "../project/store";

export interface RenderOptions {
  outName?: string;
  onProgress?: (pct: number) => void;
  /** Test/özel kullanım: tarayıcı yolu */
  browserExecutable?: string;
}

export interface RenderResult {
  file: string; // mutlak
  relFile: string;
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  seconds: number; // render süresi
}

export class PreflightError extends Error {
  constructor(public problems: string[]) {
    super("Render öncesi kontrol başarısız:\n  - " + problems.join("\n  - "));
    this.name = "PreflightError";
  }
}

/** Eksik dosya ve zaman çizelgesi kontrolü (render başlamadan). */
export async function preflight(dir: string): Promise<string[]> {
  const pf = await loadProject(dir);
  const problems: string[] = [];
  if (pf.settings.mode === "approval" && !pf.settings.approved) throw new NotApprovedError();
  const ceiling = ceilingOf(pf.settings);
  for (const i of validateTimeline(pf.scenes, ceiling)) if (i.level === "error") problems.push(i.message);
  if ((pf.scenes.at(-1)?.endSec ?? 0) > MAX_VIDEO_SECONDS) problems.push(`Süre ${MAX_VIDEO_SECONDS}s sınırını aşıyor`);
  const need = (rel: string | null | undefined, label: string) => rel ? fs.access(safeJoin(dir, rel)).catch(() => { problems.push(`${label} eksik: ${rel}`); }) : Promise.resolve();
  for (const s of pf.scenes) {
    await need(s.imageFile, `${s.id} görseli`);
    await need(s.voiceFile, `${s.id} seslendirmesi`);
    await need(s.sfxFile, `${s.id} efekti`);
    if (pf.settings.voice.enabled && !s.voiceFile) problems.push(`${s.id}: seslendirme dosyası yok (önce: vf build)`);
  }
  if (pf.settings.music.enabled) await need(pf.settings.music.file, "müzik");
  return problems;
}

function nextRenderName(pf: { settings: { title: string; width: number; height: number } }, existing: string[], base: string): string {
  const n = existing.filter((f) => f.startsWith(base) && f.endsWith(".mp4")).length + 1;
  return `${base}_r${String(n).padStart(3, "0")}_${pf.settings.width}x${pf.settings.height}.mp4`;
}

export async function renderProject(dir: string, opts: RenderOptions = {}): Promise<RenderResult> {
  const problems = await preflight(dir);
  if (problems.length) throw new PreflightError(problems);

  const pf = await loadProject(dir);
  const { settings } = pf;
  const t0 = Date.now();

  // Yalnızca gerekli varlıkları geçici public klasörüne kopyala (renders/versions paketlenmesin)
  const stage = path.join(dir, ".stage-public");
  await fs.rm(stage, { recursive: true, force: true });
  for (const sub of ["images", "audio", "music", "sfx"]) {
    const src = path.join(dir, "assets", sub);
    try {
      await fs.cp(src, path.join(stage, "assets", sub), { recursive: true });
    } catch {
      /* klasör yoksa atla */
    }
  }

  const renders = path.join(dir, "renders");
  await fs.mkdir(renders, { recursive: true });
  const base = path.basename(dir).replace(/-\d{8}-\d{6}$/, "");
  const existing = await fs.readdir(renders).catch(() => [] as string[]);
  const outName = opts.outName ?? nextRenderName(pf, existing, base);
  const outFile = path.join(renders, outName);

  const props = { project: pf };
  await atomicWrite(path.join(dir, "render-props.json"), JSON.stringify(props, null, 2));

  const browserExecutable = opts.browserExecutable ?? config.chromePath ?? null;
  const chromiumOptions = { gl: config.gl as any };
  let serveUrl: string;
  try {
    log.step("Remotion paketleniyor (bundle)...");
    serveUrl = await bundle({
      entryPoint: path.join(config.rootDir, "src", "remotion", "index.ts"),
      publicDir: stage,
      onProgress: (p) => p % 25 === 0 && log.debug(`bundle %${p}`),
    });
    const composition = await selectComposition({ serveUrl, id: "VideoFactory", inputProps: props, browserExecutable, chromiumOptions });
    log.step(`Render: ${composition.width}x${composition.height} @${composition.fps}fps, ${(composition.durationInFrames / composition.fps).toFixed(1)}s, eşzamanlılık=${settings.render.concurrency}`);
    let last = -1;
    await renderMedia({
      composition, serveUrl, inputProps: props, outputLocation: outFile,
      codec: "h264", audioCodec: "aac", pixelFormat: "yuv420p", imageFormat: "jpeg", jpegQuality: 90,
      crf: settings.render.crf, x264Preset: settings.render.x264Preset as any,
      concurrency: settings.render.concurrency, enforceAudioTrack: true,
      browserExecutable, chromiumOptions, overwrite: true,
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 100);
        if (pct !== last && pct % 10 === 0) {
          last = pct;
          opts.onProgress?.(pct);
          log.info(`  render %${pct}`);
        }
      },
    });
    const st = await fs.stat(outFile);
    if (st.size < 10_000) throw new Error(`Çıktı dosyası şüpheli derecede küçük (${st.size} bayt)`);
    const result: RenderResult = {
      file: outFile, relFile: path.join("renders", outName), durationSec: composition.durationInFrames / composition.fps,
      width: composition.width, height: composition.height, fps: composition.fps, seconds: (Date.now() - t0) / 1000,
    };
    await atomicWrite(path.join(renders, "latest.json"), JSON.stringify({ ...result, file: result.relFile, at: new Date().toISOString(), qc: "çalıştırılmadı" }, null, 2));
    return result;
  } catch (e) {
    // Başarısız render'ı başarılı gösterme: yarım çıktıyı sil ve latest.json'a başarısızlık yaz
    await fs.rm(outFile, { force: true });
    await atomicWrite(path.join(renders, "latest.json"), JSON.stringify({ status: "failed", at: new Date().toISOString(), error: String((e as Error).message).slice(0, 500) }, null, 2));
    throw e;
  } finally {
    await fs.rm(stage, { recursive: true, force: true });
  }
}
