import { createClient } from "@supabase/supabase-js";
import { createLocalDemoClient, syncAuthCookie } from "@/lib/local-demo-client";

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
const supabaseAnonKey = (
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ""
).trim();

const isPlaceholderUrl =
  !supabaseUrl ||
  supabaseUrl.includes("your-project-id") ||
  supabaseUrl.includes("placeholder");

const isPlaceholderKey =
  !supabaseAnonKey ||
  supabaseAnonKey.includes("your-anon-key") ||
  supabaseAnonKey.includes("placeholder");

export const isDemoAuthMode = isPlaceholderUrl || isPlaceholderKey;

function createConfiguredClient() {
  if (isDemoAuthMode) {
    return createLocalDemoClient() as unknown as ReturnType<typeof createClient>;
  }

  const client = createClient(supabaseUrl, supabaseAnonKey);

  if (typeof window !== "undefined") {
    void client.auth.getSession().then(({ data }) => {
      syncAuthCookie(Boolean(data.session));
    });
    client.auth.onAuthStateChange((_event, session) => {
      syncAuthCookie(Boolean(session));
    });
  }

  return client;
}

// Reusable Supabase client instance (falls back to local browser demo client when env keys are placeholders)
export const supabase = createConfiguredClient();
