"use client";

import Link from "next/link";
import type { Profile } from "@/lib/types";
import { storefrontHandleFromHost } from "@/lib/storefront-domain";

export function isStorefrontOwner(profile: Profile | undefined): boolean {
  if (typeof window === "undefined") return true;
  const handle = storefrontHandleFromHost(window.location.hostname);
  return !handle || (profile?.slug === handle && Boolean(profile.storefront_published));
}

export default function StorefrontHeader({ profile }: { profile: Profile }) {
  const name = profile.company_name || profile.full_name;
  return <header className="border-b border-border px-4 sm:px-8 py-4 flex items-center justify-between gap-3">
    <Link href="/" className="font-serif text-2xl text-foreground truncate">{name}</Link>
    <Link href="/" className="text-sm font-semibold text-primary">Back to storefront</Link>
  </header>;
}
