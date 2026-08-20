import { getAllSettings, setSetting } from "./db";

export const SETTINGS_KEYS = [
  "ANTHROPIC_API_KEY",
  "PUBLIC_BASE_URL",
  "INSTAGRAM_ACCESS_TOKEN",
  "INSTAGRAM_IG_USER_ID",
  "TIKTOK_ACCESS_TOKEN",
] as const;

export type SettingKey = (typeof SETTINGS_KEYS)[number];

/**
 * Settings can come from the DB (set via the /settings page) or from
 * environment variables. DB values win so the app is configurable without
 * redeploying.
 */
export function getConfig(key: SettingKey): string | null {
  const fromDb = getAllSettings()[key];
  if (fromDb) return fromDb;
  return process.env[key] ?? null;
}

export function getAllConfig(): Record<SettingKey, string | null> {
  const result = {} as Record<SettingKey, string | null>;
  for (const key of SETTINGS_KEYS) result[key] = getConfig(key);
  return result;
}

export function saveConfig(values: Partial<Record<SettingKey, string>>) {
  for (const [key, value] of Object.entries(values)) {
    if (value != null && value !== "") setSetting(key, value);
  }
}
