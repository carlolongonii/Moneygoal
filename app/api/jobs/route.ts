import { createJob, listJobs, updateJobRules, updateJobSourceVideo } from "../../../lib/db";
import { fetchKlippifyPageText, structureRulesWithLLM } from "../../../lib/rules/extract";
import { probeVideo } from "../../../lib/video/ffprobe";
import fs from "node:fs";
import path from "node:path";

export async function GET() {
  return Response.json(listJobs());
}

export async function POST(request: Request) {
  const form = await request.formData();
  const requesterName = String(form.get("requesterName") ?? "").trim();
  const klippifyUrl = String(form.get("klippifyUrl") ?? "").trim() || null;
  const rulesText = String(form.get("rulesText") ?? "").trim() || null;
  const sourceVideoUrl = String(form.get("sourceVideoUrl") ?? "").trim() || null;
  const file = form.get("sourceVideo");

  if (!requesterName) {
    return Response.json({ error: "requesterName è obbligatorio" }, { status: 400 });
  }

  const job = createJob({ requesterName, klippifyUrl, rulesRaw: rulesText });

  // Rule extraction: try the Klippify page first, fall back to pasted text.
  let rawText = rulesText;
  if (klippifyUrl) {
    const scraped = await fetchKlippifyPageText(klippifyUrl);
    if (scraped) rawText = scraped;
  }

  if (rawText) {
    const structured = await structureRulesWithLLM(rawText);
    updateJobRules(job.id, "extracted", structured, rawText);
  } else if (klippifyUrl) {
    updateJobRules(job.id, "needs_manual", null);
  }

  // Source video: either an uploaded file or a remote URL to download.
  const videoDir = path.join(process.cwd(), "data", "videos", String(job.id));
  fs.mkdirSync(videoDir, { recursive: true });

  if (file instanceof File && file.size > 0) {
    const ext = path.extname(file.name) || ".mp4";
    const dest = path.join(videoDir, `source${ext}`);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(dest, buffer);
    const meta = await probeVideo(dest);
    updateJobSourceVideo(job.id, dest, meta.durationSec);
  } else if (sourceVideoUrl) {
    const dest = path.join(videoDir, "source.mp4");
    const res = await fetch(sourceVideoUrl);
    if (res.ok && res.body) {
      const buffer = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(dest, buffer);
      const meta = await probeVideo(dest);
      updateJobSourceVideo(job.id, dest, meta.durationSec);
    }
  }

  return Response.json({ id: job.id }, { status: 201 });
}
