/** Anlatım metninden altyazı (cue) üretimi. Zamanlar sahne başlangıcına göredir. */
import type { Cue } from "../core/schema";
import { round2 } from "../core/schema";

/** Metni, her biri en fazla maxChars*2 karakter olan parçalara böler (en çok 2 satır hedefi). */
export function chunkNarration(text: string, maxCharsPerLine: number): string[] {
  const limit = Math.max(16, maxCharsPerLine * 2);
  const sentences = text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?…])\s+/)
    .filter(Boolean);
  const out: string[] = [];
  for (const s of sentences) {
    if (s.length <= limit) {
      out.push(s);
      continue;
    }
    // Virgül/noktalı virgülde, yoksa kelime sınırında böl
    const parts = s.split(/(?<=[,;:])\s+/);
    let cur = "";
    for (const p of parts) {
      for (const w of p.split(" ")) {
        if (!cur) cur = w;
        else if ((cur + " " + w).length <= limit) cur += " " + w;
        else {
          out.push(cur);
          cur = w;
        }
      }
    }
    if (cur) out.push(cur);
  }
  return out;
}

export function buildCues(narration: string, startSec: number, endSec: number, maxCharsPerLine: number): Cue[] {
  const chunks = chunkNarration(narration, maxCharsPerLine);
  if (!chunks.length || endSec <= startSec) return [];
  const totalChars = chunks.reduce((a, c) => a + c.length, 0);
  const span = endSec - startSec;
  let t = startSec;
  return chunks.map((text, i) => {
    const d = (text.length / totalChars) * span;
    const cue: Cue = { start: round2(t), end: round2(i === chunks.length - 1 ? endSec : t + d), text };
    t += d;
    return cue;
  });
}
