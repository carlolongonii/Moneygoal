export type RuleSet = {
  minDurationSec: number | null;
  maxDurationSec: number | null;
  aspectRatio: "9:16" | "1:1" | "16:9" | "any" | null;
  minResolutionWidth: number | null;
  minResolutionHeight: number | null;
  requiresWatermark: boolean | null;
  watermarkNotes: string | null;
  requiredHashtags: string[];
  requiredCaptionElements: string[];
  forbiddenContent: string[];
  otherRules: string[];
  rawSummary: string;
};

export const EMPTY_RULESET: RuleSet = {
  minDurationSec: null,
  maxDurationSec: null,
  aspectRatio: null,
  minResolutionWidth: null,
  minResolutionHeight: null,
  requiresWatermark: null,
  watermarkNotes: null,
  requiredHashtags: [],
  requiredCaptionElements: [],
  forbiddenContent: [],
  otherRules: [],
  rawSummary: "",
};

export type ClipMeta = {
  path: string;
  durationSec: number;
  width: number;
  height: number;
};

export type ComplianceCheckItem = {
  rule: string;
  status: "pass" | "fail" | "unknown";
  detail: string;
};

export type ManualReviewItem = {
  rule: string;
  checked: boolean;
};

export type ComplianceReport = {
  automated: ComplianceCheckItem[];
  manualReview: ManualReviewItem[];
  overall: "pass" | "fail" | "needs_review";
};

export type RulesStatus = "pending" | "extracted" | "needs_manual" | "manual_provided";

export type PublishStatus = "not_configured" | "pending" | "published" | "failed";

export type Job = {
  id: number;
  requesterName: string;
  klippifyUrl: string | null;
  rulesRaw: string | null;
  rulesStatus: RulesStatus;
  rules: RuleSet | null;
  sourceVideoPath: string | null;
  sourceVideoDurationSec: number | null;
  clip: ClipMeta | null;
  compliance: ComplianceReport | null;
  caption: string | null;
  instagramStatus: PublishStatus;
  instagramResult: string | null;
  tiktokStatus: PublishStatus;
  tiktokResult: string | null;
  createdAt: string;
  updatedAt: string;
};
