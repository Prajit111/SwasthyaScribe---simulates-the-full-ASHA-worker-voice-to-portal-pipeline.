import {
  AsrBackendId,
  ExtractedFields,
  ExtractionEvidenceQuotes,
  FollowUpPrompt,
  LanguageOption,
  PortalPatientRecord,
  SupportedLanguageCode,
  VisitPreset,
} from "./types";

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "mr-IN", name: "Marathi", nativeName: "मराठी", asrSupport: "IndicConformer / Whisper-mr", typicalWerRange: "24–42%" },
  { code: "hi-IN", name: "Hindi", nativeName: "हिन्दी", asrSupport: "IndicConformer / Vosk-hi / Whisper", typicalWerRange: "27–58%" },
  { code: "kn-IN", name: "Kannada", nativeName: "ಕನ್ನಡ", asrSupport: "IndicConformer / Whisper-kn", typicalWerRange: "29–49%" },
  { code: "ta-IN", name: "Tamil", nativeName: "தமிழ்", asrSupport: "IndicConformer / Whisper-ta", typicalWerRange: "26–46%" },
  { code: "te-IN", name: "Telugu", nativeName: "తెలుగు", asrSupport: "IndicConformer / Whisper-te", typicalWerRange: "28–48%" },
  { code: "bn-IN", name: "Bengali", nativeName: "বাংলা", asrSupport: "IndicConformer / Whisper-bn", typicalWerRange: "25–45%" },
  { code: "gu-IN", name: "Gujarati", nativeName: "ગુજરાતી", asrSupport: "IndicConformer", typicalWerRange: "30–51%" },
  { code: "or-IN", name: "Odia", nativeName: "ଓଡ଼ିଆ", asrSupport: "IndicConformer", typicalWerRange: "32–55%" },
  { code: "ml-IN", name: "Malayalam", nativeName: "മലയാളം", asrSupport: "IndicConformer / Whisper-ml", typicalWerRange: "29–47%" },
  { code: "pa-IN", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", asrSupport: "IndicConformer / Whisper-pa", typicalWerRange: "28–46%" },
  { code: "as-IN", name: "Assamese", nativeName: "অসমীয়া", asrSupport: "IndicConformer", typicalWerRange: "34–61%" },
  { code: "ur-IN", name: "Urdu", nativeName: "اردو", asrSupport: "Whisper-ur / IndicConformer", typicalWerRange: "31–52%" },
  { code: "en-IN", name: "Indian English", nativeName: "English (IN)", asrSupport: "Whisper-en / Vosk", typicalWerRange: "14–26%" },
];

export const ASR_BACKENDS: Array<{
  id: AsrBackendId;
  name: string;
  runtime: string;
  offlineCapable: boolean;
  summary: string;
}> = [
  {
    id: "indic-conformer",
    name: "AI4Bharat IndicConformer",
    runtime: "Edge ONNX · 13+ Languages",
    offlineCapable: true,
    summary: "Multilingual Indian dialect conformer tuned for rural clinical speech.",
  },
  {
    id: "whisper-indic",
    name: "Whisper-v3 (Fine-tuned hi/mr)",
    runtime: "Quantized Edge / Server",
    offlineCapable: true,
    summary: "Domain-adapted Whisper reducing clinical Hindi/Marathi WER from 64% to 27%.",
  },
  {
    id: "vosk-offline",
    name: "Vosk Lightweight (hi-IN)",
    runtime: "48 MB On-Device",
    offlineCapable: true,
    summary: "Zero-connectivity fallback acoustic model for entry-level Android phones.",
  },
];

export const VISIT_PRESETS: VisitPreset[] = [
  {
    id: "marathi-high-bp",
    title: "Marathi ANC — High BP",
    languageCode: "mr-IN",
    tag: "High Risk · Marathi",
    subtitle: "Spoken numbers, BP 140/90, hemoglobin 9.5 g/dL, complete encounter",
    rawUtterance:
      "रुग्णाचे नाव सुनीता जाधव, वय अठ्ठावीस वर्षे, गाव वाघोली. गर्भधारणा बत्तीस आठवडे झाली आहे. बीपी एकशे चाळीस बाय नव्वद आहे, हिमोग्लोबिन नऊ पॉइंट पाच ग्राम आहे. चौदा तारखेला प्राथमिक आरोग्य केंद्रात फॉलोअप आहे.",
  },
  {
    id: "hindi-incomplete",
    title: "Hindi ANC — Missing Weeks",
    languageCode: "hi-IN",
    tag: "Follow-up Prompt · Hindi",
    subtitle: "Omits gestational weeks to trigger Stage 5 spoken follow-up question",
    rawUtterance:
      "मरीज का नाम रेखा वर्मा, उम्र छब्बीस साल, गांव रामपुर। बीपी एक सौ तीस बटा अस्सी है, हीमोग्लोबिन आठ पॉइंट दो ग्राम है। अगले मंगलवार को पीएचसी में जांच के लिए आना है।",
  },
  {
    id: "kannada-anemia",
    title: "Kannada ANC — Anemia Check",
    languageCode: "kn-IN",
    tag: "Moderate Risk · Kannada",
    subtitle: "Kannada speech with spoken BP 120/80 and hemoglobin 9.2 g/dL",
    rawUtterance:
      "ರೋಗಿಯ ಹೆಸರು ಕಾವ್ಯ ಗೌಡ, ವಯಸ್ಸು ಇಪ್ಪತ್ತೈದು ವರ್ಷ, ಗ್ರಾಮ ಹೊಸೂರು. ಗರ್ಭಧಾರಣೆ ಇಪ್ಪತ್ತೆಂಟು ವಾರಗಳು. ಬಿಪಿ ನೂರಾ ಇಪ್ಪತ್ತು ಬೈ ಎಂಬತ್ತು, ಹಿಮೋಗ್ಲೋಬಿನ್ ಒಂಬತ್ತು ಪಾಯಿಂಟ್ ಎರಡು ಗ್ರಾಮ್. ಹದಿನಾಲ್ಕು ದಿನಗಳ ನಂತರ ಪಿಎಚ್‌ಸಿ ಭೇಟಿ.",
  },
  {
    id: "hallucination-test",
    title: "Grounding Guardrail Test",
    languageCode: "mr-IN",
    tag: "Safety Net · Hallucination",
    subtitle: "Omits hemoglobin & tests Stage 4 dropping fabricated LLM values",
    defaultHallucinationTest: true,
    rawUtterance:
      "रुग्णाचे नाव मीना कांबळे, वय सत्तावीस वर्षे, गाव पिंपरी. गर्भधारणा चोवीस आठवडे. बीपी एकशे वीस बाय ऐंशी आहे. पुढच्या आठवड्यात पुन्हा तपासणी.",
  },
  {
    id: "crisis-seizure",
    title: "Crisis Red-Flag — Seizures",
    languageCode: "mr-IN",
    tag: "Emergency Bypass",
    subtitle: "Contains seizure red-flag keyword triggering instant 108 bypass",
    rawUtterance:
      "रुग्णाचे नाव आशा भोसले, गाव शिरूर. रुग्णाला आज सकाळी झटके आले आहेत आणि बीपी एकशे पन्नास बाय शंभर आहे. तातडीने रुग्णवाहिका हवी आहे.",
  },
];

export const LOCALIZED_FOLLOWUP_QUESTIONS: Record<
  keyof ExtractedFields,
  Record<"mr-IN" | "hi-IN" | "kn-IN" | "default", string>
> = {
  patientName: {
    "mr-IN": "कृपया रुग्णाचे पूर्ण नाव सांगा.",
    "hi-IN": "कृपया मरीज का पूरा नाम बताएं।",
    "kn-IN": "ದಯವಿಟ್ಟು ರೋಗಿಯ ಪೂರ್ಣ ಹೆಸರನ್ನು ತಿಳಿಸಿ.",
    default: "Please state the patient's full name.",
  },
  age: {
    "mr-IN": "कृपया रुग्णाचे वय किती वर्षे आहे ते सांगा.",
    "hi-IN": "कृपया मरीज की उम्र बताएं।",
    "kn-IN": "ದಯವಿಟ್ಟು ರೋಗಿಯ ವಯಸ್ಸನ್ನು ತಿಳಿಸಿ.",
    default: "Please confirm the patient's age in years.",
  },
  village: {
    "mr-IN": "कृपया रुग्णाचे गाव किंवा वाडीचे नाव सांगा.",
    "hi-IN": "कृपया मरीज के गांव का नाम बताएं।",
    "kn-IN": "ದಯವಿಟ್ಟು ರೋಗಿಯ ಗ್ರಾಮದ ಹೆಸರನ್ನು ತಿಳಿಸಿ.",
    default: "Please specify the village or locality name.",
  },
  gestationalWeeks: {
    "mr-IN": "कृपया किती आठवडे झाले सांगा.",
    "hi-IN": "कृपया गर्भावस्था के कितने सप्ताह हुए हैं बताएं।",
    "kn-IN": "ದಯವಿಟ್ಟು ಗರ್ಭಧಾರಣೆಗೆ ಎಷ್ಟು ವಾರಗಳಾಗಿವೆ ಎಂದು ತಿಳಿಸಿ.",
    default: "Please specify how many gestational weeks have completed.",
  },
  bloodPressure: {
    "mr-IN": "कृपया रुग्णाचे बीपी रीडिंग सांगा (उदा. 120/80).",
    "hi-IN": "कृपया मरीज का बीपी रीडिंग बताएं (जैसे 120/80)।",
    "kn-IN": "ದಯವಿಟ್ಟು ರೋಗಿಯ ಬಿಪಿ ಮಾಪನವನ್ನು ತಿಳಿಸಿ (ಉದಾ. 120/80).",
    default: "Please provide the blood pressure reading (e.g., 120/80).",
  },
  hemoglobin: {
    "mr-IN": "कृपया हिमोग्लोबिन पातळी (g/dL) सांगा.",
    "hi-IN": "कृपया हीमोग्लोबिन स्तर (g/dL) बताएं।",
    "kn-IN": "ದಯವಿಟ್ಟು ಹಿಮೋಗ್ಲೋಬಿನ್ ಮಟ್ಟವನ್ನು (g/dL) ತಿಳಿಸಿ.",
    default: "Please state the hemoglobin reading in g/dL.",
  },
  followUpPlan: {
    "mr-IN": "कृपया पुढील तपासणी किंवा रेफरल योजना सांगा.",
    "hi-IN": "कृपया अगली जांच या रेफरल की योजना बताएं।",
    default: "Please specify the follow-up or PHC referral plan.",
    "kn-IN": "ದಯವಿಟ್ಟು ಮುಂದಿನ ತಪಾಸಣೆ ಅಥವಾ ರೆಫರಲ್ ಯೋಜನೆಯನ್ನು ತಿಳಿಸಿ.",
  },
};

export function getFollowUpPrompts(
  missingFields: (keyof ExtractedFields)[],
  languageCode: SupportedLanguageCode
): FollowUpPrompt[] {
  const langKey =
    languageCode === "mr-IN" || languageCode === "hi-IN" || languageCode === "kn-IN"
      ? languageCode
      : "default";

  return missingFields.map((field) => ({
    field,
    englishPrompt: LOCALIZED_FOLLOWUP_QUESTIONS[field].default,
    localizedPrompt: LOCALIZED_FOLLOWUP_QUESTIONS[field][langKey],
  }));
}

// Local Edge Scribe simulator (Gemma 4 E2B / Cactus SDK) used when Airplane Mode is ON
export function runOfflineEdgeExtraction(
  normalizedText: string,
  simulateHallucination: boolean
): {
  extracted: ExtractedFields & { evidenceQuotes: ExtractionEvidenceQuotes };
  injectedHallucination: { field: string; reason: string } | null;
} {
  const text = normalizedText;

  // Name heuristics for Marathi, Hindi, Kannada, English
  const nameMatch = text.match(
    /(?:नाव|नाम|ಹೆಸರು|name(?:\s+is)?)\s+([^\d,।.\n]+?)(?=,|।|\.|वय|उम्र|ವಯಸ್ಸು|गाव|गांव|ग्राम|$)/i
  );
  const patientName = nameMatch ? nameMatch[1].trim() : null;

  // Age (supports "वय 28", "उम्र 26", "age is 28", "28 years old", "28 वर्षे")
  const ageMatch =
    text.match(/(?:वय|उम्र|आयु|ವಯಸ್ಸು|age)\s*(?:is|आहे|हैं?|:|-)?\s*(\d{1,3})/i) ??
    text.match(/\b(\d{1,3})\s*(?:years?\s*old|yrs?|वर्षे|साल|ವರ್ಷ)\b/i);
  const age = ageMatch ? Number(ageMatch[1]) : null;

  // Village
  const villageMatch = text.match(
    /(?:गाव|गांव|ಗ್ರಾಮ|village)\s*(?:is|:|-)?\s*([^\d,।.\n]+?)(?=,|।|\.|$)/i
  );
  const village = villageMatch ? villageMatch[1].trim() : null;

  // Gestational weeks
  const weeksMatch = text.match(
    /(?:गर्भधारणा|गर्भावस्था|ಗರ್ಭಧಾರಣೆ|weeks?|आठवडे|सप्ताह|ವಾರಗಳು)?\s*(\d{1,2})\s*(?:आठवडे|सप्ताह|ವಾರಗಳು|weeks?)/i
  );
  const gestationalWeeks = weeksMatch ? Number(weeksMatch[1]) : null;

  // Blood pressure
  const bpMatch = text.match(/(\d{2,3}\/\d{2,3})/);
  const bloodPressure = bpMatch ? bpMatch[1] : null;

  // Hemoglobin
  const hbMatch = text.match(
    /(?:हिमोग्लोबिन|हीमोग्लोबिन|ಹಿಮೋಗ್ಲೋಬಿನ್|hemoglobin|hb)\s*(?:is)?\s*(\d{1,2}(?:\.\d+)?)\s*(?:g\/dL)?/i
  );
  const hemoglobin = hbMatch ? `${hbMatch[1]} g/dL` : null;

  // Follow-up
  const followUpMatch = text.match(
    /([^,।.]*(?:फॉलोअप|आरोग्य केंद्र|जांच|पीएचसी|ಪಿಎಚ್‌ಸಿ|तपासणी|follow-up|PHC|refer)[^।.]*)/i
  );
  const followUpPlan = followUpMatch ? followUpMatch[1].trim() : null;

  const extracted: ExtractedFields & { evidenceQuotes: ExtractionEvidenceQuotes } = {
    patientName,
    age,
    village,
    gestationalWeeks,
    bloodPressure,
    hemoglobin,
    followUpPlan,
    evidenceQuotes: {
      patientName: nameMatch ? nameMatch[0].trim() : null,
      age: ageMatch ? ageMatch[0].trim() : null,
      village: villageMatch ? villageMatch[0].trim() : null,
      gestationalWeeks: weeksMatch ? weeksMatch[0].trim() : null,
      bloodPressure: bpMatch ? bpMatch[0].trim() : null,
      hemoglobin: hbMatch ? hbMatch[0].trim() : null,
      followUpPlan: followUpMatch ? followUpMatch[0].trim() : null,
    },
  };

  let injectedHallucination: { field: string; reason: string } | null = null;
  if (simulateHallucination) {
    if (!extracted.hemoglobin) {
      extracted.hemoglobin = "11.4 g/dL";
      extracted.evidenceQuotes.hemoglobin = "hemoglobin assumed normal 11.4";
      injectedHallucination = {
        field: "hemoglobin",
        reason: "Edge model fabricated 11.4 g/dL not present in speech",
      };
    } else {
      extracted.age = 9;
      extracted.evidenceQuotes.age = "age 9 years";
      injectedHallucination = {
        field: "age",
        reason: "Edge model misread age as 9 years",
      };
    }
  }

  return { extracted, injectedHallucination };
}

export function assessClinicalRisk(record: ExtractedFields): {
  riskLevel: "high" | "moderate" | "routine";
  riskReasons: string[];
} {
  const reasons: string[] = [];
  let level: "high" | "moderate" | "routine" = "routine";

  if (record.bloodPressure) {
    const match = record.bloodPressure.match(/(\d{2,3})\/(\d{2,3})/);
    if (match) {
      const sys = Number(match[1]);
      const dia = Number(match[2]);
      if (sys >= 140 || dia >= 90) {
        level = "high";
        reasons.push(`Elevated BP (${sys}/${dia} mmHg) — PIH / Pre-eclampsia screen`);
      } else if (sys >= 130 || dia >= 85) {
        if (level === "routine") level = "moderate";
        reasons.push(`Borderline BP (${sys}/${dia} mmHg)`);
      }
    }
  }

  if (record.hemoglobin) {
    const hbMatch = record.hemoglobin.match(/(\d{1,2}(?:\.\d+)?)/);
    if (hbMatch) {
      const hb = Number(hbMatch[1]);
      if (hb < 7.0) {
        level = "high";
        reasons.push(`Severe Anemia (Hb ${hb} g/dL)`);
      } else if (hb < 11.0) {
        if (level === "routine") level = "moderate";
        reasons.push(`Moderate Anemia (Hb ${hb} g/dL) — IFA supplementation`);
      }
    }
  }

  if (reasons.length === 0) {
    reasons.push("Routine Antenatal Checkup — Vitals within expected range");
  }

  return { riskLevel: level, riskReasons: reasons };
}

export const INITIAL_PORTAL_RECORDS: PortalPatientRecord[] = [
  {
    id: "REC-9041",
    idempotencyKey: "idem-seed-9041",
    receiptId: "PHC-M4K2-9A1F",
    patientName: "सुनीता जाधव (Sunita Jadhav)",
    age: 28,
    village: "वाघोली (Wagholi)",
    gestationalWeeks: 32,
    bloodPressure: "140/90",
    hemoglobin: "9.5 g/dL",
    followUpPlan: "PHC Wardha follow-up on 14th · Urine albumin check",
    languageName: "Marathi",
    riskLevel: "high",
    riskReasons: [
      "Elevated BP (140/90 mmHg) — PIH / Pre-eclampsia screen",
      "Moderate Anemia (Hb 9.5 g/dL) — IFA supplementation",
    ],
    confirmedAt: "2026-12-16T03:15:00.000Z",
    syncedAt: "2026-12-16T03:15:04.000Z",
    syncStatus: "synced",
    telehealthRequested: true,
    sourceTranscript:
      "रुग्णाचे नाव सुनीता जाधव, वय 28 वर्षे, गाव वाघोली. गर्भधारणा 32 आठवडे झाली आहे. बीपी 140/90 आहे, हिमोग्लोबिन 9.5 g/dL आहे.",
  },
  {
    id: "REC-9038",
    idempotencyKey: "idem-seed-9038",
    receiptId: "PHC-M4J8-4C7D",
    patientName: "अनिता मोरे (Anita More)",
    age: 24,
    village: "हिंगणा (Hingna)",
    gestationalWeeks: 22,
    bloodPressure: "118/76",
    hemoglobin: "11.2 g/dL",
    followUpPlan: "Routine home visit in 4 weeks · TT booster",
    languageName: "Marathi",
    riskLevel: "routine",
    riskReasons: ["Routine Antenatal Checkup — Vitals within expected range"],
    confirmedAt: "2026-12-16T01:40:00.000Z",
    syncedAt: "2026-12-16T01:40:02.000Z",
    syncStatus: "synced",
    sourceTranscript:
      "रुग्णाचे नाव अनिता मोरे, वय 24, गाव हिंगणा. गर्भधारणा 22 आठवडे. बीपी 118/76, हिमोग्लोबिन 11.2 g/dL.",
  },
];
