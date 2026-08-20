import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { probeVideo } from "./ffprobe";
import type { ClipMeta } from "../types";

const execFileAsync = promisify(execFile);

const TARGET_DIMENSIONS: Record<string, [number, number]> = {
  "9:16": [1080, 1920],
  "1:1": [1080, 1080],
  "16:9": [1920, 1080],
};

function buildCropFilter(
  srcW: number,
  srcH: number,
  targetAspect: "9:16" | "1:1" | "16:9"
): string {
  const [outW, outH] = TARGET_DIMENSIONS[targetAspect];
  const targetRatio = outW / outH;
  const srcRatio = srcW / srcH;

  let cropW: number;
  let cropH: number;
  if (srcRatio > targetRatio) {
    cropH = srcH;
    cropW = Math.round(srcH * targetRatio);
  } else {
    cropW = srcW;
    cropH = Math.round(srcW / targetRatio);
  }
  // ffmpeg crop wants even dimensions for most codecs
  cropW -= cropW % 2;
  cropH -= cropH % 2;

  return `crop=${cropW}:${cropH}:(in_w-${cropW})/2:(in_h-${cropH})/2,scale=${outW}:${outH}`;
}

export async function createClip(params: {
  sourcePath: string;
  outputPath: string;
  startSec: number;
  endSec: number;
  aspectRatio: "9:16" | "1:1" | "16:9" | "any" | null;
}): Promise<ClipMeta> {
  const { sourcePath, outputPath, startSec, endSec, aspectRatio } = params;
  if (endSec <= startSec) {
    throw new Error("endSec deve essere maggiore di startSec");
  }

  const args = ["-y", "-ss", String(startSec), "-to", String(endSec), "-i", sourcePath];

  if (aspectRatio && aspectRatio !== "any") {
    const src = await probeVideo(sourcePath);
    const filter = buildCropFilter(src.width, src.height, aspectRatio);
    args.push("-vf", filter);
  }

  args.push(
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "20",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    outputPath
  );

  await execFileAsync("ffmpeg", args);
  const meta = await probeVideo(outputPath);
  return { path: outputPath, durationSec: meta.durationSec, width: meta.width, height: meta.height };
}
