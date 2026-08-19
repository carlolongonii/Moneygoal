import { getConfig } from "../settings";
import { NotConfiguredError, type Publisher, type PublishResult } from "./types";

const GRAPH_API_BASE = "https://graph.facebook.com/v21.0";

/**
 * Instagram Content Publishing API (Reels), via the Graph API.
 * Requires: an Instagram Business/Creator account linked to a Facebook Page,
 * a long-lived access token with instagram_content_publish permission, and
 * the IG user id. The video must be reachable at a public URL (Meta's
 * servers fetch it) — that's why `publish` takes a public URL, not a file
 * path. Verify field/endpoint names against the current Graph API docs
 * before going live; this has not been exercised against a real account.
 */
export class InstagramPublisher implements Publisher {
  name = "instagram" as const;

  isConfigured(): boolean {
    return Boolean(getConfig("INSTAGRAM_ACCESS_TOKEN") && getConfig("INSTAGRAM_IG_USER_ID"));
  }

  async publish(clipPublicUrl: string, caption: string): Promise<PublishResult> {
    const accessToken = getConfig("INSTAGRAM_ACCESS_TOKEN");
    const igUserId = getConfig("INSTAGRAM_IG_USER_ID");
    if (!accessToken || !igUserId) throw new NotConfiguredError("Instagram");

    const createRes = await fetch(`${GRAPH_API_BASE}/${igUserId}/media`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        media_type: "REELS",
        video_url: clipPublicUrl,
        caption,
        access_token: accessToken,
      }),
    });
    const createData = await createRes.json();
    if (!createRes.ok || !createData.id) {
      throw new Error(`Instagram media creation fallita: ${JSON.stringify(createData)}`);
    }
    const creationId = createData.id as string;

    const finalStatus = await pollUntilFinished(creationId, accessToken);
    if (finalStatus !== "FINISHED") {
      return { status: "failed", note: `Stato container: ${finalStatus}` };
    }

    const publishRes = await fetch(`${GRAPH_API_BASE}/${igUserId}/media_publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creation_id: creationId, access_token: accessToken }),
    });
    const publishData = await publishRes.json();
    if (!publishRes.ok || !publishData.id) {
      throw new Error(`Instagram publish fallito: ${JSON.stringify(publishData)}`);
    }

    return { externalId: publishData.id, status: "published" };
  }
}

async function pollUntilFinished(
  creationId: string,
  accessToken: string,
  maxAttempts = 20,
  intervalMs = 3000
): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    const res = await fetch(
      `${GRAPH_API_BASE}/${creationId}?fields=status_code&access_token=${accessToken}`
    );
    const data = await res.json();
    if (data.status_code === "FINISHED" || data.status_code === "ERROR") {
      return data.status_code;
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  return "TIMEOUT";
}
