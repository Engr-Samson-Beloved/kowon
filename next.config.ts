import type { NextConfig } from "next";

const supabaseImageHostname = (() => {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!value) return undefined;

  try {
    return new URL(value).hostname;
  } catch {
    return undefined;
  }
})();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseImageHostname
      ? [{ protocol: "https", hostname: supabaseImageHostname, pathname: "/storage/v1/object/public/**" }]
      : [],
    qualities: [60, 75],
    formats: ["image/webp"],
  },
};

export default nextConfig;
