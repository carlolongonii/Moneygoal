import { getJob, updateJobCompliance } from "../../../../../lib/db";
import { runComplianceCheck } from "../../../../../lib/compliance/check";

export async function POST(
  _request: Request,
  ctx: RouteContext<"/api/jobs/[id]/compliance">
) {
  const { id } = await ctx.params;
  const job = getJob(Number(id));
  if (!job) return Response.json({ error: "Job non trovato" }, { status: 404 });
  if (!job.rules) {
    return Response.json({ error: "Regole non ancora estratte" }, { status: 400 });
  }
  if (!job.clip) {
    return Response.json({ error: "Nessuna clip generata" }, { status: 400 });
  }

  const report = runComplianceCheck(job.rules, job.clip);
  updateJobCompliance(job.id, report);
  return Response.json(getJob(job.id));
}

/** Toggle a manual-review checklist item after a human has verified it. */
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/jobs/[id]/compliance">
) {
  const { id } = await ctx.params;
  const job = getJob(Number(id));
  if (!job?.compliance) {
    return Response.json({ error: "Nessun report di conformità" }, { status: 400 });
  }

  const { index, checked } = (await request.json()) as {
    index: number;
    checked: boolean;
  };

  const manualReview = job.compliance.manualReview.map((item, i) =>
    i === index ? { ...item, checked } : item
  );
  const hasAutomatedFail = job.compliance.automated.some((c) => c.status === "fail");
  const allChecked = manualReview.every((m) => m.checked);
  const overall = hasAutomatedFail ? "fail" : allChecked ? "pass" : "needs_review";

  updateJobCompliance(job.id, { ...job.compliance, manualReview, overall });
  return Response.json(getJob(job.id));
}
