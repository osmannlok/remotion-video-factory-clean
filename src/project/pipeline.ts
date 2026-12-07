import fs from "node:fs/promises";
import path from "node:path";
import { type Draft, DraftSchema, type Settings, type ProjectFile } from "../core/schema";
import { log } from "../core/logger";
import { analyzeText, detectLanguage } from "../scene-engine/analyze";
import { ScriptTooLongError, defaultSettings, draftFromSourceText, planFromDraft } from "../scene-engine/plan";
import { generateDraft, pickLlm } from "../providers/llm";
import { buildProject, type BuildReport } from "./build";
import { createProject } from "./store";
import { renderProject, type RenderResult } from "../render/render";
import { qcProject } from "../qc/fix";
import type { QcReport } from "../qc/checks";

export interface CreateInput {
  title?: string;
  topic?: string;
  textFile?: string;
  draftFile?: string;
  settings: Partial<Settings>;
  /** true ise LLM kullanılmaz (çıkarımsal mod) */
  noLlm?: boolean;
}

export interface CreateResult { dir: string; warnings: string[]; pf: ProjectFile; source: string }

/** Sahne motorunun ilk üç adımı: analiz → senaryo → sahne planı. Proje klasörünü oluşturur. */
export async function createFromInput(input: CreateInput): Promise<CreateResult> {
  const warnings: string[] = [];
  let draft: Draft;
  let source: string;
  let sourceText: string | undefined;
  const firstWords = input.textFile ? (await fs.readFile(input.textFile, "utf8")).split(/\s+/).slice(0, 5).join(" ").replace(/[.,;:!?]+$/, "") : undefined;
  const title = input.title ?? input.topic?.slice(0, 60) ?? firstWords ?? "Video";
  let settings = defaultSettings({ ...input.settings, title } as Settings);

  if (input.draftFile) {
    draft = DraftSchema.parse(JSON.parse(await fs.readFile(input.draftFile, "utf8")));
    source = "taslak dosyası";
    if (draft.language && !input.settings.language) settings = { ...settings, language: draft.language };
    if (!input.title) settings = { ...settings, title: draft.title };
  } else if (input.textFile) {
    sourceText = await fs.readFile(input.textFile, "utf8");
    if (!input.settings.language) settings = { ...settings, language: detectLanguage(sourceText) };
    const a = analyzeText(sourceText, settings.language);
    log.info(`Metin analizi: ${a.wordCount} kelime, ${a.sentenceCount} cümle, dil=${a.language}, anahtar kelimeler: ${a.keywords.slice(0, 5).join(", ")}`);
    let usedLlm = false;
    if (!input.noLlm) {
      try {
        const p = await pickLlm();
        draft = await generateDraft(input.topic ?? title, settings, { sourceText, provider: p });
        usedLlm = true;
        source = `LLM (${p.id})`;
      } catch (e) {
        warnings.push(`LLM kullanılamadı, çıkarımsal mod kullanıldı: ${(e as Error).message.split("\n")[0]}`);
      }
    }
    if (!usedLlm) {
      const r = draftFromSourceText(sourceText, settings);
      draft = r.draft;
      warnings.push(...r.warnings);
      source = "çıkarımsal (LLM'siz)";
    }
  } else if (input.topic) {
    if (!input.settings.language) settings = { ...settings, language: detectLanguage(input.topic) };
    draft = await generateDraft(input.topic, settings); // LLM yoksa LlmUnavailableError (alternatiflerle)
    source = "LLM";
  } else {
    throw new Error("Konu (topic), --text-file veya --draft verilmeli.");
  }
  source = source! ?? "?";
  draft = draft!;

  let plan;
  try {
    plan = planFromDraft(draft, settings);
  } catch (e) {
    if (e instanceof ScriptTooLongError && sourceText && input.draftFile === undefined) {
      const r = draftFromSourceText(sourceText, settings);
      warnings.push("Senaryo süreye sığmadığı için çıkarımsal kısaltma uygulandı.", ...r.warnings);
      plan = planFromDraft(r.draft, settings);
    } else throw e;
  }
  warnings.push(...plan.warnings);
  const pf: ProjectFile = { schemaVersion: 1, settings, scenes: plan.scenes };
  const dir = await createProject(settings.title, pf, sourceText);
  return { dir, warnings, pf, source };
}

export interface RunAllResult { build: BuildReport; render: RenderResult; qc: QcReport }

/** build → render → QC(+güvenli düzeltme). Herhangi bir adım başarısızsa fırlatır; sessizce geçmez. */
export async function runAll(dir: string, opts: { fix?: boolean; browserExecutable?: string } = {}): Promise<RunAllResult> {
  const build = await buildProject(dir);
  const render = await renderProject(dir, { browserExecutable: opts.browserExecutable });
  const qc = await qcProject(dir, render.file, opts.fix ?? true);
  return { build, render, qc };
}

export { path };
