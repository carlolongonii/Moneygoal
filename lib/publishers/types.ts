export class NotConfiguredError extends Error {
  constructor(platform: string) {
    super(`${platform} non è configurato: mancano le credenziali API in /settings.`);
    this.name = "NotConfiguredError";
  }
}

export type PublishResult = {
  externalId?: string;
  status: string;
  note?: string;
};

export interface Publisher {
  name: "instagram" | "tiktok";
  isConfigured(): boolean;
  publish(clipPublicUrl: string, caption: string): Promise<PublishResult>;
}
