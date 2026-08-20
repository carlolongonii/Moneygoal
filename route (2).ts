import path from "node:path";
import { getJob, updateJobClip } from "../../../../../lib/db";
import { createClip } from "../../../../../lib/video/clip";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/jobs/[id]/clip">
) {
  const { id } = await ctx.params;
  const job = getJob(Number(id));
  if (!job) return Response.json({ error: "Job non trovato" }, { status: 404 });
  if (!job.sourceVideoPath) {
    return Response.json({ error: "Nessun video sorgente per questo job" }, { status: 400 });
  }

  const { startSec, endSec } = (await request.json()) as {
    startSec: number;
    endSec: number;
  };

  const aspectRatio = job.rules?.aspectRatio ?? "9:16";
  const outputPath = path.join(
    process.cwd(),
    "data",
    "clips",
    `job-${job.id}-${Date.now()}.mp4`
  );

  const clip = await createClip({
    sourcePath: job.sourceVideoPath,
    outputPath,
    startSec,
    endSec,
    aspectRatio,
  });

  updateJobClip(job.id, clip);
  return Response.json(getJob(job.id));
}
