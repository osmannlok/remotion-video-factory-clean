/**
 * Altyazı yerleşimi — hem Remotion bileşeni hem de kalite kontrol aynı
 * fonksiyonu kullanır; böylece "ekran dışına taşıyor mu?" testi gerçek yerleşimle tutarlı olur.
 */
export interface SubtitleLayout {
  fontSize: number;
  maxWidthPx: number;
  maxCharsPerLine: number;
  maxLines: number;
  bottomPx: number | null;
  topPx: number | null;
  lineHeight: number;
}

const AVG_CHAR_WIDTH_EM = 0.58; // kalın sans-serif için ortalama (geniş harfler için güvenli)

export function computeSubtitleLayout(
  width: number,
  height: number,
  fontScale: number,
  position: "bottom" | "center" | "top",
): SubtitleLayout {
  const base = Math.min(width, height);
  const fontSize = Math.round(base * 0.048 * fontScale);
  const maxWidthPx = Math.round(width * 0.84);
  const maxCharsPerLine = Math.max(8, Math.floor(maxWidthPx / (fontSize * AVG_CHAR_WIDTH_EM)));
  const safeBottom = Math.round(height * (width < height ? 0.14 : 0.08)); // dikey videoda platform arayüzü payı
  return {
    fontSize,
    maxWidthPx,
    maxCharsPerLine,
    maxLines: 3,
    lineHeight: 1.25,
    bottomPx: position === "bottom" ? safeBottom : null,
    topPx: position === "top" ? Math.round(height * 0.12) : null,
  };
}

/** Metni satırlara böler (kelime sınırında). */
export function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= maxChars) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Yerleşimin kare içinde kalıp kalmadığını denetler; sorun açıklamalarını döndürür. */
export function checkCueFits(text: string, layout: SubtitleLayout, width: number, height: number): string[] {
  const problems: string[] = [];
  const lines = wrapText(text, layout.maxCharsPerLine);
  if (lines.length > layout.maxLines) problems.push(`${lines.length} satır (en fazla ${layout.maxLines})`);
  const longest = Math.max(0, ...lines.map((l) => l.length));
  const estWidth = longest * layout.fontSize * AVG_CHAR_WIDTH_EM;
  if (estWidth > width * 0.95) problems.push(`satır genişliği ~${Math.round(estWidth)}px > kare ${width}px`);
  const blockH = lines.length * layout.fontSize * layout.lineHeight;
  if (blockH > height * 0.4) problems.push(`blok yüksekliği ~${Math.round(blockH)}px kare yüksekliğinin %40'ını aşıyor`);
  return problems;
}
