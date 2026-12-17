import { NormalizationResult, NormalizationTokenDiff } from "./types";

interface PhraseRule {
  pattern: RegExp;
  replacement: string;
  category: NormalizationTokenDiff["category"];
}

// Helper for Unicode-safe Indic + Latin word boundaries (includes combining vowel signs \p{M})
const wb = (word: string) =>
  new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${word}(?![\\p{L}\\p{M}\\p{N}])`, "gu");

// Spoken regional number phrases & clinical measurement patterns (plain deterministic code)
const PHRASE_RULES: PhraseRule[] = [
  // Marathi & Hindi Blood Pressure expressions
  {
    pattern: /एकशे\s*चाळीस\s*(?:बाय|भागिले|\/|वर)\s*नव्वद/gi,
    replacement: "140/90",
    category: "bp",
  },
  {
    pattern: /एकशे\s*पन्नास\s*(?:बाय|भागिले|\/|वर)\s*शंभर/gi,
    replacement: "150/100",
    category: "bp",
  },
  {
    pattern: /एकशे\s*तीस\s*(?:बाय|भागिले|\/|वर)\s*ऐंशी/gi,
    replacement: "130/80",
    category: "bp",
  },
  {
    pattern: /एकशे\s*वीस\s*(?:बाय|भागिले|\/|वर)\s*ऐंशी/gi,
    replacement: "120/80",
    category: "bp",
  },
  {
    pattern: /एक\s*सौ\s*चालीस\s*(?:बटा|बाय|\/|पर)\s*नब्बे/gi,
    replacement: "140/90",
    category: "bp",
  },
  {
    pattern: /एक\s*सौ\s*पचास\s*(?:बटा|बाय|\/|पर)\s*सौ/gi,
    replacement: "150/100",
    category: "bp",
  },
  {
    pattern: /एक\s*सौ\s*तीस\s*(?:बटा|बाय|\/|पर)\s*अस्सी/gi,
    replacement: "130/80",
    category: "bp",
  },
  {
    pattern: /एक\s*सौ\s*बीस\s*(?:बटा|बाय|\/|पर)\s*अस्सी/gi,
    replacement: "120/80",
    category: "bp",
  },
  {
    pattern: /एक\s*सौ\s*दस\s*(?:बटा|बाय|\/|पर)\s*सत्तर/gi,
    replacement: "110/70",
    category: "bp",
  },
  // Kannada BP phrases
  {
    pattern: /ನೂರಾ\s*ನಲವತ್ತು\s*(?:ಬೈ|ಮೇಲೆ)\s*ತೊಂಬತ್ತು/gi,
    replacement: "140/90",
    category: "bp",
  },
  {
    pattern: /ನೂರಾ\s*ಇಪ್ಪತ್ತು\s*(?:ಬೈ|ಮೇಲೆ)\s*ಎಂಬತ್ತು/gi,
    replacement: "120/80",
    category: "bp",
  },
  // English spoken BP ("140 over 90", "140 by 90")
  {
    pattern: /\b(\d{2,3})\s*(?:over|by|upon)\s*(\d{2,3})\b/gi,
    replacement: "$1/$2",
    category: "bp",
  },
  // Hemoglobin decimal spoken patterns
  {
    pattern: /नऊ\s*(?:पॉइंट|दशमलव|पॉईंट)\s*पाच/gi,
    replacement: "9.5",
    category: "decimal",
  },
  {
    pattern: /आठ\s*(?:पॉइंट|दशमलव|पॉईंट)\s*पाच/gi,
    replacement: "8.5",
    category: "decimal",
  },
  {
    pattern: /दहा\s*(?:पॉइंट|दशमलव|पॉईंट)\s*दोन/gi,
    replacement: "10.2",
    category: "decimal",
  },
  {
    pattern: /दस\s*(?:पॉइंट|दशमलव)\s*पांच/gi,
    replacement: "10.5",
    category: "decimal",
  },
  {
    pattern: /आठ\s*(?:पॉइंट|दशमलव)\s*दो/gi,
    replacement: "8.2",
    category: "decimal",
  },
  {
    pattern: /नौ\s*(?:पॉइंट|दशमलव)\s*पांच/gi,
    replacement: "9.5",
    category: "decimal",
  },
  {
    pattern: /सात\s*(?:पॉइंट|दशमलव)\s*आठ/gi,
    replacement: "7.8",
    category: "decimal",
  },
  {
    pattern: /ಒಂಬತ್ತು\s*ಪಾಯಿಂಟ್\s*ಎರಡು/gi,
    replacement: "9.2",
    category: "decimal",
  },
  // English spoken numbers (compound first, then single words)
  { pattern: /\btwenty[\s-]+one\b/gi, replacement: "21", category: "number" },
  { pattern: /\btwenty[\s-]+two\b/gi, replacement: "22", category: "number" },
  { pattern: /\btwenty[\s-]+three\b/gi, replacement: "23", category: "number" },
  { pattern: /\btwenty[\s-]+four\b/gi, replacement: "24", category: "number" },
  { pattern: /\btwenty[\s-]+five\b/gi, replacement: "25", category: "number" },
  { pattern: /\btwenty[\s-]+six\b/gi, replacement: "26", category: "number" },
  { pattern: /\btwenty[\s-]+seven\b/gi, replacement: "27", category: "number" },
  { pattern: /\btwenty[\s-]+eight\b/gi, replacement: "28", category: "number" },
  { pattern: /\btwenty[\s-]+nine\b/gi, replacement: "29", category: "number" },
  { pattern: /\bthirty[\s-]+one\b/gi, replacement: "31", category: "number" },
  { pattern: /\bthirty[\s-]+two\b/gi, replacement: "32", category: "number" },
  { pattern: /\bthirty[\s-]+three\b/gi, replacement: "33", category: "number" },
  { pattern: /\bthirty[\s-]+four\b/gi, replacement: "34", category: "number" },
  { pattern: /\bthirty[\s-]+five\b/gi, replacement: "35", category: "number" },
  { pattern: /\bthirty[\s-]+six\b/gi, replacement: "36", category: "number" },
  { pattern: /\bthirty[\s-]+seven\b/gi, replacement: "37", category: "number" },
  { pattern: /\bthirty[\s-]+eight\b/gi, replacement: "38", category: "number" },
  { pattern: /\bthirty[\s-]+nine\b/gi, replacement: "39", category: "number" },
  { pattern: /\bforty[\s-]+one\b/gi, replacement: "41", category: "number" },
  { pattern: /\bforty[\s-]+two\b/gi, replacement: "42", category: "number" },
  { pattern: /\bforty[\s-]+five\b/gi, replacement: "45", category: "number" },
  { pattern: /\bfourteen\b/gi, replacement: "14", category: "number" },
  { pattern: /\bfifteen\b/gi, replacement: "15", category: "number" },
  { pattern: /\bsixteen\b/gi, replacement: "16", category: "number" },
  { pattern: /\bseventeen\b/gi, replacement: "17", category: "number" },
  { pattern: /\beighteen\b/gi, replacement: "18", category: "number" },
  { pattern: /\bnineteen\b/gi, replacement: "19", category: "number" },
  { pattern: /\btwenty\b/gi, replacement: "20", category: "number" },
  { pattern: /\bthirty\b/gi, replacement: "30", category: "number" },
  { pattern: /\bforty\b/gi, replacement: "40", category: "number" },
  { pattern: /\bfifty\b/gi, replacement: "50", category: "number" },

  // Spoken Marathi & Hindi numbers 14–50 (compound words before base tens, Unicode mark-safe)
  { pattern: wb("चौदा"), replacement: "14", category: "date" },
  { pattern: wb("चौदह"), replacement: "14", category: "date" },
  { pattern: wb("पंधरा"), replacement: "15", category: "date" },
  { pattern: wb("पंद्रह"), replacement: "15", category: "date" },
  { pattern: wb("सोळा"), replacement: "16", category: "number" },
  { pattern: wb("सोलह"), replacement: "16", category: "number" },
  { pattern: wb("सतरा"), replacement: "17", category: "number" },
  { pattern: wb("सत्रह"), replacement: "17", category: "number" },
  { pattern: wb("अठरा"), replacement: "18", category: "number" },
  { pattern: wb("अठारह"), replacement: "18", category: "number" },
  { pattern: wb("एकोणीस"), replacement: "19", category: "number" },
  { pattern: wb("उन्नीस"), replacement: "19", category: "number" },
  { pattern: wb("एकवीस"), replacement: "21", category: "number" },
  { pattern: wb("इक्कीस"), replacement: "21", category: "number" },
  { pattern: wb("बावीस"), replacement: "22", category: "number" },
  { pattern: wb("बाईस"), replacement: "22", category: "number" },
  { pattern: wb("तेवीस"), replacement: "23", category: "number" },
  { pattern: wb("तेईस"), replacement: "23", category: "number" },
  { pattern: wb("चोवीस"), replacement: "24", category: "number" },
  { pattern: wb("चौबीस"), replacement: "24", category: "number" },
  { pattern: wb("पंचवीस"), replacement: "25", category: "number" },
  { pattern: wb("पच्चीस"), replacement: "25", category: "number" },
  { pattern: wb("सव्वीस"), replacement: "26", category: "number" },
  { pattern: wb("छब्बीस"), replacement: "26", category: "number" },
  { pattern: wb("सत्तावीस"), replacement: "27", category: "number" },
  { pattern: wb("सत्ताईस"), replacement: "27", category: "number" },
  { pattern: wb("अठ्ठावीस"), replacement: "28", category: "number" },
  { pattern: wb("अट्ठाईस"), replacement: "28", category: "number" },
  { pattern: wb("एकोणतीस"), replacement: "29", category: "number" },
  { pattern: wb("उनतीस"), replacement: "29", category: "number" },
  { pattern: wb("एकतीस"), replacement: "31", category: "number" },
  { pattern: wb("इकतीस"), replacement: "31", category: "number" },
  { pattern: wb("बत्तीस"), replacement: "32", category: "number" },
  { pattern: wb("तेहतीस"), replacement: "33", category: "number" },
  { pattern: wb("तैंतीस"), replacement: "33", category: "number" },
  { pattern: wb("चौतीस"), replacement: "34", category: "number" },
  { pattern: wb("चौंतीस"), replacement: "34", category: "number" },
  { pattern: wb("पस्तीस"), replacement: "35", category: "number" },
  { pattern: wb("पैंतीस"), replacement: "35", category: "number" },
  { pattern: wb("छत्तीस"), replacement: "36", category: "number" },
  { pattern: wb("सदतीस"), replacement: "37", category: "number" },
  { pattern: wb("सैंतीस"), replacement: "37", category: "number" },
  { pattern: wb("अडतीस"), replacement: "38", category: "number" },
  { pattern: wb("अड़तीस"), replacement: "38", category: "number" },
  { pattern: wb("एकोणचाळीस"), replacement: "39", category: "number" },
  { pattern: wb("उनतालीस"), replacement: "39", category: "number" },
  { pattern: wb("पंचेचाळीस"), replacement: "45", category: "number" },
  { pattern: wb("पैंतालीस"), replacement: "45", category: "number" },
  { pattern: wb("वीस"), replacement: "20", category: "number" },
  { pattern: wb("बीस"), replacement: "20", category: "number" },
  { pattern: wb("तीस"), replacement: "30", category: "number" },
  { pattern: wb("चाळीस"), replacement: "40", category: "number" },
  { pattern: wb("चालीस"), replacement: "40", category: "number" },
  { pattern: wb("दहा"), replacement: "10", category: "number" },
  { pattern: wb("दस"), replacement: "10", category: "number" },
  { pattern: wb("सात"), replacement: "7", category: "number" },
  { pattern: wb("आठ"), replacement: "8", category: "number" },

  // Spoken Kannada numbers
  { pattern: wb("ಹದಿನಾಲ್ಕು"), replacement: "14", category: "date" },
  { pattern: wb("ಹದಿನೆಂಟು"), replacement: "18", category: "number" },
  { pattern: wb("ಇಪ್ಪತ್ತನಾಲ್ಕು"), replacement: "24", category: "number" },
  { pattern: wb("ಇಪ್ಪತ್ತೈದು"), replacement: "25", category: "number" },
  { pattern: wb("ಇಪ್ಪತ್ತಾರು"), replacement: "26", category: "number" },
  { pattern: wb("ಇಪ್ಪತ್ತೆಂಟು"), replacement: "28", category: "number" },
  { pattern: wb("ಮೂವತ್ತೆರಡು"), replacement: "32", category: "number" },
  { pattern: wb("ಮೂವತ್ತೈದು"), replacement: "35", category: "number" },
  { pattern: wb("ಇಪ್ಪತ್ತು"), replacement: "20", category: "number" },
  { pattern: wb("ಮೂವತ್ತು"), replacement: "30", category: "number" },
  { pattern: wb("ನಲವತ್ತು"), replacement: "40", category: "number" },

  // Units normalization (preserve word separation)
  { pattern: wb("ग्राम\\s+प्रति\\s+डेसीलिटर"), replacement: "g/dL", category: "unit" },
  { pattern: wb("ग्राम"), replacement: "g/dL", category: "unit" },
  { pattern: wb("जी\\s*डी\\s*एल"), replacement: "g/dL", category: "unit" },
];

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

const KANNADA_DIGITS: Record<string, string> = {
  "೦": "0",
  "೧": "1",
  "೨": "2",
  "೩": "3",
  "೪": "4",
  "೫": "5",
  "೬": "6",
  "೭": "7",
  "೮": "8",
  "೯": "9",
};

function convertIndicScriptDigits(text: string): { result: string; changed: Array<{ from: string; to: string }> } {
  const changed: Array<{ from: string; to: string }> = [];
  const result = text.replace(/[०-९೦-೯]+/g, (match) => {
    const converted = match
      .split("")
      .map((ch) => DEVANAGARI_DIGITS[ch] ?? KANNADA_DIGITS[ch] ?? ch)
      .join("");
    if (converted !== match) {
      changed.push({ from: match, to: converted });
    }
    return converted;
  });
  return { result, changed };
}

export function runDeterministicNormalization(
  rawTranscript: string,
  asrModelName: string,
  werNote: string
): NormalizationResult {
  let working = rawTranscript.trim();
  const diffs: NormalizationTokenDiff[] = [];

  // 1. Convert Devanagari/Kannada numerals (e.g. १४०/९० -> 140/90)
  const digitPass = convertIndicScriptDigits(working);
  working = digitPass.result;
  for (const item of digitPass.changed) {
    diffs.push({
      original: item.from,
      normalized: item.to,
      category: item.to.includes("/") ? "bp" : "number",
    });
  }

  // 2. Apply deterministic multilingual phrase rules
  for (const rule of PHRASE_RULES) {
    working = working.replace(rule.pattern, (...args) => {
      const fullMatch = args[0] as string;
      let resolved = rule.replacement;
      if (resolved.includes("$1") && typeof args[1] === "string" && typeof args[2] === "string") {
        resolved = resolved.replace("$1", args[1]).replace("$2", args[2]);
      }
      if (fullMatch !== resolved) {
        diffs.push({
          original: fullMatch,
          normalized: resolved,
          category: rule.category,
        });
      }
      return resolved;
    });
  }

  // 3. Normalize spaced BP slashes like "140 / 90" -> "140/90"
  working = working.replace(/\b(\d{2,3})\s*\/\s*(\d{2,3})\b/g, (full, sys, dia) => {
    const compact = `${sys}/${dia}`;
    if (full !== compact) {
      diffs.push({ original: full, normalized: compact, category: "bp" });
    }
    return compact;
  });

  // 4. Normalize decimal spacing like "9 . 5" -> "9.5"
  working = working.replace(/\b(\d{1,2})\s*\.\s*(\d)\b/g, "$1.$2");

  return {
    rawTranscript,
    normalizedText: working.replace(/\s{2,}/g, " ").trim(),
    diffs,
    asrModel: asrModelName,
    werNote,
  };
}
