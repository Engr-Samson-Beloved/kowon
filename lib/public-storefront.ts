import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import type { Gig, Product, Profile } from "@/lib/types";

export type PublicStorefrontData = {
  profile: Profile;
  gigs: Gig[];
  products: Product[];
};

export const getPublicStorefront = cache(async (slug: string): Promise<PublicStorefrontData | null> => {
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!endpoint || !key) return null;

  const client = createClient(endpoint, key, { auth: { persistSession: false } });
  const { data: rawProfile, error } = await client
    .from("public_profiles")
    .select("*")
    .eq("slug", slug)
    .eq("storefront_published", true)
    .maybeSingle();

  if (error || !rawProfile) return null;
  const profile = rawProfile as Profile;

  if (profile.role !== "business" && profile.role !== "talent" && profile.role !== "student") {
    return { profile, gigs: [], products: [] };
  }

  const [gigsResult, productsResult] = await Promise.all([
    client.from("gigs").select("*").eq("artisan_id", profile.id).eq("is_active", true)
      .neq("status", "draft").neq("status", "archived").order("created_at", { ascending: false }),
    client.from("products").select("*").eq("artisan_id", profile.id).eq("is_active", true)
      .neq("status", "draft").neq("status", "archived").order("created_at", { ascending: false }),
  ]);

  return {
    profile,
    gigs: (gigsResult.data || []) as Gig[],
    products: (productsResult.data || []) as Product[],
  };
});
