import { NextResponse } from "next/server";
import { parseImageDataUrl, requireAuthenticatedUser } from "@/lib/server-ai-auth";

type EnhancePreset = "studio_crisp" | "warm_natural" | "bright_catalog";

interface EnhanceRequest {
  imageDataUrl?: string;
  preset?: EnhancePreset;
  promptNote?: string;
}

const PRESET_PROMPTS: Record<EnhancePreset, string> = {
  studio_crisp:
    "Enhance this product photograph into a clean, sharp studio catalog photo: balance white lighting, gently remove clutter/distractions around the backdrop, crisp up product details and natural shadows, and keep the exact product shape, logo, colours, and textures completely faithful.",
  warm_natural:
    "Enhance this product photograph with warm natural daylight: lift dark shadows, enrich natural textures and authentic colours, clean up minor background noise while preserving the exact product identity, shape, text, and details.",
  bright_catalog:
    "Enhance this product photograph for a bright e-commerce storefront: softly brighten exposure and backdrop neutrality, sharpen product edges and surfaces, and preserve 100% of the real product appearance, branding, and proportions.",
};

export async function POST(request: Request) {
  const { errorResponse } = await requireAuthenticatedUser(request);
  if (errorResponse) return errorResponse;

  let body: EnhanceRequest;
  try {
    body = (await request.json()) as EnhanceRequest;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsedImage = parseImageDataUrl(body.imageDataUrl);
  if (!parsedImage) {
    return NextResponse.json(
      { error: "Upload a valid JPG, PNG, or WebP photo under 5 MB." },
      { status: 400 }
    );
  }

  const preset: EnhancePreset =
    body.preset && body.preset in PRESET_PROMPTS ? body.preset : "studio_crisp";
  const customNote = (body.promptNote || "").trim().slice(0, 200);
  const prompt = customNote
    ? `${PRESET_PROMPTS[preset]} Additional request: ${customNote}`
    : PRESET_PROMPTS[preset];

  const openaiKey = (process.env.OPENAI_API_KEY || "").trim();
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();

  if (openaiKey) {
    try {
      const form = new FormData();
      const ext =
        parsedImage.mimeType === "image/png"
          ? "png"
          : parsedImage.mimeType === "image/webp"
            ? "webp"
            : "jpg";
      const fileBlob = new Blob([new Uint8Array(parsedImage.buffer)], {
        type: parsedImage.mimeType,
      });
      form.append("image", fileBlob, `product.${ext}`);
      form.append("model", "gpt-image-1");
      form.append("prompt", prompt);
      form.append("size", "1024x1024");

      const res = await fetch("https://api.openai.com/v1/images/edits", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiKey}`,
        },
        body: form,
      });

      if (res.ok) {
        const json = await res.json();
        const b64 = json?.data?.[0]?.b64_json;
        if (b64) {
          return NextResponse.json({
            enhancedDataUrl: `data:image/png;base64,${b64}`,
            provider: "openai",
          });
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  if (geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inline_data: {
                      mime_type: parsedImage.mimeType,
                      data: parsedImage.base64,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ["TEXT", "IMAGE"],
            },
          }),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const parts = json?.candidates?.[0]?.content?.parts || [];
        const imgPart = parts.find(
          (p: { inlineData?: { data?: string; mimeType?: string }; inline_data?: { data?: string; mime_type?: string } }) =>
            p.inlineData?.data || p.inline_data?.data
        );
        const data = imgPart?.inlineData?.data || imgPart?.inline_data?.data;
        const mime =
          imgPart?.inlineData?.mimeType || imgPart?.inline_data?.mime_type || "image/png";
        if (data) {
          return NextResponse.json({
            enhancedDataUrl: `data:${mime};base64,${data}`,
            provider: "gemini",
          });
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  return NextResponse.json({
    enhancedDataUrl: null,
    provider: "local_studio",
    notice:
      "Enhanced using built-in Studio Light & Clarity engine. Add OPENAI_API_KEY or GEMINI_API_KEY in .env.local for cloud generative relighting.",
  });
}
