import { getJob, updateJobRules } from "../../../../../lib/db";
import { structureRulesWithLLM } from "../../../../../lib/rules/extract";

/**
 * Used both for the manual-paste fallback (when scraping the Klippify page
 * failed at job creation) and to re-run extraction after editing the raw
 * rules text for a requester whose rules changed.
 */
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/jobs/[id]/rules">
) {
  const { id } = await ctx.params;
  const job = getJob(Number(id));
  if (!job) return Response.json({ error: "Job non trovato" }, { status: 404 });

  const { rulesText } = (await request.json()) as { rulesText: string };
  if (!rulesText?.trim()) {
    return Response.json({ error: "rulesText è obbligatorio" }, { status: 400 });
  }

  const structured = await structureRulesWithLLM(rulesText);
  updateJobRules(job.id, "manual_provided", structured, rulesText);

  return Response.json(getJob(job.id));
}
