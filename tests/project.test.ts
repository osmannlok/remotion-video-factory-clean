import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

let tmp: string;
beforeAll(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), "vf-test-"));
  process.env.VF_PROJECTS_DIR = path.join(tmp, "projects");
  process.env.VF_MEDIA_LIBRARY_DIR = path.join(tmp, "media");
});

async function mkProject(title: string) {
  const { createFromInput } = await import("../src/project/pipeline");
  return createFromInput({
    title, noLlm: true,
    draftFile: path.resolve("examples/sample-project/draft.json"),
    settings: { targetDurationSec: 40, language: "tr" } as any,
  });
}

describe("proje arşivi", () => {
  it("her proje ayrı klasör ve sürüm geçmişi oluşturur", async () => {
    const a = await mkProject("Proje A");
    const b = await mkProject("Proje B");
    expect(a.dir).not.toBe(b.dir);
    for (const d of ["assets/images", "assets/audio", "assets/music", "assets/uploads", "renders", "versions", "reports"]) await fs.access(path.join(a.dir, d));
    const { listVersions } = await import("../src/project/store");
    expect((await listVersions(a.dir)).length).toBe(1);
  });
  it("sahne düzenleme yeni sürüm yazar, eski sürüm geri yüklenebilir", async () => {
    const p = await mkProject("Proje C");
    const { editScene } = await import("../src/project/ops");
    const { listVersions, loadProject, restoreVersion } = await import("../src/project/store");
    await editScene(p.dir, 2, { title: "Yeni Başlık", animation: "pan-left" });
    expect((await loadProject(p.dir)).scenes[1].title).toBe("Yeni Başlık");
    await restoreVersion(p.dir, 1);
    expect((await loadProject(p.dir)).scenes[1].title).not.toBe("Yeni Başlık");
    expect((await listVersions(p.dir)).length).toBe(3);
  });
  it("çok uzun anlatım kaydedilmez (60 sn/hedef sınırı)", async () => {
    const p = await mkProject("Proje D");
    const { editScene } = await import("../src/project/ops");
    const { loadProject } = await import("../src/project/store");
    const before = (await loadProject(p.dir)).scenes[0].narration;
    await expect(editScene(p.dir, 1, { narration: "kelime ".repeat(200) })).rejects.toThrow();
    expect((await loadProject(p.dir)).scenes[0].narration).toBe(before);
  });
  it("geçersiz ayar ve yol kaçışı reddedilir", async () => {
    const p = await mkProject("Proje E");
    const { setSettings } = await import("../src/project/ops");
    const { safeJoin } = await import("../src/project/store");
    await expect(setSettings(p.dir, ["yok.ayar=1"])).rejects.toThrow();
    expect(() => safeJoin(p.dir, "../../etc/passwd")).toThrow();
    const r = await setSettings(p.dir, ["format=landscape", "subtitles.fontScale=1.4"]);
    expect(r.settings.width).toBe(1920);
  });
  it("onay modunda onaysız build çalışmaz", async () => {
    const { createFromInput } = await import("../src/project/pipeline");
    const { buildProject, NotApprovedError } = await import("../src/project/build");
    const p = await createFromInput({ title: "Onay", noLlm: true, draftFile: path.resolve("examples/sample-project/draft.json"), settings: { mode: "approval", targetDurationSec: 40 } as any });
    await expect(buildProject(p.dir)).rejects.toBeInstanceOf(NotApprovedError);
  });
});

describe("medya kütüphanesi", () => {
  it("lisanssız/NC içeriği reddeder, CC0 ambiyans üretir ve doğrular", async () => {
    const { addMedia, generateAmbient, verifyLibrary, listMedia } = await import("../src/media/library");
    await expect(addMedia({ file: "/nonexistent.mp3", type: "music", title: "x", author: "a", license: "cc-by-nc-4.0", sourceUrl: "u" })).rejects.toThrow(/kabul listesinde değil/);
    const it1 = await generateAmbient("calm", 6);
    expect(it1.license.id).toBe("generated-cc0");
    expect(await verifyLibrary()).toEqual([]);
    expect((await listMedia("music")).length).toBe(1);
  });
});
