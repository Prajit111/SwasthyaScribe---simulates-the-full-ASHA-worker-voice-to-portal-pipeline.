import { CrisisMatch } from "./types";

interface CrisisPattern {
  category: string;
  keywords: string[];
  protocolTitle: string;
  immediateAction: string;
}

const CRISIS_PATTERNS: CrisisPattern[] = [
  {
    category: "Obstetric Emergency — Eclampsia / Seizures",
    keywords: [
      "झटके",
      "आकडी",
      "दौरे",
      "मिर्गी",
      "seizure",
      "seizures",
      "convulsion",
      "convulsions",
      "fits",
      "ಸೆಳೆತ",
      "ಫಿಟ್ಸ್",
    ],
    protocolTitle: "Immediate 108 Emergency Dispatch & PHC Medical Officer Alert",
    immediateAction:
      "Place patient in left lateral position, protect airway, do not administer oral fluids, and dispatch 108 ambulance immediately for Magnesium Sulfate protocol.",
  },
  {
    category: "Obstetric Hemorrhage — Heavy Bleeding",
    keywords: [
      "जास्त रक्तस्त्राव",
      "रक्तस्राव",
      "खूप रक्त",
      "तेज खून",
      "भारी रक्तस्राव",
      "heavy bleeding",
      "hemorrhage",
      "bleeding",
      "ಅತಿಯಾದ ರಕ್ತಸ್ರಾವ",
      "ರಕ್ತಸ್ರಾವ",
    ],
    protocolTitle: "Urgent Antepartum / Postpartum Hemorrhage Escalation",
    immediateAction:
      "Keep patient flat with legs elevated, keep warm, initiate urgent FRU/PHC referral via 108, and notify the Block Medical Officer.",
  },
  {
    category: "Altered Consciousness / Unresponsive",
    keywords: [
      "बेशुद्ध",
      "बेहोश",
      "unconscious",
      "fainted",
      "unresponsive",
      "ಪ್ರಜ್ಞಾಹೀನ",
    ],
    protocolTitle: "Critical Airway & Emergency Evacuation Protocol",
    immediateAction:
      "Check breathing and pulse, position on left side, call 108 ambulance and PHC emergency line immediately.",
  },
  {
    category: "Acute Mental Health / Self-Harm Risk",
    keywords: [
      "आत्महत्या",
      "स्वतःला इजा",
      "जान देना",
      "self-harm",
      "suicide",
      "kill myself",
      "आत्महत्येचे",
    ],
    protocolTitle: "Immediate Crisis Support & Tele-MANAS Escalation",
    immediateAction:
      "Stay with the person, ensure physical safety, contact Tele-MANAS (14416) and the PHC Medical Officer immediately.",
  },
];

export function detectCrisisRedFlags(transcript: string): CrisisMatch {
  const lower = transcript.toLowerCase();
  const matchedKeywords: string[] = [];
  let matchedPattern: CrisisPattern | null = null;

  for (const pattern of CRISIS_PATTERNS) {
    for (const kw of pattern.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        matchedKeywords.push(kw);
        if (!matchedPattern) {
          matchedPattern = pattern;
        }
      }
    }
  }

  if (matchedPattern && matchedKeywords.length > 0) {
    return {
      triggered: true,
      severity: "critical",
      matchedKeywords: Array.from(new Set(matchedKeywords)),
      category: matchedPattern.category,
      protocolTitle: matchedPattern.protocolTitle,
      immediateAction: matchedPattern.immediateAction,
    };
  }

  return {
    triggered: false,
    severity: "none",
    matchedKeywords: [],
    category: null,
    protocolTitle: null,
    immediateAction: null,
  };
}
