import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function requireAuthenticatedUser(request: Request) {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const supabaseKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (!supabaseUrl || !supabaseKey) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Supabase environment is not configured on the server." },
        { status: 500 }
      ),
    };
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Please sign in to use AI product tools." },
        { status: 401 }
      ),
    };
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Your session expired. Please sign in again." },
        { status: 401 }
      ),
    };
  }

  return { user, errorResponse: null };
}

export function parseImageDataUrl(dataUrl: unknown): {
  mimeType: string;
  base64: string;
  buffer: Buffer;
} | null {
  if (typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;

  const mimeType = match[1];
  const base64 = match[2];
  if (!ALLOWED_MIME_TYPES.has(mimeType)) return null;

  const buffer = Buffer.from(base64, "base64");
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_IMAGE_BYTES) {
    return null;
  }

  return { mimeType, base64, buffer };
}
