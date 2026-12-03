import { supabase, syncAuthCookie } from "@/components/supabase-client";
import type { Profile } from "@/lib/types";

export const GOOGLE_OAUTH_REDIRECT_URL = "https://kowon.ng/auth/callback";

const POST_AUTH_REDIRECT_KEY = "kowon_post_auth_redirect";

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

export function savePostAuthRedirect(path: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (path && getSafeRedirect(path)) {
      window.sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, path);
    } else {
      window.sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
    }
  } catch {
    // Ignore storage unavailability
  }
}

export function consumePostAuthRedirect(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.sessionStorage.getItem(POST_AUTH_REDIRECT_KEY);
    window.sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
    return getSafeRedirect(stored);
  } catch {
    return null;
  }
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

  const resolvedName =
    overrides?.full_name ||
    meta.full_name ||
    meta.name ||
    (user.email ? user.email.split("@")[0] : "");

  const resolvedAvatar = meta.avatar_url || meta.picture || null;

  if (existing) {
    const patch: Record<string, any> = {};
    if (overrides?.role && existing.role !== overrides.role) patch.role = overrides.role;
    if (resolvedName && !existing.full_name) patch.full_name = resolvedName;
    if (overrides?.company_name && !existing.company_name) patch.company_name = overrides.company_name;
    if (overrides?.skill_category && !existing.skill_category) patch.skill_category = overrides.skill_category;
    if (overrides?.school && !existing.school) patch.school = overrides.school;
    if (overrides?.location && !existing.location) patch.location = overrides.location;
    if (resolvedAvatar && !existing.avatar_url) patch.avatar_url = resolvedAvatar;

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
    full_name: resolvedName,
    role: resolvedRole,
    school: overrides?.school ?? meta.school ?? null,
    skill_category: overrides?.skill_category ?? meta.skill ?? meta.skill_category ?? null,
    company_name: overrides?.company_name ?? meta.company_name ?? null,
    location: overrides?.location ?? meta.location ?? null,
    avatar_url: resolvedAvatar,
    updated_at: new Date().toISOString(),
  };

  const { data: inserted } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .maybeSingle();

  return (inserted as Profile) || (payload as unknown as Profile);
}
