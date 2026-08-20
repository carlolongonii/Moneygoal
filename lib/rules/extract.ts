import Anthropic from "@anthropic-ai/sdk";
import { getConfig } from "../settings";
import { EMPTY_RULESET, type RuleSet } from "../types";

/**
 * Fetches a Klippify campaign page and strips it down to visible text.
 * Returns null if the page can't be read (auth wall, network error, blocked)
 * so the caller can fall back to asking the user to paste the rules text.
 */
export async function fetchKlippifyPageText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; KlippifyAutomation/1.0; +internal-tool)",
      },
      redirect: "follow",
    });
    if (!res.ok) return null;
    const html = await res.text();
    const text = htmlToText(html);
    // A login wall or empty shell page yields very little real text.
    if (text.length < 200) return null;
    return text;
  } catch {
    return null;
  }
}

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

const SYSTEM_PROMPT = `Sei un estrattore di regole per clip su Klippify (piattaforma di clipping a pagamento per views).
Riceverai testo grezzo (pagina campagna o incollato dall'utente) contenente le regole imposte dal richiedente per le clip.
Estrai SOLO le regole realmente presenti nel testo. Non inventare valori: se un campo non è specificato, usa null (o array vuoto).
Rispondi ESCLUSIVAMENTE con un JSON valido, nessun testo extra, in questo schema:

{
  "minDurationSec": number|null,
  "maxDurationSec": number|null,
  "aspectRatio": "9:16"|"1:1"|"16:9"|"any"|null,
  "minResolutionWidth": number|null,
  "minResolutionHeight": number|null,
  "requiresWatermark": boolean|null,
  "watermarkNotes": string|null,
  "requiredHashtags": string[],
  "requiredCaptionElements": string[],
  "forbiddenContent": string[],
  "otherRules": string[],
  "rawSummary": string
}

"otherRules" deve contenere ogni regola che non rientra chiaramente negli altri campi (es. "nessun watermark di altre app", "non tagliare la sigla iniziale", "solo dalla clip minuto 5 in poi"), così può essere controllata manualmente.
"rawSummary" è un riassunto in 2-4 frasi delle regole per un umano.`;

export async function structureRulesWithLLM(rawText: string): Promise<RuleSet> {
  const apiKey = getConfig("ANTHROPIC_API_KEY");
  if (!apiKey) {
    return {
      ...EMPTY_RULESET,
      otherRules: [
        "ANTHROPIC_API_KEY non configurata: le regole non sono state strutturate automaticamente. Leggi il testo grezzo salvato per questo job.",
      ],
      rawSummary: rawText.slice(0, 500),
    };
  }

  const client = new Anthropic({ apiKey });
  const message = await client.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 1500,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: rawText.slice(0, 20000) }],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") return EMPTY_RULESET;

  try {
    const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : textBlock.text);
    return { ...EMPTY_RULESET, ...parsed };
  } catch {
    return {
      ...EMPTY_RULESET,
      otherRules: [
        "Errore nel parsing della risposta LLM. Rivedi il testo grezzo manualmente.",
      ],
      rawSummary: textBlock.text.slice(0, 500),
    };
  }
}
