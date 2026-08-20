"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewJobPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/jobs", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Errore nella creazione del job");
      router.push(`/jobs/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSubmitting(false);
    }
  }

  return (
    <div className="card">
      <h2>Nuovo job</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="requesterName">Nome richiedente</label>
        <input id="requesterName" name="requesterName" type="text" required />

        <label htmlFor="klippifyUrl">Link campagna Klippify (opzionale)</label>
        <input id="klippifyUrl" name="klippifyUrl" type="url" placeholder="https://klippify.com/campaigns/..." />
        <p className="hint">
          Provo a leggere automaticamente le regole dalla pagina. Se la pagina
          richiede login o lo scraping fallisce, ti chiederò di incollarle qui
          sotto nella pagina del job.
        </p>

        <label htmlFor="rulesText">Regole del richiedente (opzionale, incolla se le hai già)</label>
        <textarea id="rulesText" name="rulesText" placeholder="Es: durata 15-60s, formato 9:16, watermark obbligatorio, hashtag #clip..." />

        <label htmlFor="sourceVideo">Video sorgente (upload)</label>
        <input id="sourceVideo" name="sourceVideo" type="file" accept="video/*" />

        <label htmlFor="sourceVideoUrl">...oppure link diretto al video</label>
        <input id="sourceVideoUrl" name="sourceVideoUrl" type="url" placeholder="https://..." />

        {error && <p className="hint" style={{ color: "var(--danger)" }}>{error}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? "Creazione in corso…" : "Crea job"}
        </button>
      </form>
    </div>
  );
}
