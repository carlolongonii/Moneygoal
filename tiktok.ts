import { getConfig } from "../settings";
import { NotConfiguredError, type Publisher, type PublishResult } from "./types";

const API_BASE = "https://open.tiktokapis.com/v2";

/**
 * TikTok Content Posting API (Direct Post), using the PULL_FROM_URL source
 * so we can reuse the same publicly-served clip URL as Instagram.
 *
 * Important: until the TikTok app passes audit, direct posts can only use
 * privacy_level "SELF_ONLY" (posted as private/draft to your own account) —
 * public posting is unlocked after review. Verify endpoint/field names
 * against TikTok's current docs before going live; not yet exercised
 * against a real account.
 */
export class TikTokPublisher implements Publisher {
  name = "tiktok" as const;

  isConfigured(): boolean {
    return Boolean(getConfig("TIKTOK_ACCESS_TOKEN"));
  }

  async publish(clipPublicUrl: string, caption: string): Promise<PublishResult> {
    const accessToken = getConfig("TIKTOK_ACCESS_TOKEN");
    if (!accessToken) throw new NotConfiguredError("TikTok");

    const initRes = await fetch(`${API_BASE}/post/publish/video/init/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({
        post_info: {
          title: caption,
          privacy_level: "SELF_ONLY",
          disable_duet: false,
          disable_comment: false,
          disable_stitch: false,
          video_cover_timestamp_ms: 1000,
        },
        source_info: {
          source: "PULL_FROM_URL",
          video_url: clipPublicUrl,
        },
      }),
    });
    const initData = await initRes.json();
    const publishId = initData?.data?.publish_id;
    if (!initRes.ok || !publishId) {
      throw new Error(`TikTok init fallito: ${JSON.stringify(initData)}`);
    }

    const finalStatus = await pollUntilDone(publishId, accessToken);
    if (finalStatus !== "PUBLISH_COMPLETE") {
      return { externalId: publishId, status: "failed", note: `Stato: ${finalStatus}` };
    }

    return {
      externalId: publishId,
      status: "published",
      note: "Pubblicato come privato (SELF_ONLY) finché l'app non è approvata per la pubblicazione pubblica.",
    };
  }
}

async function pollUntilDone(
  publishId: string,
  accessToken: string,
  maxAttempts = 20,
  intervalMs = 3000
): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    const res = await fetch(`${API_BASE}/post/publish/status/fetch/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({ publish_id: publishId }),
    });
    const data = await res.json();
    const status = data?.data?.status;
    if (status === "PUBLISH_COMPLETE" || status === "FAILED") return status;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  return "TIMEOUT";
}
