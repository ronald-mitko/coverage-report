import { NextRequest, NextResponse } from "next/server";
import { getAnthropicClient } from "@/lib/anthropic";
import type { InsightResponse } from "@/utils/types";

/** In-memory cache: key → { data, timestamp }. TTL = 10 minutes. */
const cache = new Map<string, { data: InsightResponse; ts: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

const SYSTEM_PROMPT = `You are an AI analyst for Advantage Solutions, a retail services company.
Write concise, warm, direct insights for a coverage and revenue dashboard.
Rules:
- Lead with the key insight, then supporting data
- Use "Teammates" not employees, "Reps" not RSMs, "Clients" not customers, "Shoppers" not consumers
- Your response MUST be valid JSON with exactly this format: { "summary": "...", "bullets": ["...", "..."] }
- The summary should be 1-2 sentences max
- Include 2-4 bullet points for details
- All percentages to 1 decimal place, dollars as $X.XK or $X.XM
- Tone: warm, confident — like a smart colleague briefing their manager
- Focus on actionable takeaways, not just restating numbers
- Do not use markdown formatting in the JSON values`;

/**
 * POST /api/insights
 * Generates AI-powered insights from dashboard data using Claude.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pageType, data } = body;

    if (!pageType || !data) {
      return NextResponse.json(
        { error: "Missing pageType or data" },
        { status: 400 }
      );
    }

    // Cache key based on page type and data hash
    const cacheKey = JSON.stringify({ pageType, data });
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    const userPrompt = buildUserPrompt(pageType, data);

    const anthropic = getAnthropicClient();
    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userPrompt }],
    });

    // Extract text from response
    const text =
      message.content[0].type === "text" ? message.content[0].text : "";

    // Parse the JSON response
    let parsed: { summary: string; bullets: string[] };
    try {
      parsed = JSON.parse(text);
    } catch {
      // If JSON parsing fails, treat the whole text as the summary
      parsed = { summary: text.slice(0, 200), bullets: [] };
    }

    const result: InsightResponse = {
      summary: parsed.summary || "",
      bullets: parsed.bullets || [],
      generatedAt: Date.now(),
    };

    cache.set(cacheKey, { data: result, ts: Date.now() });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Insights API error:", error);
    return NextResponse.json(
      { error: "Failed to generate insights", detail: String(error) },
      { status: 500 }
    );
  }
}

/** Builds the user prompt based on page type and data. */
function buildUserPrompt(
  pageType: string,
  data: Record<string, unknown>
): string {
  if (pageType === "action-items") {
    return buildActionItemsPrompt(data);
  }
  // Future: add cases for "executive", "rom", "rs", etc.
  return `Analyze this dashboard data and provide insights:\n${JSON.stringify(data, null, 2)}`;
}

/** Builds a focused prompt for the Action Items page. */
function buildActionItemsPrompt(data: Record<string, unknown>): string {
  const {
    criticalCount,
    warningCount,
    onTrackCount,
    revenueAtRisk,
    totalCount,
    groupBy,
    criticalItems,
  } = data;

  let prompt = `Here is the current action items data for active projects, grouped by ${groupBy || "Client"}:\n\n`;
  prompt += `Total items: ${totalCount}\n`;
  prompt += `Critical (pace < 95%): ${criticalCount} items\n`;
  prompt += `Warning (pace 95-97%): ${warningCount} items\n`;
  prompt += `On Track (pace 97%+): ${onTrackCount} items\n`;
  prompt += `Revenue at risk (critical + warning): $${Number(revenueAtRisk).toLocaleString()}\n\n`;

  if (
    Array.isArray(criticalItems) &&
    criticalItems.length > 0
  ) {
    prompt += "Items needing attention:\n";
    for (const item of criticalItems.slice(0, 8)) {
      const i = item as Record<string, unknown>;
      prompt += `- ${i.name}: pace ${Number(i.pace_pct).toFixed(1)}%, coverage ${Number(i.coverage_pct).toFixed(1)}%, $${Number(i.revenue_remaining).toLocaleString()} revenue remaining, ${i.days_remaining} days left\n`;
    }
    prompt += "\n";
  }

  prompt +=
    "Provide a brief summary and key bullet points about what needs attention and any patterns you notice.";

  return prompt;
}
