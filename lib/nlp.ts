// Enhanced NLP Analyzer — smarter pattern detection

export interface NlpAnalysisResult {
  stressScore: number;
  traits: {
    urgency: number;
    fearMongering: number;
    vagueSourcing: number;
  };
  details: string;
  redFlags: string[];
}

const URGENCY_WORDS = [
  "immediately", "urgent", "breaking", "fast", "now", "hurry",
  "act now", "limited time", "before it's deleted", "share immediately"
];

const FEAR_PHRASES = [
  "they don't want you to know", "you won't believe", "will make you question",
  "share before it's deleted", "the truth about", "what they aren't telling you",
  "government is hiding", "big pharma", "deep state", "wake up sheeple",
  "they're coming for", "end of", "destroy", "invasion"
];

const FEAR_WORDS = [
  "danger", "collapse", "nightmare", "terror", "scary", "war", "panic",
  "crisis", "catastrophe", "doom", "disaster", "threat", "poison", "toxic"
];

const VAGUE_SOURCE_MARKERS = [
  "people say", "sources claim", "rumor has it", "word is", "i heard",
  "they say", "some say", "experts claim", "insiders say", "anonymous source",
  "leaked", "exposed", "hidden", "secret", "classified", "inside source"
];

const CLICKBAIT_TRIGGERS = [
  "shocking", "unbelievable", "you won't believe", "mind-blowing", "jaw-dropping",
  "incredible", "stunning", "explosive", "bombshell", "devastating", "outrageous"
];

function hasCitations(text: string): boolean {
  return /\b(according to|published by|study by|reported by|source:|cite[ds]?|journal|university|official)\b/i.test(text);
}

function hasNamedSources(text: string): boolean {
  return /\b(Reuters|AP News|BBC|WHO|CDC|NYT|Washington Post|Associated Press|Snopes|PolitiFact)\b/i.test(text);
}

export async function analyzeText(text: string): Promise<NlpAnalysisResult> {
  const lowerText = text.toLowerCase();
  const words = lowerText.split(/\s+/);
  const redFlags: string[] = [];

  let urgency = 0;
  const exclamationCount = (text.match(/!/g) || []).length;
  if (exclamationCount >= 3) { urgency += 25; redFlags.push(`${exclamationCount} exclamation marks`); }
  else if (exclamationCount >= 2) urgency += 15;

  const capsWords = text.split(/\s+/).filter(w => w.length > 3 && w === w.toUpperCase() && /[A-Z]/.test(w));
  if (capsWords.length >= 3) { urgency += 30; redFlags.push(`${capsWords.length} ALL-CAPS words`); }
  else if (capsWords.length >= 1) urgency += 15;

  URGENCY_WORDS.forEach(phrase => {
    if (lowerText.includes(phrase)) { urgency += 20; redFlags.push(`Urgency phrase: "${phrase}"`); }
  });

  let fearMongering = 0;
  FEAR_PHRASES.forEach(phrase => {
    if (lowerText.includes(phrase)) { fearMongering += 30; redFlags.push(`Fear phrase: "${phrase}"`); }
  });
  FEAR_WORDS.forEach(word => {
    if (words.includes(word)) fearMongering += 12;
  });
  CLICKBAIT_TRIGGERS.forEach(word => {
    if (lowerText.includes(word)) fearMongering += 15;
  });

  let vagueSourcing = 0;
  VAGUE_SOURCE_MARKERS.forEach(phrase => {
    if (lowerText.includes(phrase)) { vagueSourcing += 20; redFlags.push(`Vague sourcing: "${phrase}"`); }
  });

  if (hasCitations(text)) vagueSourcing = Math.max(0, vagueSourcing - 30);
  if (hasNamedSources(text)) vagueSourcing = Math.max(0, vagueSourcing - 20);
  if (words.length < 20 && vagueSourcing === 0) vagueSourcing += 15;

  urgency       = Math.min(100, urgency);
  fearMongering = Math.min(100, fearMongering);
  vagueSourcing = Math.min(100, vagueSourcing);

  const stressScore = Math.min(100, Math.floor(
    (urgency * 0.3) + (fearMongering * 0.4) + (vagueSourcing * 0.3)
  ));

  let details: string;
  if (stressScore > 70) {
    details = "CRITICAL: High emotional manipulation detected. Strong fear-mongering and clickbait patterns present.";
  } else if (stressScore > 40) {
    details = "WARNING: Moderate sensationalism detected. Text shows urgency signals or vague sourcing patterns.";
  } else if (stressScore > 15) {
    details = "LOW RISK: Minor trace of emotive language detected. Generally reads as neutral.";
  } else {
    details = "CLEAN: No significant manipulation patterns detected. Text appears factual and sourced.";
  }

  return {
    stressScore,
    traits: { urgency, fearMongering, vagueSourcing },
    details,
    redFlags: redFlags.slice(0, 5),
  };
}
