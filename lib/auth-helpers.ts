import { supabase } from "@/components/supabase-client";
import { syncAuthCookie } from "@/lib/local-demo-client";
import type { Profile } from "@/lib/types";

export interface AuthUserLike {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, any>;
}

export function getDashboardPath(role?: string | null): string {
  return role === "client" ? "/dashboard/client" : "/dashboard/artisan";
}

export function getSafeRedirect(redirectParam: string | null): string | null {
  if (!redirectParam) return null;
  if (!redirectParam.startsWith("/") || redirectParam.startsWith("//")) return null;
  return redirectParam;
}

/**
 * Ensures the signed-in user has a row in `public.profiles`
 * and synchronizes the middleware auth cookie.
 */
export async function ensureUserProfile(
  user: AuthUserLike,
  overrides?: {
    role?: "student" | "client";
    full_name?: string;
    school?: string | null;
    skill_category?: string | null;
    company_name?: string | null;
    location?: string | null;
  }
): Promise<Profile | null> {
  syncAuthCookie(true);

  const meta = user.user_metadata || {};
  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const resolvedRole: "student" | "client" =
    overrides?.role ||
    (existing?.role as "student" | "client" | undefined) ||
    (meta.role === "client" ? "client" : "student");

  if (existing) {
    const patch: Record<string, any> = {};
    if (overrides?.role && existing.role !== overrides.role) patch.role = overrides.role;
    if (overrides?.full_name && !existing.full_name) patch.full_name = overrides.full_name;
    if (overrides?.company_name && !existing.company_name) patch.company_name = overrides.company_name;
    if (overrides?.skill_category && !existing.skill_category) patch.skill_category = overrides.skill_category;
    if (overrides?.school && !existing.school) patch.school = overrides.school;
    if (overrides?.location && !existing.location) patch.location = overrides.location;

    if (Object.keys(patch).length > 0) {
      patch.updated_at = new Date().toISOString();
      const { data: updated } = await supabase
        .from("profiles")
        .update(patch)
        .eq("id", user.id)
        .select("*")
        .maybeSingle();
      return (updated as Profile) || (existing as Profile);
    }
    return existing as Profile;
  }

  const payload = {
    id: user.id,
    email: user.email ?? null,
    full_name: overrides?.full_name ?? meta.full_name ?? meta.name ?? "",
    role: resolvedRole,
    school: overrides?.school ?? meta.school ?? null,
    skill_category: overrides?.skill_category ?? meta.skill ?? meta.skill_category ?? null,
    company_name: overrides?.company_name ?? meta.company_name ?? null,
    location: overrides?.location ?? meta.location ?? null,
    avatar_url: meta.avatar_url ?? meta.picture ?? null,
    updated_at: new Date().toISOString(),
  };

  const { data: inserted } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .maybeSingle();

  return (inserted as Profile) || (payload as unknown as Profile);
}
