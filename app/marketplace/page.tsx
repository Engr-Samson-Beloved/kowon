import { redirect } from "next/navigation";
import { discoveryUrl, readDiscoveryQuery } from "@/lib/discovery-search";

/** Preserve old bookmarks and category links, with one marketplace experience. */
export default async function MarketplacePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") params.set(key, value);
  }
  redirect(discoveryUrl(readDiscoveryQuery(params)));
}
