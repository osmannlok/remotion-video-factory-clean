import { describe, expect, it } from "vitest";
import { analyzeText, detectLanguage, splitSentences } from "../src/scene-engine/analyze";
import { ScriptTooLongError, defaultSettings, draftFromSourceText, planFromDraft } from "../src/scene-engine/plan";
import { buildCues } from "../src/scene-engine/subtitles";
import { validateTimeline } from "../src/core/schema";
import { checkCueFits, computeSubtitleLayout } from "../src/core/subtitleLayout";

const settings = (o: object = {}) => defaultSettings({ title: "T", targetDurationSec: 30, ...o } as any);
const draft = (n: number, words = 12) => ({
  title: "T",
  scenes: Array.from({ length: n }, (_, i) => ({ title: `Sahne ${i + 1}`, narration: Array.from({ length: words }, (_, k) => `kelime${k}`).join(" ") + ".", visual: "a landscape" })),
});

describe("metin analizi", () => {
  it("dili tespit eder", () => {
    expect(detectLanguage("Yapay zekâ hayatımızı değiştiriyor")).toBe("tr");
    expect(detectLanguage("The quick brown fox jumps over the lazy dog and the cat")).toBe("en");
  });
  it("cümleleri böler ve kelime sayar", () => {
    expect(splitSentences("Bir. İki! Üç?")).toHaveLength(3);
    expect(analyzeText("a b c d e", "tr").wordCount).toBe(5);
  });
});

describe("sahne planlama", () => {
  it("toplam süre tavanı aşmaz ve zaman çizelgesi tutarlıdır", () => {
    const r = planFromDraft(draft(5, 10), settings());
    const total = r.scenes.at(-1)!.endSec;
    expect(total).toBeLessThanOrEqual(30);
    expect(validateTimeline(r.scenes, 30).filter((i) => i.level === "error")).toEqual([]);
    expect(r.scenes[0].startSec).toBe(0);
  });
  it("çok uzun senaryoda ScriptTooLongError atar", () => {
    expect(() => planFromDraft(draft(6, 30), settings())).toThrow(ScriptTooLongError);
  });
  it("60 sn sınırını asla aşmaz (hedef 120 verilse bile)", () => {
    expect(() => planFromDraft(draft(12, 30), settings({ targetDurationSec: 120 }))).toThrow(ScriptTooLongError);
  });
  it("kısa anlatımda sahneleri uzatır ama hedefi aşmaz", () => {
    const r = planFromDraft(draft(4, 4), settings());
    expect(r.scenes.at(-1)!.endSec).toBeLessThanOrEqual(30);
    expect(r.warnings.some((w) => w.includes("uzatıldı"))).toBe(true);
  });
  it("kaynak metni süreye sığdırır (çıkarımsal mod)", () => {
    const text = Array.from({ length: 40 }, (_, i) => `Bu ${i}. cümle yapay zekâ ve veri hakkında bir şeyler anlatır.`).join(" ");
    const { draft: d, warnings } = draftFromSourceText(text, settings());
    const r = planFromDraft(d, settings());
    expect(r.scenes.at(-1)!.endSec).toBeLessThanOrEqual(30);
    expect(warnings.length).toBeGreaterThan(0);
  });
});

describe("altyazı", () => {
  it("cue'lar sahne penceresini doldurur ve sırayla ilerler", () => {
    const cues = buildCues("Birinci cümle burada. İkinci cümle biraz daha uzun olabilir. Üçüncü.", 0.25, 6, 28);
    expect(cues[0].start).toBe(0.25);
    expect(cues.at(-1)!.end).toBe(6);
    for (let i = 1; i < cues.length; i++) expect(cues[i].start).toBeGreaterThanOrEqual(cues[i - 1].end - 0.01);
  });
  it("yerleşim kontrolü taşmayı yakalar", () => {
    const L = computeSubtitleLayout(1080, 1920, 1, "bottom");
    expect(checkCueFits("kısa metin", L, 1080, 1920)).toEqual([]);
    expect(checkCueFits("x".repeat(400), L, 1080, 1920).length).toBeGreaterThan(0);
  });
});
