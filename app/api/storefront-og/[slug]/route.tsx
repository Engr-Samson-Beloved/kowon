import { ImageResponse } from "next/og";
import { getPublicStorefront } from "@/lib/public-storefront";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const storefront = await getPublicStorefront(slug);
  if (!storefront) return new Response("Not found", { status: 404 });
  const { profile, products, gigs } = storefront;
  const name = profile.company_name || profile.full_name || "Local business";
  const category = profile.skill_category || products[0]?.category || gigs[0]?.category || "Local business";
  const location = profile.location || "Africa";
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 70, background: "#f3ead9", color: "#272d25", fontFamily: "Georgia, serif", borderTop: "18px solid #a63e26" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#a63e26" }}><span>{category}</span><span>{location}</span></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 25 }}><span style={{ fontSize: name.length > 30 ? 66 : 84, lineHeight: 1.05 }}>{name}</span><span style={{ fontSize: 28, color: "#625d4d" }}>Discover our work, products and services.</span></div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 25, borderTop: "2px solid #d5c9ad", paddingTop: 25 }}><span>Independent work, made visible.</span><span style={{ color: "#a63e26", fontWeight: 700 }}>KÓ WON ✳</span></div>
    </div>,
    { width: 1200, height: 630 },
  );
}
