"use client";

import { useState } from "react";
import type { Job } from "../../../lib/types";

function fmtSec(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export default function JobDetailClient({ initialJob }: { initialJob: Job }) {
  const [job, setJob] = useState(initialJob);
  const [rulesText, setRulesText] = useState(job.rulesRaw ?? "");
  const [showRulesEditor, setShowRulesEditor] = useState(job.rulesStatus === "needs_manual");
  const [rulesBusy, setRulesBusy] = useState(false);

  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(30);
  const [clipBusy, setClipBusy] = useState(false);

  const [complianceBusy, setComplianceBusy] = useState(false);

  const [caption, setCaption] = useState(job.caption ?? "");
  const [captionBusy, setCaptionBusy] = useState(false);

  const [publishBusy, setPublishBusy] = useState<"instagram" | "tiktok" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refreshJob() {
    const res = await fetch(`/api/jobs/${job.id}`);
    if (res.ok) setJob(await res.json());
  }

  async function submitRules() {
    setRulesBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${job.id}/rules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rulesText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setJob(data);
      setShowRulesEditor(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRulesBusy(false);
    }
  }

  async function generateClip() {
    setClipBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${job.id}/clip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startSec, endSec }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setJob(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setClipBusy(false);
    }
  }

  async function runCompliance() {
    setComplianceBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${job.id}/compliance`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setJob(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setComplianceBusy(false);
    }
  }

  async function toggleManualCheck(index: number, checked: boolean) {
    const res = await fetch(`/api/jobs/${job.id}/compliance`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ index, checked }),
    });
    if (res.ok) setJob(await res.json());
  }

  async function saveCaption() {
    setCaptionBusy(true);
    try {
      const res = await fetch(`/api/jobs/${job.id}/caption`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption }),
      });
      if (res.ok) setJob(await res.json());
    } finally {
      setCaptionBusy(false);
    }
  }

  async function publish(platform: "instagram" | "tiktok") {
    setPublishBusy(platform);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${job.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setJob(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      await refreshJob();
    } finally {
      setPublishBusy(null);
    }
  }

  const canPublish = job.compliance?.overall === "pass" && !!job.caption?.trim() && !!job.clip;

  return (
    <>
      <div className="card">
        <h2>{job.requesterName}</h2>
        {job.klippifyUrl && (
          <p className="hint">
            <a href={job.klippifyUrl} target="_blank" rel="noreferrer">
              {job.klippifyUrl}
            </a>
          </p>
        )}
        <p className="hint">Creato il {new Date(job.createdAt).toLocaleString("it-IT")}</p>
      </div>

      {error && (
        <div className="card" style={{ borderColor: "var(--danger)" }}>
          <p style={{ color: "var(--danger)" }}>{error}</p>
        </div>
      )}

      <div className="card">
        <h2>Regole del richiedente</h2>
        <p className="hint">
          Le regole di Klippify cambiano a seconda del richiedente: ogni job
          ha le proprie, verificate qui separatamente.
        </p>

        {job.rules && !showRulesEditor && (
          <>
            <p style={{ marginTop: 12 }}>{job.rules.rawSummary || "(nessun riassunto)"}</p>
            <div className="section-title" style={{ marginTop: 16 }}>
              Sintesi strutturata
            </div>
            <ul style={{ paddingLeft: 18, fontSize: 14, lineHeight: 1.7 }}>
              <li>Durata: {job.rules.minDurationSec ?? "-"}s – {job.rules.maxDurationSec ?? "-"}s</li>
              <li>Aspect ratio: {job.rules.aspectRatio ?? "qualsiasi"}</li>
              <li>Watermark richiesto: {job.rules.requiresWatermark ? "sì" : "no"}</li>
              <li>Hashtag richiesti: {job.rules.requiredHashtags.join(", ") || "nessuno"}</li>
              <li>Contenuti vietati: {job.rules.forbiddenContent.join(", ") || "nessuno"}</li>
            </ul>
            {job.rules.otherRules.length > 0 && (
              <>
                <div className="section-title" style={{ marginTop: 16 }}>
                  Altre regole (verifica manuale)
                </div>
                <ul style={{ paddingLeft: 18, fontSize: 14, lineHeight: 1.7 }}>
                  {job.rules.otherRules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </>
            )}
            <button className="secondary" onClick={() => setShowRulesEditor(true)}>
              Modifica / ri-estrai regole
            </button>
          </>
        )}

        {(showRulesEditor || !job.rules) && (
          <>
            {job.rulesStatus === "needs_manual" && (
              <p className="hint" style={{ color: "var(--warn)" }}>
                Non sono riuscito a leggere automaticamente la pagina Klippify
                (login richiesto o pagina non raggiungibile). Incolla qui il
                testo delle regole per questo richiedente.
              </p>
            )}
            <label htmlFor="rulesText">Testo regole</label>
            <textarea
              id="rulesText"
              value={rulesText}
              onChange={(e) => setRulesText(e.target.value)}
              placeholder="Incolla qui le regole di questo richiedente..."
            />
            <button onClick={submitRules} disabled={rulesBusy || !rulesText.trim()}>
              {rulesBusy ? "Analisi in corso…" : "Estrai e salva regole"}
            </button>
          </>
        )}
      </div>

      <div className="card">
        <h2>Video sorgente</h2>
        {job.sourceVideoPath ? (
          <p className="hint">
            Durata totale: {fmtSec(job.sourceVideoDurationSec ?? 0)}
          </p>
        ) : (
          <p className="empty">Nessun video sorgente caricato per questo job.</p>
        )}
      </div>

      <div className="card">
        <h2>Genera clip</h2>
        <div className="row">
          <div>
            <label htmlFor="startSec">Inizio (secondi)</label>
            <input
              id="startSec"
              type="number"
              min={0}
              value={startSec}
              onChange={(e) => setStartSec(Number(e.target.value))}
            />
          </div>
          <div>
            <label htmlFor="endSec">Fine (secondi)</label>
            <input
              id="endSec"
              type="number"
              min={0}
              value={endSec}
              onChange={(e) => setEndSec(Number(e.target.value))}
            />
          </div>
        </div>
        <button
          onClick={generateClip}
          disabled={clipBusy || !job.sourceVideoPath || endSec <= startSec}
        >
          {clipBusy ? "Taglio in corso…" : "Genera clip"}
        </button>

        {job.clip && (
          <div style={{ marginTop: 16 }}>
            <p className="hint">
              Clip: {fmtSec(job.clip.durationSec)} · {job.clip.width}x{job.clip.height}
            </p>
            <video
              src={`/api/clips/${job.id}`}
              controls
              style={{ maxWidth: 260, marginTop: 8, borderRadius: 8 }}
            />
          </div>
        )}
      </div>

      <div className="card">
        <h2>Controllo conformità</h2>
        <button onClick={runCompliance} disabled={complianceBusy || !job.rules || !job.clip}>
          {complianceBusy ? "Verifica in corso…" : "Esegui controllo"}
        </button>

        {job.compliance && (
          <div style={{ marginTop: 16 }}>
            <span
              className={`badge ${job.compliance.overall === "pass" ? "ok" : job.compliance.overall === "fail" ? "fail" : "warn"}`}
            >
              {job.compliance.overall}
            </span>

            <div className="section-title" style={{ marginTop: 16 }}>
              Controlli automatici
            </div>
            {job.compliance.automated.map((c, i) => (
              <div className="check-item" key={i}>
                <span className={`dot ${c.status}`} />
                <div>
                  <div>{c.rule}</div>
                  <div className="hint" style={{ marginTop: 2 }}>{c.detail}</div>
                </div>
              </div>
            ))}

            {job.compliance.manualReview.length > 0 && (
              <>
                <div className="section-title" style={{ marginTop: 16 }}>
                  Da verificare manualmente
                </div>
                {job.compliance.manualReview.map((m, i) => (
                  <label
                    key={i}
                    style={{ display: "flex", alignItems: "center", gap: 8, margin: "8px 0" }}
                  >
                    <input
                      type="checkbox"
                      checked={m.checked}
                      onChange={(e) => toggleManualCheck(i, e.target.checked)}
                      style={{ width: "auto" }}
                    />
                    <span style={{ fontSize: 14 }}>{m.rule}</span>
                  </label>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h2>Caption</h2>
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Caption da pubblicare, con hashtag richiesti..."
        />
        <button className="secondary" onClick={saveCaption} disabled={captionBusy}>
          {captionBusy ? "Salvataggio…" : "Salva caption"}
        </button>
      </div>

      <div className="card">
        <h2>Pubblicazione</h2>
        {!canPublish && (
          <p className="hint">
            Per pubblicare servono: clip generata, controllo conformità con
            esito &ldquo;pass&rdquo; e una caption salvata.
          </p>
        )}
        <div className="row" style={{ marginTop: 8 }}>
          <div>
            <button
              onClick={() => publish("instagram")}
              disabled={!canPublish || publishBusy !== null}
            >
              {publishBusy === "instagram" ? "Pubblicazione…" : "Pubblica su Instagram"}
            </button>
            <p className="hint">
              Stato: {job.instagramStatus}
              {job.instagramResult ? ` — ${job.instagramResult}` : ""}
            </p>
          </div>
          <div>
            <button
              onClick={() => publish("tiktok")}
              disabled={!canPublish || publishBusy !== null}
            >
              {publishBusy === "tiktok" ? "Pubblicazione…" : "Pubblica su TikTok"}
            </button>
            <p className="hint">
              Stato: {job.tiktokStatus}
              {job.tiktokResult ? ` — ${job.tiktokResult}` : ""}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
