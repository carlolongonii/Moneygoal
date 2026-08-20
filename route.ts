import fs from "node:fs";
import { Readable } from "node:stream";
import { getJob } from "../../../../lib/db";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/clips/[id]">
) {
  const { id } = await ctx.params;
  const job = getJob(Number(id));
  if (!job?.clip) {
    return new Response("Clip non trovata", { status: 404 });
  }

  const stat = fs.statSync(job.clip.path);
  const stream = Readable.toWeb(
    fs.createReadStream(job.clip.path)
  ) as ReadableStream;

  return new Response(stream, {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(stat.size),
      "Cache-Control": "public, max-age=3600",
    },
  });
}
