import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type ProbeResult = {
  durationSec: number;
  width: number;
  height: number;
};

export async function probeVideo(filePath: string): Promise<ProbeResult> {
  const { stdout } = await execFileAsync("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width,height",
    "-show_entries",
    "format=duration",
    "-of",
    "json",
    filePath,
  ]);

  const data = JSON.parse(stdout) as {
    streams?: { width?: number; height?: number }[];
    format?: { duration?: string };
  };

  const stream = data.streams?.[0];
  const duration = Number(data.format?.duration ?? 0);

  if (!stream?.width || !stream?.height || !duration) {
    throw new Error(`ffprobe non è riuscito a leggere le informazioni video da ${filePath}`);
  }

  return { durationSec: duration, width: stream.width, height: stream.height };
}
