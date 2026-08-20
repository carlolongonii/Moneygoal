import { getJob } from "../../../../lib/db";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/jobs/[id]">
) {
  const { id } = await ctx.params;
  const job = getJob(Number(id));
  if (!job) return Response.json({ error: "Job non trovato" }, { status: 404 });
  return Response.json(job);
}
