import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const url = `https://${slug}.kowon.ng`;
  const base: Metadata = { robots: { index: false, follow: false } };
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!endpoint || !key) return base;

  const client = createClient(endpoint, key, { auth: { persistSession: false } });
  const { data: profile } = await client.from("public_profiles")
    .select("company_name,full_name,bio,location,skill_category,avatar_url,storefront_published")
    .eq("slug", slug).maybeSingle();
  if (!profile?.storefront_published) return base;

  const name = profile.company_name || profile.full_name;
  const description = (profile.bio || `${name} offers ${profile.skill_category || "local products and services"}${profile.location ? ` in ${profile.location}` : ""}.`).slice(0, 160);
  return {
    title: `${name} | Kowon`, description,
    alternates: { canonical: url },
    openGraph: { title: name, description, url, images: profile.avatar_url ? [profile.avatar_url] : undefined },
    robots: { index: true, follow: true },
  };
}

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return children;
}
