import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/server-ai-auth";

export async function POST(request: Request) {
  const { errorResponse } = await requireAuthenticatedUser(request);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 100) : "";
  const description = typeof body?.description === "string" ? body.description.trim().slice(0, 500) : "";
  const category = typeof body?.category === "string" ? body.category.trim().slice(0, 80) : "";
  const location = typeof body?.location === "string" ? body.location.trim().slice(0, 100) : "";
  if (!name || !description) return NextResponse.json({ error: "Add your business name and a few words about your work first." }, { status: 400 });

  const prompt = `Improve this business owner's description for a public African marketplace storefront. Return only one clear, warm paragraph under 450 characters. Use simple English. Keep the owner's voice and all factual details. Do not invent experience, credentials, services, guarantees, or location. Business: ${name}. Category: ${category || "unspecified"}. Location: ${location || "unspecified"}. Owner's words: ${description}`;
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openaiKey) {
    return NextResponse.json(
      { error: "AI suggestions are not configured on this server yet. You can still edit and save your description." },
      { status: 503 }
    );
  }

  if (geminiKey) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4, maxOutputTokens: 180 } }),
      });
      const data = res.ok ? await res.json() : null;
      const draft = data?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("").trim();
      if (draft) return NextResponse.json({ draft: draft.slice(0, 500) });
    } catch { /* Try the next configured provider. */ }
  }

  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "user", content: prompt }], temperature: 0.4, max_tokens: 180 }),
      });
      const data = res.ok ? await res.json() : null;
      const draft = data?.choices?.[0]?.message?.content?.trim();
      if (draft) return NextResponse.json({ draft: draft.slice(0, 500) });
    } catch { /* Return a useful error below. */ }
  }

  return NextResponse.json({ error: "AI writing is unavailable right now. You can still edit and save your description yourself." }, { status: 503 });
}
