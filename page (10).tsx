import Link from "next/link";
import { listJobs } from "../lib/db";

function statusBadge(status: string) {
  if (status === "published") return <span className="badge ok">pubblicata</span>;
  if (status === "failed") return <span className="badge fail">errore</span>;
  if (status === "pending") return <span className="badge warn">in corso</span>;
  return <span className="badge">non configurato</span>;
}

export default function HomePage() {
  const jobs = listJobs();

  return (
    <>
      <div className="card">
        <h2>Job attivi</h2>
        {jobs.length === 0 ? (
          <p className="empty">
            Nessun job ancora. Crea il primo da &ldquo;Nuovo job&rdquo; per un
            richiedente Klippify.
          </p>
        ) : (
          jobs.map((job) => (
            <Link key={job.id} href={`/jobs/${job.id}`} className="job-row">
              <div>
                <div className="job-title">{job.requesterName}</div>
                <div className="job-meta">
                  Regole: {job.rulesStatus} · Conformità:{" "}
                  {job.compliance?.overall ?? "n/d"} ·{" "}
                  {new Date(job.createdAt).toLocaleString("it-IT")}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {statusBadge(job.instagramStatus)}
                {statusBadge(job.tiktokStatus)}
              </div>
            </Link>
          ))
        )}
      </div>
    </>
  );
}
