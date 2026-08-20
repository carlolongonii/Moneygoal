import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import type {
  Job,
  RuleSet,
  ClipMeta,
  ComplianceReport,
  RulesStatus,
  PublishStatus,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(path.join(DATA_DIR, "videos"), { recursive: true });
fs.mkdirSync(path.join(DATA_DIR, "clips"), { recursive: true });

const dbPath = path.join(DATA_DIR, "klippify.sqlite");

declare global {
  var __klippifyDb: Database.Database | undefined;
}

const db = global.__klippifyDb ?? new Database(dbPath);
if (process.env.NODE_ENV !== "production") global.__klippifyDb = db;

db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  requester_name TEXT NOT NULL,
  klippify_url TEXT,
  rules_raw TEXT,
  rules_status TEXT NOT NULL DEFAULT 'pending',
  rules_json TEXT,
  source_video_path TEXT,
  source_video_duration_sec REAL,
  clip_json TEXT,
  compliance_json TEXT,
  caption TEXT,
  instagram_status TEXT NOT NULL DEFAULT 'not_configured',
  instagram_result TEXT,
  tiktok_status TEXT NOT NULL DEFAULT 'not_configured',
  tiktok_result TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`);

type JobRow = {
  id: number;
  requester_name: string;
  klippify_url: string | null;
  rules_raw: string | null;
  rules_status: string;
  rules_json: string | null;
  source_video_path: string | null;
  source_video_duration_sec: number | null;
  clip_json: string | null;
  compliance_json: string | null;
  caption: string | null;
  instagram_status: string;
  instagram_result: string | null;
  tiktok_status: string;
  tiktok_result: string | null;
  created_at: string;
  updated_at: string;
};

function rowToJob(row: JobRow): Job {
  return {
    id: row.id,
    requesterName: row.requester_name,
    klippifyUrl: row.klippify_url,
    rulesRaw: row.rules_raw,
    rulesStatus: row.rules_status as RulesStatus,
    rules: row.rules_json ? (JSON.parse(row.rules_json) as RuleSet) : null,
    sourceVideoPath: row.source_video_path,
    sourceVideoDurationSec: row.source_video_duration_sec,
    clip: row.clip_json ? (JSON.parse(row.clip_json) as ClipMeta) : null,
    compliance: row.compliance_json
      ? (JSON.parse(row.compliance_json) as ComplianceReport)
      : null,
    caption: row.caption,
    instagramStatus: row.instagram_status as PublishStatus,
    instagramResult: row.instagram_result,
    tiktokStatus: row.tiktok_status as PublishStatus,
    tiktokResult: row.tiktok_result,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createJob(input: {
  requesterName: string;
  klippifyUrl?: string | null;
  rulesRaw?: string | null;
}): Job {
  const stmt = db.prepare(
    `INSERT INTO jobs (requester_name, klippify_url, rules_raw) VALUES (?, ?, ?)`
  );
  const info = stmt.run(
    input.requesterName,
    input.klippifyUrl ?? null,
    input.rulesRaw ?? null
  );
  return getJob(Number(info.lastInsertRowid))!;
}

export function getJob(id: number): Job | null {
  const row = db.prepare(`SELECT * FROM jobs WHERE id = ?`).get(id) as
    | JobRow
    | undefined;
  return row ? rowToJob(row) : null;
}

export function listJobs(): Job[] {
  const rows = db
    .prepare(`SELECT * FROM jobs ORDER BY created_at DESC`)
    .all() as JobRow[];
  return rows.map(rowToJob);
}

function touch(id: number) {
  db.prepare(`UPDATE jobs SET updated_at = datetime('now') WHERE id = ?`).run(
    id
  );
}

export function updateJobRules(
  id: number,
  rulesStatus: RulesStatus,
  rules: RuleSet | null,
  rulesRaw?: string
) {
  db.prepare(
    `UPDATE jobs SET rules_status = ?, rules_json = ?, rules_raw = COALESCE(?, rules_raw), updated_at = datetime('now') WHERE id = ?`
  ).run(rulesStatus, rules ? JSON.stringify(rules) : null, rulesRaw ?? null, id);
}

export function updateJobSourceVideo(
  id: number,
  sourceVideoPath: string,
  durationSec: number
) {
  db.prepare(
    `UPDATE jobs SET source_video_path = ?, source_video_duration_sec = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(sourceVideoPath, durationSec, id);
}

export function updateJobClip(id: number, clip: ClipMeta | null) {
  db.prepare(
    `UPDATE jobs SET clip_json = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(clip ? JSON.stringify(clip) : null, id);
}

export function updateJobCompliance(id: number, report: ComplianceReport) {
  db.prepare(
    `UPDATE jobs SET compliance_json = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(JSON.stringify(report), id);
}

export function updateJobCaption(id: number, caption: string) {
  db.prepare(
    `UPDATE jobs SET caption = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(caption, id);
  touch(id);
}

export function updateJobPublishStatus(
  id: number,
  platform: "instagram" | "tiktok",
  status: PublishStatus,
  result: string | null
) {
  const col = platform === "instagram" ? "instagram" : "tiktok";
  db.prepare(
    `UPDATE jobs SET ${col}_status = ?, ${col}_result = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(status, result, id);
}

export function getSetting(key: string): string | null {
  const row = db.prepare(`SELECT value FROM settings WHERE key = ?`).get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string) {
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(key, value);
}

export function getAllSettings(): Record<string, string> {
  const rows = db.prepare(`SELECT key, value FROM settings`).all() as {
    key: string;
    value: string;
  }[];
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export default db;
