/** Basit günlükleyici. API anahtarı benzeri değerler otomatik maskelenir. */
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 } as const;
type Level = keyof typeof LEVELS;

const SECRET_ENV = /(KEY|TOKEN|SECRET|PASSWORD)/i;

export function redact(text: string): string {
  let out = text;
  for (const [k, v] of Object.entries(process.env)) {
    if (v && v.length >= 6 && SECRET_ENV.test(k)) out = out.split(v).join("***");
  }
  out = out.replace(/(Bearer\s+)[A-Za-z0-9._\-]+/g, "$1***");
  out = out.replace(/([?&](?:key|api_key|apikey|token)=)[^&\s]+/gi, "$1***");
  return out;
}

function enabled(level: Level): boolean {
  const cfg = (process.env.VF_LOG_LEVEL as Level) || "info";
  return LEVELS[level] >= (LEVELS[cfg] ?? 20);
}

function emit(level: Level, msg: string) {
  if (!enabled(level)) return;
  const line = redact(msg);
  if (level === "error" || level === "warn") console.error(line);
  else console.log(line);
}

export const log = {
  debug: (m: string) => emit("debug", `[debug] ${m}`),
  info: (m: string) => emit("info", m),
  step: (m: string) => emit("info", `▶ ${m}`),
  ok: (m: string) => emit("info", `✔ ${m}`),
  warn: (m: string) => emit("warn", `⚠ ${m}`),
  error: (m: string) => emit("error", `✖ ${m}`),
};
