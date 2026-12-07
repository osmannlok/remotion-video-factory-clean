import { spawn } from "node:child_process";
import { redact } from "./logger";

export interface ExecResult {
  code: number;
  stdout: string;
  stderr: string;
}

/** Kabuk kullanmadan (shell: false) komut çalıştırır; argümanlar dizi olarak geçilir. */
export function run(
  cmd: string,
  args: string[],
  opts: { input?: string; timeoutMs?: number; cwd?: string } = {},
): Promise<ExecResult> {
  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let settled = false;
    const child = spawn(cmd, args, { cwd: opts.cwd, stdio: ["pipe", "pipe", "pipe"] });
    const timer = opts.timeoutMs
      ? setTimeout(() => {
          child.kill("SIGKILL");
          done(124, `zaman aşımı (${opts.timeoutMs}ms)`);
        }, opts.timeoutMs)
      : null;
    function done(code: number, extra = "") {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve({ code, stdout, stderr: redact(stderr + extra) });
    }
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", (e) => done(127, String(e.message)));
    child.on("close", (c) => done(c ?? 1));
    if (opts.input !== undefined) child.stdin.write(opts.input);
    child.stdin.end();
  });
}

export async function commandExists(cmd: string): Promise<boolean> {
  const r = await run("sh", ["-c", `command -v "$1"`, "sh", cmd]);
  return r.code === 0 && r.stdout.trim().length > 0;
}

export async function ffprobeJson(file: string): Promise<any> {
  const r = await run("ffprobe", [
    "-v", "error", "-print_format", "json", "-show_format", "-show_streams", file,
  ]);
  if (r.code !== 0) throw new Error(`ffprobe başarısız: ${r.stderr.trim().slice(0, 300)}`);
  return JSON.parse(r.stdout);
}

export async function mediaDuration(file: string): Promise<number> {
  const j = await ffprobeJson(file);
  const d = parseFloat(j.format?.duration ?? "0");
  if (!isFinite(d) || d <= 0) throw new Error(`Süre okunamadı: ${file}`);
  return d;
}
