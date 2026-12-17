import {
  ExtractedFields,
  ExtractionEvidenceQuotes,
  GroundedFieldAudit,
  GroundingResult,
} from "./types";

const FIELD_LABELS: Record<keyof ExtractedFields, string> = {
  patientName: "Patient Name",
  age: "Patient Age",
  village: "Village / Hamlet",
  gestationalWeeks: "Gestational Age (Weeks)",
  bloodPressure: "Blood Pressure (mmHg)",
  hemoglobin: "Hemoglobin (g/dL)",
  followUpPlan: "Follow-up & Referral Plan",
};

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[,।.!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsTokenInTranscript(
  value: string | number,
  evidenceQuote: string | null,
  combinedTranscript: string
): boolean {
  const haystack = normalizeForMatch(combinedTranscript);

  // Check numeric grounding first if numbers exist
  const strVal = String(value).trim();
  const numericMatches = strVal.match(/\d+(?:\.\d+)?/g);
  if (numericMatches && numericMatches.length > 0) {
    const allDigitsPresent = numericMatches.every((num) => haystack.includes(num));
    if (allDigitsPresent) return true;
  }

  // Fallback: verify whether the model's verbatim evidenceQuote actually appears in the speech
  // (e.g., if a regional number word wasn't digitized in Stage 2, the verbatim spoken phrase still grounds it)
  if (evidenceQuote) {
    const cleanQuote = normalizeForMatch(evidenceQuote);
    if (cleanQuote.length >= 2 && haystack.includes(cleanQuote)) {
      return true;
    }
  }

  if (numericMatches && numericMatches.length > 0) {
    return false;
  }

  const tokens = normalizeForMatch(strVal)
    .split(" ")
    .filter((t) => t.length >= 2);

  if (tokens.length === 0) return false;
  return tokens.some((tok) => haystack.includes(tok));
}

export function validateAndGroundExtraction(
  extracted: ExtractedFields & { evidenceQuotes: ExtractionEvidenceQuotes },
  rawTranscript: string,
  normalizedText: string
): GroundingResult {
  const combinedSource = `${rawTranscript} ${normalizedText}`;
  const audits: GroundedFieldAudit[] = [];
  const sanitized: ExtractedFields = {
    patientName: null,
    age: null,
    village: null,
    gestationalWeeks: null,
    bloodPressure: null,
    hemoglobin: null,
    followUpPlan: null,
  };

  let droppedCount = 0;
  let flaggedCount = 0;
  const missingFields: (keyof ExtractedFields)[] = [];

  const fields = Object.keys(FIELD_LABELS) as (keyof ExtractedFields)[];

  for (const field of fields) {
    const rawVal = extracted[field];
    const quote = extracted.evidenceQuotes?.[field] ?? null;
    const label = FIELD_LABELS[field];

    if (rawVal === null || rawVal === undefined || String(rawVal).trim() === "") {
      audits.push({
        field,
        label,
        rawValue: null,
        verifiedValue: null,
        evidenceQuote: null,
        status: "missing",
        reason: "Not mentioned in spoken visit note — will prompt ASHA worker in Stage 5.",
      });
      missingFields.push(field);
      continue;
    }

    // 1. Grounding Check: Verify value/evidence actually appears in original or normalized speech
    const isGrounded = containsTokenInTranscript(rawVal, quote, combinedSource);

    if (!isGrounded) {
      droppedCount += 1;
      audits.push({
        field,
        label,
        rawValue: rawVal,
        verifiedValue: null,
        evidenceQuote: quote,
        status: "dropped_hallucination",
        reason: `Dropped as hallucination: "${rawVal}" could not be verified in the ASHA worker's spoken transcript.`,
      });
      missingFields.push(field);
      continue;
    }

    // 2. Deterministic Type & Clinical Range Checks
    if (field === "age") {
      const ageDigits = String(rawVal).match(/\d+/);
      const ageNum = ageDigits ? Number(ageDigits[0]) : NaN;
      if (!Number.isInteger(ageNum) || ageNum < 14 || ageNum > 55) {
        flaggedCount += 1;
        audits.push({
          field,
          label,
          rawValue: rawVal,
          verifiedValue: null,
          evidenceQuote: quote,
          status: "flagged_range",
          reason: `Range violation on antenatal form: age ${rawVal} falls outside 14–55 yrs. Dropped for worker confirmation.`,
        });
        missingFields.push(field);
        continue;
      }
      sanitized.age = ageNum;
    } else if (field === "gestationalWeeks") {
      const weeks = Number(rawVal);
      if (!Number.isFinite(weeks) || weeks < 1 || weeks > 42) {
        flaggedCount += 1;
        audits.push({
          field,
          label,
          rawValue: rawVal,
          verifiedValue: null,
          evidenceQuote: quote,
          status: "flagged_range",
          reason: `Range violation: gestational weeks "${rawVal}" must be between 1 and 42.`,
        });
        missingFields.push(field);
        continue;
      }
      sanitized.gestationalWeeks = Math.round(weeks);
    } else if (field === "bloodPressure") {
      const bpMatch = String(rawVal).match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
      if (!bpMatch) {
        flaggedCount += 1;
        audits.push({
          field,
          label,
          rawValue: rawVal,
          verifiedValue: null,
          evidenceQuote: quote,
          status: "flagged_range",
          reason: `Malformed BP format "${rawVal}". Expected systolic/diastolic.`,
        });
        missingFields.push(field);
        continue;
      }
      const sys = Number(bpMatch[1]);
      const dia = Number(bpMatch[2]);
      if (sys < 60 || sys > 250 || dia < 35 || dia > 150 || dia >= sys) {
        flaggedCount += 1;
        audits.push({
          field,
          label,
          rawValue: rawVal,
          verifiedValue: null,
          evidenceQuote: quote,
          status: "flagged_range",
          reason: `Physiologically implausible BP (${sys}/${dia} mmHg). Requires worker re-entry.`,
        });
        missingFields.push(field);
        continue;
      }
      sanitized.bloodPressure = `${sys}/${dia}`;
    } else if (field === "hemoglobin") {
      const hbMatch = String(rawVal).match(/(\d{1,2}(?:\.\d+)?)/);
      const hbVal = hbMatch ? Number(hbMatch[1]) : NaN;
      if (!Number.isFinite(hbVal) || hbVal < 3.0 || hbVal > 20.0) {
        flaggedCount += 1;
        audits.push({
          field,
          label,
          rawValue: rawVal,
          verifiedValue: null,
          evidenceQuote: quote,
          status: "flagged_range",
          reason: `Hemoglobin "${rawVal}" outside valid clinical range (3.0–20.0 g/dL).`,
        });
        missingFields.push(field);
        continue;
      }
      sanitized.hemoglobin = `${hbVal} g/dL`;
    } else if (field === "patientName") {
      sanitized.patientName = String(rawVal).trim();
    } else if (field === "village") {
      sanitized.village = String(rawVal).trim();
    } else if (field === "followUpPlan") {
      sanitized.followUpPlan = String(rawVal).trim();
    }

    audits.push({
      field,
      label,
      rawValue: rawVal,
      verifiedValue: sanitized[field],
      evidenceQuote: quote,
      status: "grounded",
      reason: "Verified against normalized speech & passed clinical range check.",
    });
  }

  return {
    audits,
    sanitizedRecord: sanitized,
    droppedCount,
    flaggedCount,
    missingFields,
  };
}
