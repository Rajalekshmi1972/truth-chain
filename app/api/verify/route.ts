import { NextRequest, NextResponse } from "next/server";
import { analyzeText } from "@/lib/nlp";
import { verifyClaims } from "@/lib/factcheck";
import { generateTrustTrailId } from "@/lib/merkle";
import * as cheerio from "cheerio";

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();

    let processingText = text;
    let articleMetadata = null;

    const isUrl = /^https?:\/\//i.test(text.trim());

    if (isUrl) {
      try {
        const response = await fetch(text.trim(), {
          headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) TruthChain/1.0" },
        });
        if (!response.ok) throw new Error("Failed to fetch page");
        const html = await response.text();
        const $ = cheerio.load(html);
        const title = $("title").text() || $("h1").first().text() || "Untitled Article";

        let extractedText = "";
        $("article p, main p, .content p, .article-body p, p").each((_, el) => {
          const t = $(el).text().trim();
          if (t.length > 40) extractedText += t + "\n";
        });

        processingText = extractedText.trim();
        if (processingText.length < 50) {
          throw new Error("Could not extract sufficient text. Page may be paywalled.");
        }

        const wordCount = processingText.split(/\s+/).length;
        const domain = new URL(text.trim()).hostname;
        articleMetadata = { title, url: text.trim(), domain, wordCount };
      } catch (err) {
        return NextResponse.json(
          { error: "Unable to access or parse URL. " + (err as Error).message },
          { status: 400 }
        );
      }
    } else if (text.trim().length < 10) {
      return NextResponse.json(
        { error: "Please provide at least 10 characters of text or a valid URL." },
        { status: 400 }
      );
    }

    const [nlpResult, factCheckResult] = await Promise.all([
      analyzeText(processingText),
      verifyClaims(processingText),
    ]);

    const timestamp = new Date().toISOString();

    const trustScore = Math.round(
      (100 - nlpResult.stressScore) * 0.4 + factCheckResult.verificationScore * 0.6
    );

    const merkleRoot = generateTrustTrailId(processingText, trustScore, timestamp);

    return NextResponse.json({
      trustScore,
      timestamp,
      nlp: nlpResult,
      factCheck: factCheckResult,
      merkleRoot,
      ...(articleMetadata ? { articleMetadata } : {}),
    });
  } catch (err) {
    console.error("Verification error:", err);
    return NextResponse.json({ error: "Internal server error during verification." }, { status: 500 });
  }
}
