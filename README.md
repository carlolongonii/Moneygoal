# Klippify Automation

Dashboard per automatizzare il flusso "ritaglia clip per Klippify":

1. **Regole**: per ogni job incolli il link alla campagna Klippify (viene
   letta automaticamente, se accessibile) oppure il testo delle regole del
   richiedente. Un LLM le struttura in una checklist. Ogni job ha le proprie
   regole, perché su Klippify cambiano da richiedente a richiedente.
2. **Clip**: carichi il video sorgente (upload o URL), scegli inizio/fine in
   secondi, l'app taglia con `ffmpeg` e converte nell'aspect ratio richiesto
   (default 9:16).
3. **Conformità**: la clip generata viene confrontata con la checklist —
   durata, aspect ratio, risoluzione sono verificati automaticamente; le
   regole non automatizzabili (watermark, hashtag in caption, contenuti
   vietati...) diventano una checklist da spuntare a mano prima di
   pubblicare.
4. **Pubblicazione**: bottoni per pubblicare su Instagram (Reels, Graph API)
   e TikTok (Content Posting API). La pubblicazione è bloccata finché il
   controllo di conformità non risulta "pass".

## Requisiti

- Node.js 20.9+
- `ffmpeg` e `ffprobe` nel PATH (`apt-get install ffmpeg` su Debian/Ubuntu)

## Avvio

```bash
npm install
npm run dev
```

Apri [http://localhost:3000](http://localhost:3000).

I dati (SQLite, video caricati, clip generate) vengono salvati in `data/`,
che è ignorata da git.

## Configurazione (`/settings`)

| Campo | A cosa serve |
| --- | --- |
| `ANTHROPIC_API_KEY` | Struttura il testo delle regole in una checklist. Senza questa chiave, le regole restano come testo grezzo da leggere a mano (nessun blocco, ma niente estrazione automatica). |
| `PUBLIC_BASE_URL` | Dominio pubblico dell'app. Instagram e TikTok scaricano la clip da `{PUBLIC_BASE_URL}/api/clips/{jobId}`, quindi **non funziona con `localhost`**: serve un deploy raggiungibile da internet (es. Vercel, un VPS con dominio, o un tunnel come Cloudflare Tunnel/ngrok in fase di test). |
| `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_IG_USER_ID` | Vedi sotto. |
| `TIKTOK_ACCESS_TOKEN` | Vedi sotto. |

Le stesse chiavi possono essere impostate anche come variabili d'ambiente
(`.env.local`); i valori inseriti in `/settings` hanno la precedenza.

## Instagram e TikTok: cosa serve prima di poter pubblicare davvero

Questi due passaggi **non dipendono dal codice**, ma da account e
approvazioni che vanno creati/ottenuti separatamente:

**Instagram**
1. Account Instagram convertito in **Business o Creator**, collegato a una
   Pagina Facebook.
2. Un'app su [developers.facebook.com](https://developers.facebook.com) con
   il prodotto "Instagram Graph API" e il permesso
   `instagram_content_publish` (richiede App Review di Meta se vuoi uscire
   dalla modalità sviluppo/test).
3. Un access token di lunga durata e l'IG User ID dell'account.

**TikTok**
1. Un'app su [developers.tiktok.com](https://developers.tiktok.com) con
   accesso alla **Content Posting API**.
2. Finché l'app non passa l'audit di TikTok, i post via API possono essere
   pubblicati solo come **privati** (`SELF_ONLY`) sul tuo stesso account —
   la pubblicazione pubblica diretta si sblocca dopo la review. Il publisher
   in `lib/publishers/tiktok.ts` usa già `SELF_ONLY` di default per questo
   motivo.
3. Un access token OAuth con lo scope `video.publish`.

Finché queste credenziali non sono configurate, i bottoni "Pubblica" in ogni
job rispondono con un errore chiaro invece di fallire in modo silenzioso.

## Struttura del progetto

```
lib/
  db.ts                 SQLite (job, regole, clip, stato pubblicazione, settings)
  rules/extract.ts       Scraping pagina Klippify + strutturazione regole via LLM
  video/ffprobe.ts       Metadati video (durata, risoluzione)
  video/clip.ts           Taglio + crop/scale con ffmpeg
  compliance/check.ts     Confronto regole strutturate <-> metadati clip
  publishers/             Client Instagram Graph API e TikTok Content Posting API
app/
  jobs/new                Creazione job (richiedente, regole, video)
  jobs/[id]                Dettaglio job: regole, editor clip, conformità, publish
  settings                 Configurazione credenziali
  api/                     Route handler dietro alle pagine sopra
```

## Limiti noti

- Lo scraping della pagina Klippify è generico (fetch + strip HTML): se la
  campagna richiede login o è dietro JS pesante, fallisce e l'app chiede di
  incollare le regole a mano — è il fallback previsto, non un bug.
- Il taglio della clip è manuale (scegli inizio/fine): non c'è ancora
  individuazione automatica del momento migliore da clippare.
- I client Instagram/TikTok seguono la forma documentata delle rispettive
  API ma non sono stati ancora testati contro account reali: verifica nomi
  di campi/endpoint sulla documentazione ufficiale aggiornata quando avrai
  le credenziali, prima del primo utilizzo in produzione.
