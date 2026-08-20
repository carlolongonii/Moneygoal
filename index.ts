import { InstagramPublisher } from "./instagram";
import { TikTokPublisher } from "./tiktok";
import type { Publisher } from "./types";

export const publishers: Record<"instagram" | "tiktok", Publisher> = {
  instagram: new InstagramPublisher(),
  tiktok: new TikTokPublisher(),
};

export * from "./types";
