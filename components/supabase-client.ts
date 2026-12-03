import { createClient } from "@supabase/supabase-js";

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
const supabaseKey = (
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ""
).trim();

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing Supabase configuration. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY)."
  );
}

export function syncAuthCookie(isAuthenticated: boolean): void {
  if (typeof document === "undefined") return;
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  if (isAuthenticated) {
    document.cookie = `kowon-auth=1; path=/; max-age=604800; SameSite=Lax${secure}`;
  } else {
    document.cookie = `kowon-auth=; path=/; max-age=0; SameSite=Lax${secure}`;
  }
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    flowType: "pkce",
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

if (typeof window !== "undefined") {
  void supabase.auth.getSession().then(({ data }) => {
    syncAuthCookie(Boolean(data.session));
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    syncAuthCookie(Boolean(session));
  });
}
