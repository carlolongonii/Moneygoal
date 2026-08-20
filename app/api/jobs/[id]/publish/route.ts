import { getJob, updateJobPublishStatus } from "../../../../../lib/db";
import { publishers, NotConfiguredError } from "../../../../../lib/publishers";
import { getConfig } from "../../../../../lib/settings";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/jobs/[id]/publish">
) {
  const { id } = await ctx.params;
  const job = getJob(Number(id));
  if (!job) return Response.json({ error: "Job non trovato" }, { status: 404 });

  const { platform } = (await request.json()) as { platform: "instagram" | "tiktok" };
  const publisher = publishers[platform];
  if (!publisher) {
    return Response.json({ error: "Piattaforma non valida" }, { status: 400 });
  }

  if (!job.clip) {
    return Response.json({ error: "Nessuna clip generata" }, { status: 400 });
  }
  if (!job.caption?.trim()) {
    return Response.json({ error: "Caption mancante" }, { status: 400 });
  }
  if (job.compliance?.overall !== "pass") {
    return Response.json(
      { error: "La clip non ha superato il controllo di conformità: risolvi i punti in sospeso prima di pubblicare." },
      { status: 400 }
    );
  }

  const publicBaseUrl = getConfig("PUBLIC_BASE_URL");
  if (!publicBaseUrl) {
    return Response.json(
      { error: "PUBLIC_BASE_URL non configurato: serve un dominio pubblico raggiungibile da Instagram/TikTok per scaricare la clip." },
      { status: 400 }
    );
  }

  if (!publisher.isConfigured()) {
    updateJobPublishStatus(job.id, platform, "not_configured", null);
    return Response.json(
      { error: `${platform} non configurato: aggiungi le credenziali in /settings.` },
      { status: 400 }
    );
  }

  const clipPublicUrl = `${publicBaseUrl.replace(/\/$/, "")}/api/clips/${job.id}`;
  updateJobPublishStatus(job.id, platform, "pending", null);

  try {
    const result = await publisher.publish(clipPublicUrl, job.caption);
    updateJobPublishStatus(job.id, platform, "published", JSON.stringify(result));
  } catch (err) {
    const message = err instanceof NotConfiguredError ? err.message : String(err);
    updateJobPublishStatus(job.id, platform, "failed", message);
    return Response.json({ error: message }, { status: 500 });
  }

  return Response.json(getJob(job.id));
}
