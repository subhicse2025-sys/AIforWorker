import {
  ChecklistEvaluation,
  DetectedDefect,
  InspectionRecord,
  IntegrityIssue,
  ProductCategory,
} from '../types';
import { SEVERITY_META } from '../data/presets';

export function evaluateChecklist(
  category: ProductCategory,
  defects: DetectedDefect[]
): ChecklistEvaluation[] {
  const activeDefects = defects.filter((d) => d.verification !== 'false_positive');

  return category.criteria.map((criterion) => {
    const matching = activeDefects.filter((d) =>
      criterion.mappedDefectTypes.includes(d.type)
    );

    if (matching.length === 0) {
      return {
        criterionId: criterion.id,
        criterionName: criterion.name,
        standardRef: criterion.standardRef,
        threshold: criterion.threshold,
        aiStatus: 'pass',
        aiReason: `No ${criterion.mappedDefectTypes.join(' / ').replace(/_/g, ' ')} defects detected.`,
        humanStatus: 'pass',
        overridden: false,
      };
    }

    const worstRank = Math.max(...matching.map((d) => SEVERITY_META[d.severity].rank));
    const maxAllowedRank =
      criterion.maxAllowedSeverity === 'none'
        ? 0
        : SEVERITY_META[criterion.maxAllowedSeverity].rank;

    const firstZone = matching[0].locationZone;
    const summary =
      matching.length === 1
        ? `1 ${matching[0].severity} ${matching[0].label.toLowerCase()} at ${firstZone}.`
        : `${matching.length} matching defects detected (worst: ${matching
            .sort((a, b) => SEVERITY_META[b.severity].rank - SEVERITY_META[a.severity].rank)[0]
            .severity} at ${firstZone}).`;

    const aiStatus = worstRank > maxAllowedRank ? 'fail' : 'review';

    return {
      criterionId: criterion.id,
      criterionName: criterion.name,
      standardRef: criterion.standardRef,
      threshold: criterion.threshold,
      aiStatus,
      aiReason: summary,
      humanStatus: aiStatus,
      overridden: false,
    };
  });
}

export function runDataIntegrityEngine(
  record: InspectionRecord,
  category?: ProductCategory
): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];

  const allDefects = record.images.flatMap((img) => img.defects);
  const activeDefects = allDefects.filter((d) => d.verification !== 'false_positive');
  const criticalDefects = activeDefects.filter(
    (d) => d.severity === 'critical' || d.severity === 'high'
  );

  // 1. Missing Info Detection
  if (!record.productId || record.productId.trim().length < 3) {
    issues.push({
      id: 'miss-product-id',
      kind: 'missing_info',
      severity: 'critical',
      title: 'Missing Product / Serial ID',
      detail:
        'A valid Product ID is required for full lot traceability and archival compliance.',
      fieldTarget: 'productId',
    });
  }

  if (!record.batchNumber || record.batchNumber.trim().length < 3) {
    issues.push({
      id: 'miss-batch',
      kind: 'missing_info',
      severity: 'warning',
      title: 'Missing Batch Number',
      detail:
        'No production batch code recorded. Defect trend tracking across runs will be incomplete.',
      fieldTarget: 'batchNumber',
    });
  }

  if (record.images.length === 0) {
    issues.push({
      id: 'miss-images',
      kind: 'missing_info',
      severity: 'critical',
      title: 'No Inspection Images Attached',
      detail: 'Upload or capture at least one product image before verification.',
      fieldTarget: 'images',
    });
  }

  if (!record.workerObservations || record.workerObservations.trim().length < 10) {
    issues.push({
      id: 'miss-observations',
      kind: 'missing_info',
      severity: 'warning',
      title: 'Worker Observations Incomplete',
      detail:
        'Please record brief physical inspection observations (at least 10 characters) before sign-off.',
      fieldTarget: 'workerObservations',
    });
  }

  const pendingDefects = allDefects.filter((d) => d.verification === 'pending');
  if (pendingDefects.length > 0) {
    issues.push({
      id: 'miss-verify-defects',
      kind: 'missing_info',
      severity: 'warning',
      title: `${pendingDefects.length} AI Finding(s) Awaiting Human Review`,
      detail:
        'Confirm or mark each AI-detected defect as a false positive to complete Human-in-the-Loop review.',
      fieldTarget: 'defects',
    });
  }

  // 2. Image Quality Warnings (OpenCV check)
  record.images.forEach((img) => {
    if (
      img.quality.status === 'Blurry' ||
      img.quality.status === 'Low Light' ||
      img.quality.status === 'Overexposed'
    ) {
      issues.push({
        id: `qual-${img.id}`,
        kind: 'quality_warning',
        severity: 'warning',
        title: `Image Quality Alert: ${img.name} (${img.quality.status})`,
        detail: `${img.quality.notes} Sharpness ${img.quality.sharpness}%, Brightness ${img.quality.brightness}%.`,
        fieldTarget: 'images',
      });
    }
  });

  // 3. Contradiction Flagging Engine
  const obsLower = (record.workerObservations || '').toLowerCase();

  const claimsCleanRegex =
    /\b(no defect|no defects|no damage|defect[- ]free|flawless|clean surface|looks good|all good|no issue|no issues|zero defect|zero defects|passed fine|ok to ship|ready to ship)\b/i;

  const claimsDefectRegex =
    /\b(crack|cracked|scratch|scratched|dent|dented|chip|chipped|rust|corrosion|damaged|broken|gouge|pitting)\b/i;

  // Contradiction A: Observations claim clean/no defect while active AI/manual defects exist
  if (activeDefects.length > 0 && claimsCleanRegex.test(obsLower)) {
    issues.push({
      id: 'contra-obs-vs-ai',
      kind: 'contradiction',
      severity: 'critical',
      title: 'Contradiction: Notes Claim Clean vs. Detected Defects',
      detail: `Inspector notes state the unit looks clean/defect-free, but ${activeDefects.length} active defect(s) (${activeDefects
        .map((d) => d.label)
        .join(', ')}) are flagged on the image(s).`,
      fieldTarget: 'workerObservations',
    });
  }

  // Contradiction B: Observations mention specific defects while 0 active defects exist
  if (activeDefects.length === 0 && claimsDefectRegex.test(obsLower)) {
    const matchedWord = obsLower.match(claimsDefectRegex)?.[0] ?? 'defect';
    issues.push({
      id: 'contra-obs-extra-defect',
      kind: 'contradiction',
      severity: 'warning',
      title: `Contradiction: "${matchedWord}" Mentioned but 0 Defects Logged`,
      detail:
        'Inspector notes mention a visible defect, but no bounding box is currently active. Add a manual defect box or re-run inspection.',
      fieldTarget: 'defects',
    });
  }

  // Contradiction C: Checklist criterion manually marked PASS while matching active defect exists
  if (category) {
    record.checklist.forEach((item) => {
      if (item.humanStatus === 'pass' && item.aiStatus === 'fail') {
        issues.push({
          id: `contra-chk-${item.criterionId}`,
          kind: 'contradiction',
          severity: 'critical',
          title: `Contradiction: "${item.criterionName}" Overridden to Pass`,
          detail: `Checklist item was set to PASS despite AI failure evidence: ${item.aiReason}`,
          fieldTarget: `checklist:${item.criterionId}`,
        });
      }
    });
  }

  // Contradiction D: Recommended / Final disposition APPROVED despite failed checklist or high/critical defects
  const failedChecklist = record.checklist.filter((c) => c.humanStatus === 'fail');
  const chosenDisp = record.finalDisposition ?? record.recommendedDisposition;
  if (chosenDisp === 'approved' && (criticalDefects.length > 0 || failedChecklist.length > 0)) {
    issues.push({
      id: 'contra-approve-with-fail',
      kind: 'contradiction',
      severity: 'critical',
      title: 'Contradiction: Approved Disposition with Unresolved Failures',
      detail: `Unit is marked for APPROVAL while ${failedChecklist.length} checklist item(s) failed and ${criticalDefects.length} high/critical defect(s) remain active.`,
      fieldTarget: 'disposition',
    });
  }

  // Contradiction E: Rejected/Rework disposition with 0 defects and all checklist passing
  if (
    (chosenDisp === 'rejected' || chosenDisp === 'rework') &&
    activeDefects.length === 0 &&
    failedChecklist.length === 0
  ) {
    issues.push({
      id: 'contra-reject-clean',
      kind: 'contradiction',
      severity: 'warning',
      title: `Disposition Mismatch: Marked "${chosenDisp.toUpperCase()}" with Zero Defects`,
      detail:
        'All checklist items passed and no active defects remain, yet disposition is set to reject/rework. Clarify reason in observations.',
      fieldTarget: 'disposition',
    });
  }

  return issues;
}
