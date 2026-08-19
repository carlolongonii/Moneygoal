"use client";

import { useEffect, useState } from "react";

type Settings = {
  ANTHROPIC_API_KEY: string | null;
  PUBLIC_BASE_URL: string | null;
  INSTAGRAM_ACCESS_TOKEN: string | null;
  INSTAGRAM_IG_USER_ID: string | null;
  TIKTOK_ACCESS_TOKEN: string | null;
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then(setSettings);
  }, []);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setSettings(await res.json());
      setSaved(true);
    }
    setSaving(false);
  }

  if (!settings) return <p className="hint">Caricamento…</p>;

  return (
    <form onSubmit={save}>
      <div className="card">
        <h2>Generale</h2>
        <label htmlFor="anthropic">Anthropic API key</label>
        <input
          id="anthropic"
          type="password"
          value={settings.ANTHROPIC_API_KEY ?? ""}
          onChange={(e) => setSettings({ ...settings, ANTHROPIC_API_KEY: e.target.value })}
        />
        <p className="hint">Usata per strutturare le regole in checklist.</p>

        <label htmlFor="baseUrl">URL pubblico dell&apos;app</label>
        <input
          id="baseUrl"
          type="url"
          placeholder="https://tuo-dominio.tld"
          value={settings.PUBLIC_BASE_URL ?? ""}
          onChange={(e) => setSettings({ ...settings, PUBLIC_BASE_URL: e.target.value })}
        />
        <p className="hint">
          Instagram e TikTok scaricano la clip da questo indirizzo, quindi
          deve essere raggiungibile pubblicamente (non funziona con
          localhost). Vedi il README per come esporre l&apos;app.
        </p>
      </div>

      <div className="card">
        <h2>Instagram</h2>
        <label htmlFor="igToken">Access token (Graph API)</label>
        <input
          id="igToken"
          type="password"
          value={settings.INSTAGRAM_ACCESS_TOKEN ?? ""}
          onChange={(e) => setSettings({ ...settings, INSTAGRAM_ACCESS_TOKEN: e.target.value })}
        />
        <label htmlFor="igUserId">IG User ID (Business/Creator)</label>
        <input
          id="igUserId"
          type="text"
          value={settings.INSTAGRAM_IG_USER_ID ?? ""}
          onChange={(e) => setSettings({ ...settings, INSTAGRAM_IG_USER_ID: e.target.value })}
        />
        <p className="hint">
          Richiede un account Instagram Business/Creator collegato a una
          Pagina Facebook e un&apos;app Meta con permesso
          instagram_content_publish.
        </p>
      </div>

      <div className="card">
        <h2>TikTok</h2>
        <label htmlFor="ttToken">Access token (Content Posting API)</label>
        <input
          id="ttToken"
          type="password"
          value={settings.TIKTOK_ACCESS_TOKEN ?? ""}
          onChange={(e) => setSettings({ ...settings, TIKTOK_ACCESS_TOKEN: e.target.value })}
        />
        <p className="hint">
          Finché l&apos;app TikTok non passa l&apos;audit, i post vengono
          pubblicati come privati (SELF_ONLY) sul tuo account.
        </p>
      </div>

      <button type="submit" disabled={saving}>
        {saving ? "Salvataggio…" : "Salva impostazioni"}
      </button>
      {saved && <span className="hint" style={{ marginLeft: 12, color: "var(--ok)" }}>Salvato</span>}
    </form>
  );
}
