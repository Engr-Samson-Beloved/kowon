import type { Metadata } from "next";
import { getPublicStorefront } from "@/lib/public-storefront";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const url = `https://${slug}.kowon.ng`;
  const base: Metadata = { robots: { index: false, follow: false } };
  const storefront = await getPublicStorefront(slug);
  if (!storefront) return base;
  const { profile, products, gigs } = storefront;

  const name = profile.company_name || profile.full_name;
  const category = profile.skill_category || products[0]?.category || gigs[0]?.category || "Local business";
  const description = (profile.bio || `${name} offers ${category.toLowerCase()}${profile.location ? ` in ${profile.location}` : " across Nigeria"}. View products, services, and contact details on KÓ WON.`)
    .replace(/\s+/g, " ").trim().slice(0, 160);
  const images = [...new Set([
    ...((profile.gallery_urls || []).filter(Boolean)),
    ...products.map((product) => product.image_url).filter((image): image is string => Boolean(image)),
    profile.avatar_url,
  ].filter((image): image is string => Boolean(image)))].slice(0, 4);
  const ogImages = images.length ? images.map((image) => ({ url: image, alt: `${name} products and work` })) : [{ url: `https://kowon.ng/api/storefront-og/${encodeURIComponent(slug)}`, width: 1200, height: 630, alt: `${name} storefront` }];
  return {
    title: `${name}${profile.location ? ` in ${profile.location}` : ""} | Products & Services | KÓ WON`,
    description,
    keywords: [name, category, profile.location, "Nigeria", "African business", "local products", "local services"]
      .filter((value): value is string => Boolean(value)),
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "KÓ WON",
      title: `${name} | KÓ WON storefront`,
      description,
      url,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} | KÓ WON storefront`,
      description,
      images: [ogImages[0].url],
    },
    robots: { index: true, follow: true },
  };
}

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return children;
}
