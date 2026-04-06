export interface FactCheckResult {
  verificationScore: number;
  sources: { title: string; url: string; credibility: "high" | "medium" | "low"; verdict?: string }[];
  summary: string;
  claimsFound: number;
}

const HIGH_CREDIBILITY_DOMAINS = [
  "reuters.com", "apnews.com", "bbc.com", "snopes.com", "politifact.com",
  "factcheck.org", "who.int", "cdc.gov", "theguardian.com", "fullfact.org"
];

const MEDIUM_CREDIBILITY_DOMAINS = [
  "usatoday.com", "nbcnews.com", "cbsnews.com", "forbes.com", "time.com", "newsweek.com"
];

function getCredibility(url: string): "high" | "medium" | "low" {
  try {
    const domain = new URL(url).hostname.replace("www.", "");
    if (HIGH_CREDIBILITY_DOMAINS.some(d => domain.includes(d))) return "high";
    if (MEDIUM_CREDIBILITY_DOMAINS.some(d => domain.includes(d))) return "medium";
  } catch {}
  return "low";
}

function verdictToScore(verdict: string): number {
  const v = verdict.toLowerCase();
  if (v.includes("true") || v.includes("correct") || v.includes("accurate")) return 90;
  if (v.includes("mostly true")) return 75;
  if (v.includes("mixed") || v.includes("partially") || v.includes("half")) return 50;
  if (v.includes("misleading") || v.includes("missing context")) return 35;
  if (v.includes("mostly false")) return 20;
  if (v.includes("false") || v.includes("incorrect") || v.includes("pants on fire")) return 5;
  if (v.includes("unverified") || v.includes("no evidence")) return 30;
  return 50;
}

function extractSearchQueries(text: string): string[] {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
  const queries: string[] = [];
  for (const sentence of sentences.slice(0, 3)) {
    const cleaned = sentence.trim().replace(/["""'']/g, "").substring(0, 100);
    if (cleaned.length > 15) queries.push(cleaned);
  }
  if (queries.length === 0) queries.push(text.trim().substring(0, 100));
  return queries;
}

export async function verifyClaims(text: string): Promise<FactCheckResult> {
  const queries = extractSearchQueries(text);
  const allSources: FactCheckResult["sources"] = [];
  const scores: number[] = [];

  for (const query of queries) {
    try {
      const params = new URLSearchParams({ query, languageCode: "en", pageSize: "5" });
      const response = await fetch(
        `https://factchecktools.googleapis.com/v1alpha1/claims:search?${params}`,
        { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000) }
      );
      if (!response.ok) continue;
      const data = await response.json();
      const claims = data.claims || [];
      for (const claim of claims) {
        for (const review of claim.claimReview || []) {
          const url = review.url || "";
          const verdict = review.textualRating || "";
          const title = review.title || claim.text || "Fact Check Result";
          if (url) {
            allSources.push({ title, url, credibility: getCredibility(url), verdict });
            if (verdict) scores.push(verdictToScore(verdict));
          }
        }
      }
    } catch (err) {
      console.error("Fact check query failed:", err);
    }
  }

  const seen = new Set<string>();
  const uniqueSources = allSources.filter(s => {
    if (seen.has(s.url)) return false;
    seen.add(s.url);
    return true;
  });

  let verificationScore: number;
  if (scores.length === 0) {
    verificationScore = 45;
  } else {
    let weightedSum = 0, totalWeight = 0;
    for (let i = 0; i < Math.min(uniqueSources.length, scores.length); i++) {
      const weight = uniqueSources[i].credibility === "high" ? 3 : uniqueSources[i].credibility === "medium" ? 2 : 1;
      weightedSum += scores[i] * weight;
      totalWeight += weight;
    }
    verificationScore = Math.round(totalWeight > 0 ? weightedSum / totalWeight : 45);
  }

  const claimsFound = uniqueSources.length;
  let summary: string;
  if (claimsFound === 0) {
    summary = "No matching fact-checks found. This claim has not been verified by major outlets yet.";
  } else if (verificationScore >= 70) {
    summary = `Found ${claimsFound} fact-check(s). Claim appears broadly supported by credible sources.`;
  } else if (verificationScore >= 40) {
    summary = `Found ${claimsFound} fact-check(s). Claim is partially verified but contains disputed elements.`;
  } else {
    summary = `Found ${claimsFound} fact-check(s). Multiple credible sources flagged this as false or misleading.`;
  }

  if (uniqueSources.length === 0) {
    uniqueSources.push({
      title: "No matching fact-checks found — claim may be new or unverified",
      url: "https://toolbox.google.com/factcheck/explorer",
      credibility: "medium",
    });
  }

  return { verificationScore, sources: uniqueSources.slice(0, 5), summary, claimsFound };
}
