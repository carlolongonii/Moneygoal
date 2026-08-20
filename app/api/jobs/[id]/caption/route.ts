import { getJob, updateJobCaption } from "../../../../../lib/db";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/jobs/[id]/caption">
) {
  const { id } = await ctx.params;
  const job = getJob(Number(id));
  if (!job) return Response.json({ error: "Job non trovato" }, { status: 404 });

  const { caption } = (await request.json()) as { caption: string };
  updateJobCaption(job.id, caption);
  return Response.json(getJob(job.id));
}
