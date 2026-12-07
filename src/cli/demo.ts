import path from "node:path";
import { run } from "../core/exec";
import { config } from "../core/config";
import { log } from "../core/logger";
import { createFromInput, runAll } from "../project/pipeline";
import { reportMarkdown } from "../qc/checks";

/** Örnek taslaktan proje üretir; görseller ffmpeg ile yerelde (telifsiz, kullanıcı görseli olarak) oluşturulur. */
export async function runDemo(voice: boolean) {
  const draft = path.join(config.rootDir, "examples", "sample-project", "draft.json");
  const r = await createFromInput({
    draftFile: draft, noLlm: true,
    settings: { targetDurationSec: 30, template: "cinematic", format: "vertical", language: "tr", voice: { enabled: voice, provider: "auto", gender: "female", style: "documentary", voiceName: null } } as any,
  });
  log.ok(`Demo projesi: ${r.dir}`);
  const up = path.join(r.dir, "assets", "uploads");
  const colors = ["0x1e3a8a:0x06b6d4", "0x7c3aed:0xf43f5e", "0x064e3b:0xfacc15", "0x7f1d1d:0xf97316", "0x0f172a:0x38bdf8", "0x312e81:0xa78bfa"];
  for (let i = 0; i < r.pf.scenes.length; i++) {
    const [c0, c1] = colors[i % colors.length].split(":");
    await run("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", `gradients=s=1080x1920:c0=${c0}:c1=${c1}:x0=0:y0=0:x1=1080:y1=1920:d=1:r=1`, "-frames:v", "1", path.join(up, `s${String(i + 1).padStart(2, "0")}.jpg`)]);
  }
  const res = await runAll(r.dir);
  log.ok(`MP4: ${res.render.file}`);
  console.log(reportMarkdown(res.qc));
  if (res.qc.status === "fail") process.exitCode = 2;
}
