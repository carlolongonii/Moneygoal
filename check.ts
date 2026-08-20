import type {
  ClipMeta,
  ComplianceCheckItem,
  ComplianceReport,
  ManualReviewItem,
  RuleSet,
} from "../types";

export function runComplianceCheck(rules: RuleSet, clip: ClipMeta): ComplianceReport {
  const automated: ComplianceCheckItem[] = [];

  if (rules.minDurationSec != null) {
    const pass = clip.durationSec >= rules.minDurationSec;
    automated.push({
      rule: `Durata minima: ${rules.minDurationSec}s`,
      status: pass ? "pass" : "fail",
      detail: `Clip attuale: ${clip.durationSec.toFixed(1)}s`,
    });
  }

  if (rules.maxDurationSec != null) {
    const pass = clip.durationSec <= rules.maxDurationSec;
    automated.push({
      rule: `Durata massima: ${rules.maxDurationSec}s`,
      status: pass ? "pass" : "fail",
      detail: `Clip attuale: ${clip.durationSec.toFixed(1)}s`,
    });
  }

  if (rules.aspectRatio && rules.aspectRatio !== "any") {
    const actual = clip.width / clip.height;
    const [tw, th] = rules.aspectRatio.split(":").map(Number);
    const expected = tw / th;
    const pass = Math.abs(actual - expected) < 0.02;
    automated.push({
      rule: `Aspect ratio: ${rules.aspectRatio}`,
      status: pass ? "pass" : "fail",
      detail: `Clip attuale: ${clip.width}x${clip.height}`,
    });
  }

  if (rules.minResolutionWidth != null || rules.minResolutionHeight != null) {
    const okW = rules.minResolutionWidth == null || clip.width >= rules.minResolutionWidth;
    const okH = rules.minResolutionHeight == null || clip.height >= rules.minResolutionHeight;
    const pass = okW && okH;
    automated.push({
      rule: `Risoluzione minima: ${rules.minResolutionWidth ?? "-"}x${rules.minResolutionHeight ?? "-"}`,
      status: pass ? "pass" : "fail",
      detail: `Clip attuale: ${clip.width}x${clip.height}`,
    });
  }

  const manualReview: ManualReviewItem[] = [];

  if (rules.requiresWatermark) {
    manualReview.push({
      rule: `Watermark richiesto${rules.watermarkNotes ? `: ${rules.watermarkNotes}` : ""}`,
      checked: false,
    });
  }

  for (const tag of rules.requiredHashtags) {
    manualReview.push({ rule: `Hashtag richiesto nella caption: ${tag}`, checked: false });
  }

  for (const item of rules.requiredCaptionElements) {
    manualReview.push({ rule: `Elemento richiesto in caption: ${item}`, checked: false });
  }

  for (const forbidden of rules.forbiddenContent) {
    manualReview.push({ rule: `Verifica assenza di: ${forbidden}`, checked: false });
  }

  for (const other of rules.otherRules) {
    manualReview.push({ rule: other, checked: false });
  }

  const hasAutomatedFail = automated.some((c) => c.status === "fail");
  const overall: ComplianceReport["overall"] = hasAutomatedFail
    ? "fail"
    : manualReview.length > 0
      ? "needs_review"
      : "pass";

  return { automated, manualReview, overall };
}
