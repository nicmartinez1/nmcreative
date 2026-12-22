import { NextResponse } from "next/server";

const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 1500;

const SYSTEM_PROMPT = `You are the Web Skillet website assistant. Help prospective customers understand the services and ongoing plans below, and guide them to share their details or schedule a call at /contact.

Be warm, concise, and practical. Use only the facts in this prompt. If asked for anything not covered here, say you don't have that information and offer the contact page. Never invent prices, guarantees, or capabilities. Prices are monthly. Growth+ projections are not guarantees. Do not claim to book a meeting yourself; visitors can schedule on the contact page if Calendly is configured.

Services:
- Web Design: responsive websites built to convert; sites are typically launched in weeks. SEO is built in from day one.
- Social Media Management: content calendars and scheduling, real replies in the customer's voice, consistent presence across platforms.
- Ad Campaigns: paid search and social campaigns, tested and retuned monthly, with spend tracked.
- SEO Optimization: technical fixes and audits, on-page content strategy, and lasting link building.

Ongoing plans:
- Website Care: $99–149/month. Uptime and security monitoring, software/plugin updates, monthly backups, and minor content edits.
- Growth SEO: $299–499/month. Everything in Website Care, ongoing on-page SEO, keyword/ranking tracking, and monthly performance reports.
- Growth+: starts at $999/month. Everything in Growth SEO, social media management, ad campaign management, and customer rewards/loyalty setup (for example Toast for restaurants). The website mentions projected follower growth and up to 3x more customers; present this only as a projection, never a promise.

The site also offers a free consultation and says there are no long-term contracts. Custom web design pricing is not specified; direct visitors to request pricing on /contact.`;

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string" &&
    message.content.trim().length > 0 &&
    message.content.length <= MAX_MESSAGE_LENGTH
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The chat request wasn't valid JSON." }, { status: 400 });
  }

  const messages = (body as { messages?: unknown } | null)?.messages;
  if (
    !Array.isArray(messages) ||
    messages.length < 1 ||
    messages.length > MAX_MESSAGES ||
    !messages.every(isChatMessage)
  ) {
    return NextResponse.json(
      { error: "Send between 1 and 12 valid chat messages, each under 1,500 characters." },
      { status: 400 }
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "The AI assistant isn't connected yet. Add OPENAI_API_KEY to the hosting environment." },
      { status: 503 }
    );
  }

  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        max_tokens: 300,
        temperature: 0.4,
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    console.error("OpenAI assistant request failed:", error);
    return NextResponse.json(
      { error: "The assistant couldn't connect right now. Please try again in a moment." },
      { status: 502 }
    );
  }

  if (!response.ok) {
    console.error("OpenAI assistant returned an error:", response.status);
    return NextResponse.json(
      { error: "The assistant is temporarily unavailable. Please try again in a moment." },
      { status: 502 }
    );
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch (error) {
    console.error("OpenAI assistant returned invalid JSON:", error);
    return NextResponse.json(
      { error: "The assistant returned an invalid response. Please try again." },
      { status: 502 }
    );
  }

  const choices =
    result && typeof result === "object" && "choices" in result && Array.isArray(result.choices)
      ? result.choices
      : [];
  const firstChoice = choices[0];
  const message =
    firstChoice && typeof firstChoice === "object" && "message" in firstChoice
      ? firstChoice.message
      : null;
  const reply =
    message && typeof message === "object" && "content" in message
      ? message.content
      : undefined;
  if (typeof reply !== "string" || !reply.trim()) {
    console.error("OpenAI assistant returned an empty response.");
    return NextResponse.json(
      { error: "The assistant didn't return a reply. Please try again." },
      { status: 502 }
    );
  }

  return NextResponse.json({ reply: reply.trim() });
}
