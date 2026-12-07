import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { run } from "../src/core/exec";
import { overlap, parseBlackdetect, parseLoudness, parseSilencedetect, runQc } from "../src/qc/checks";
import { defaultSettings, planFromDraft } from "../src/scene-engine/plan";
import { SceneSchema } from "../src/core/schema";

describe("QC ayrıştırıcıları", () => {
  it("blackdetect/silencedetect/ebur128 çıktısını okur", () => {
    expect(parseBlackdetect("[blackdetect @ 0x1] black_start:1.5 black_end:3 black_duration:1.5")).toEqual([{ start: 1.5, end: 3 }]);
    expect(parseSilencedetect("silence_start: 2\nsilence_end: 4 | silence_duration: 2", 10)).toEqual([{ start: 2, end: 4 }]);
    expect(parseLoudness("Summary:\n  Integrated loudness:\n    I:         -16.2 LUFS\n  True peak:\n    Peak:       -1.3 dBFS")).toEqual({ integrated: -16.2, peak: -1.3 });
    expect(overlap({ start: 0, end: 5 }, { start: 3, end: 9 })).toBe(2);
  });
});

let dir: string;
beforeAll(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), "vf-qc-")); });

async function sample(name: string, vf: string, withAudio = true) {
  const f = path.join(dir, name);
  const args = ["-y", "-v", "error", "-f", "lavfi", "-i", `${vf}${vf.includes("=") ? ":" : "="}s=270x480:r=30:d=4`];
  if (withAudio) args.push("-f", "lavfi", "-i", "sine=frequency=300:duration=4");
  args.push("-c:v", "libx264", "-pix_fmt", "yuv420p", ...(withAudio ? ["-c:a", "aac"] : []), "-movflags", "+faststart", f);
  const r = await run("ffmpeg", args);
  expect(r.code).toBe(0);
  return f;
}

function project() {
  const settings = { ...defaultSettings({ title: "QC", targetDurationSec: 10, width: 270, height: 480 } as any), voice: { enabled: false, provider: "auto", gender: "female", style: "documentary", voiceName: null }, music: { enabled: false, file: null, mood: "calm", volume: 0.1 }, subtitles: { enabled: false, fontScale: 1, position: "bottom", highlight: false } } as any;
  const scene = SceneSchema.parse({ id: "s01", title: "t", durationSec: 4, startSec: 0, endSec: 4, narration: "x", visualPrompt: "v", imageFile: null });
  return { schemaVersion: 1 as const, settings, scenes: [scene] };
}

describe("QC (gerçek ffmpeg çıktısıyla)", () => {
  it("sağlıklı videoyu uyarılar dışında geçirir", async () => {
    const f = await sample("ok.mp4", "testsrc2");
    const r = await runQc(dir, project(), f);
    expect(r.checks.find((c) => c.id === "resolution")?.status).toBe("pass");
    expect(r.checks.find((c) => c.id === "fps")?.status).toBe("pass");
    expect(r.checks.find((c) => c.id === "black")?.status).toBe("pass");
    expect(r.status).not.toBe("fail");
  });
  it("siyah ekranı yakalar ve FAIL döndürür", async () => {
    const f = await sample("black.mp4", "color=c=black");
    const r = await runQc(dir, project(), f);
    expect(r.checks.find((c) => c.id === "black")?.status).toBe("fail");
    expect(r.status).toBe("fail");
  });
  it("yanlış çözünürlüğü yakalar", async () => {
    const f = await sample("res.mp4", "testsrc2");
    const p = project();
    p.settings.width = 1080; p.settings.height = 1920;
    expect((await runQc(dir, p, f)).checks.find((c) => c.id === "resolution")?.status).toBe("fail");
  });
  it("bozuk/eksik dosyada başarısız olur, başarılı göstermez", async () => {
    const bad = path.join(dir, "bad.mp4");
    await fs.writeFile(bad, "bu bir video değil");
    expect((await runQc(dir, project(), bad)).status).toBe("fail");
    expect((await runQc(dir, project(), path.join(dir, "yok.mp4"))).status).toBe("fail");
  });
  it("ses beklenirken ses akışı yoksa FAIL", async () => {
    const f = await sample("silent.mp4", "testsrc2", false);
    const p = project();
    p.settings.voice.enabled = true;
    expect((await runQc(dir, p, f)).checks.find((c) => c.id === "audio")?.status).toBe("fail");
  });
  it("60 sn sınırı aşımını yakalar", async () => {
    const f = path.join(dir, "long.mp4");
    await run("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "testsrc2=s=270x480:r=30:d=61", "-c:v", "libx264", "-pix_fmt", "yuv420p", f]);
    const p = project();
    p.settings.targetDurationSec = 60;
    expect((await runQc(dir, p, f)).checks.find((c) => c.id === "duration-max")?.status).toBe("fail");
  });
});

describe("plan → QC bağlantısı", () => {
  it("planFromDraft içe aktarımı çalışır", () => {
    expect(typeof planFromDraft).toBe("function");
  });
});
