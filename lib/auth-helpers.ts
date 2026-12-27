import { supabase, syncAuthCookie } from "@/components/supabase-client";
import type { Profile, UserRole } from "@/lib/types";

export function getGoogleOAuthRedirectUrl(): string {
  return typeof window !== "undefined"
    ? `${window.location.origin}/auth/callback`
    : "https://app.kowon.ng/auth/callback";
}

const POST_AUTH_REDIRECT_KEY = "kowon_post_auth_redirect";

export interface AuthUserLike {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, any>;
}

export function normalizeRole(role?: string | null): UserRole {
  if (
    role === "customer" ||
    role === "business" ||
    role === "talent" ||
    role === "admin" ||
    role === "student" ||
    role === "client"
  ) {
    return role;
  }
  return "customer";
}

export function isProviderRole(role?: string | null): boolean {
  return role === "business" || role === "talent" || role === "student";
}

export function isBusinessRole(role?: string | null): boolean {
  return role === "business" || role === "client";
}

export function isTalentRole(role?: string | null): boolean {
  return role === "talent" || role === "student";
}

export function isCustomerRole(role?: string | null): boolean {
  return role === "customer" || role === "client";
}

export function getDashboardPath(role?: string | null): string {
  if (role === "admin") return "/admin";
  if (role === "business" || role === "talent" || role === "student") {
    return "/dashboard/artisan";
  }
  return "/dashboard/client";
}

export function getStorefrontPath(profile?: Pick<Profile, "id" | "slug"> | null, fallbackId?: string): string {
  if (profile?.slug) return `/s/${encodeURIComponent(profile.slug)}`;
  const id = profile?.id || fallbackId;
  return id ? `/profile/${id}` : "/marketplace";
}

export function slugifyHandle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function formatWhatsAppUrl(phone: string, text?: string): string | null {
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0") && digits.length === 11 ? `234${digits.slice(1)}` : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${normalized}${query}`;
}

export function getSafeRedirect(redirectParam: string | null): string | null {
  if (!redirectParam) return null;
  if (!redirectParam.startsWith("/") || redirectParam.startsWith("//")) return null;
  return redirectParam;
}

/**
 * Fetches approved public profile rows from the `public_profiles` view
 * (never querying private columns from `public.profiles` for other users).
 */
export async function fetchPublicProfilesMap(
  ids: Array<string | null | undefined>
): Promise<Record<string, Profile>> {
  const uniqueIds = Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
  if (uniqueIds.length === 0) return {};

  const { data } = await supabase
    .from("public_profiles")
    .select("*")
    .in("id", uniqueIds);

  const map: Record<string, Profile> = {};
  for (const row of (data || []) as Profile[]) {
    map[row.id] = row;
  }
  return map;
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
    role?: UserRole;
    full_name?: string;
    school?: string | null;
    skill_category?: string | null;
    company_name?: string | null;
    location?: string | null;
    slug?: string | null;
  }
): Promise<Profile | null> {
  syncAuthCookie(true);

  const meta = user.user_metadata || {};
  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const resolvedRole: UserRole =
    overrides?.role ||
    normalizeRole((existing?.role as string | undefined) || (meta.role as string | undefined));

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

  const baseName = overrides?.company_name || resolvedName || "";
  const suggestedSlug = overrides?.slug ?? (baseName ? `${slugifyHandle(baseName)}-${user.id.slice(0, 4)}` : null);

  const payload = {
    id: user.id,
    email: user.email ?? null,
    full_name: resolvedName,
    role: resolvedRole,
    slug: suggestedSlug,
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
