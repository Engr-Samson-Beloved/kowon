import { NextResponse } from "next/server";
import { parseImageDataUrl, requireAuthenticatedUser } from "@/lib/server-ai-auth";

type Tone = "professional" | "warm" | "concise";

interface DescribeRequest {
  title?: string;
  category?: string;
  price?: string | number;
  variants?: string;
  deliveryMode?: string;
  tone?: Tone;
  notes?: string;
  imageDataUrl?: string | null;
}

function buildDeliveryText(mode?: string): string {
  if (mode === "pickup") return "Available for customer pickup.";
  if (mode === "delivery") return "Available for convenient local delivery.";
  return "Available for both pickup and local delivery.";
}

function buildSmartTemplate(body: DescribeRequest): string {
  const title = (body.title || "Product").trim();
  const category = (body.category || "Quality Goods").trim();
  const variants = (body.variants || "").trim();
  const notes = (body.notes || "").trim();
  const tone = body.tone || "professional";
  const deliveryLine = buildDeliveryText(body.deliveryMode);

  if (tone === "concise") {
    return [
      `${title} — curated under ${category}.`,
      notes ? notes : "Crafted and inspected for everyday reliability and clean presentation.",
      variants ? `Available options: ${variants}.` : null,
      deliveryLine,
    ]
      .filter(Boolean)
      .join(" ");
  }

  if (tone === "warm") {
    return [
      `Meet our ${title}, thoughtfully prepared for customers who appreciate reliable ${category.toLowerCase()} quality.`,
      notes
        ? notes
        : "Designed to deliver strong everyday value with careful attention to finish and presentation.",
      variants ? `Choose from available options: ${variants}.` : null,
      `${deliveryLine} Send a direct enquiry anytime if you have questions about sizing, colours, or bulk orders.`,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  return [
    `${title} (${category}) offers dependable quality tailored for everyday use.`,
    notes
      ? notes
      : "Prepared with attention to detail so what arrives matches what you see on KÓ WON.",
    variants ? `Options / Variants: ${variants}.` : null,
    `Fulfilment: ${deliveryLine} Message the seller directly on KÓ WON to confirm availability or delivery arrangements.`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function buildPrompt(body: DescribeRequest): string {
  const toneInstruction =
    body.tone === "concise"
      ? "Keep it concise (2–3 crisp sentences, around 45–75 words)."
      : body.tone === "warm"
        ? "Write in a warm, welcoming Nigerian/African local commerce tone (70–120 words)."
        : "Write in a clean, trustworthy, professional e-commerce tone (70–120 words).";

  return [
    "You write accurate, appealing product descriptions for sellers on KÓ WON (kowon.ng), a Nigerian & African local commerce marketplace.",
    toneInstruction,
    "Rules:",
    "- Use plain, scannable prose (short paragraphs or 2–3 clean lines). No markdown headers or spammy emojis.",
    "- If an image is provided, mention visible qualities (colour, texture, style, presentation) honestly.",
    "- STRICTLY never invent certifications, brand names, materials, warranties, exact dimensions, or prices not provided below or clearly visible.",
    "",
    `Product name: ${(body.title || "").trim() || "(See product photo)"}`,
    `Category: ${(body.category || "General").trim()}`,
    body.variants ? `Variants/Options: ${body.variants}` : null,
    body.deliveryMode ? `Fulfilment: ${buildDeliveryText(body.deliveryMode)}` : null,
    body.notes ? `Seller notes & highlights: ${body.notes}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuthenticatedUser(request);
  if (errorResponse) return errorResponse;

  let body: DescribeRequest;
  try {
    body = (await request.json()) as DescribeRequest;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const cleanTitle = (body.title || "").trim().slice(0, 150);
  const parsedImage = body.imageDataUrl ? parseImageDataUrl(body.imageDataUrl) : null;

  if (!cleanTitle && !parsedImage) {
    return NextResponse.json(
      { error: "Enter a product name or upload a product photo first." },
      { status: 400 }
    );
  }

  const prompt = buildPrompt({ ...body, title: cleanTitle });
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  const openaiKey = (process.env.OPENAI_API_KEY || "").trim();

  if (geminiKey) {
    try {
      const parts: Array<Record<string, unknown>> = [{ text: prompt }];
      if (parsedImage) {
        parts.push({
          inline_data: {
            mime_type: parsedImage.mimeType,
            data: parsedImage.base64,
          },
        });
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: { temperature: 0.6, maxOutputTokens: 350 },
          }),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join("")
          .trim();
        if (text) {
          return NextResponse.json({ description: text, provider: "gemini" });
        }
      }
    } catch {
      // Fall through to OpenAI or smart template fallback
    }
  }

  if (openaiKey) {
    try {
      const content: Array<Record<string, unknown>> = [{ type: "text", text: prompt }];
      if (parsedImage && body.imageDataUrl) {
        content.push({
          type: "image_url",
          image_url: { url: body.imageDataUrl },
        });
      }

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content }],
          temperature: 0.6,
          max_tokens: 350,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content?.trim();
        if (text) {
          return NextResponse.json({ description: text, provider: "openai" });
        }
      }
    } catch {
      // Fall through to smart template fallback
    }
  }

  return NextResponse.json({
    description: buildSmartTemplate({ ...body, title: cleanTitle }),
    provider: "smart_template",
    notice:
      "Draft created using KÓ WON smart template. Add GEMINI_API_KEY or OPENAI_API_KEY in .env.local for multimodal AI copywriting.",
  });
}
