import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://kowon.ng";

  const pages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/discover`, changeFrequency: "daily", priority: 0.9 },
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/marketplace`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/businesses`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!endpoint || !key) return pages;
  const client = createClient(endpoint, key, { auth: { persistSession: false } });
  for (let offset = 0; offset < 45000; offset += 1000) {
    const { data, error } = await client.from("public_profiles")
      .select("slug,updated_at,avatar_url,gallery_urls")
      .eq("storefront_published", true)
      .not("slug", "is", null)
      .order("id")
      .range(offset, offset + 999);
    if (error || !data?.length) break;
    for (const profile of data) {
      const images = [...new Set([
        ...(profile.gallery_urls || []),
        profile.avatar_url,
      ].filter((image): image is string => Boolean(image)))];
      pages.push({
        url: `https://${profile.slug}.kowon.ng`,
        lastModified: profile.updated_at ? new Date(profile.updated_at) : new Date(),
        changeFrequency: "weekly",
        priority: 0.7,
        ...(images.length ? { images } : {}),
      });
    }
    if (data.length < 1000) break;
  }
  return pages;
}
