"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { House, ShoppingBag, Wrench } from "lucide-react";
import { DiscoveryCard } from "@/components/discovery/cards";
import QuickCreateButton from "@/components/quick-create-button";
import SavedBookmarkIcon from "@/components/discovery/saved-bookmark-icon";
import { useDiscoveryBookmarks } from "@/components/discovery/use-discovery-bookmarks";
import discoveryStyles from "@/app/discover/discover.module.css";
import { loadDiscoveryPage } from "@/lib/discovery-data";
import type { DiscoveryDocument } from "@/lib/discovery-search";
import { DiscoveryDetailContext } from "./detail-context";
import styles from "./detail-panel.module.css";

function preferredKinds(pathname: string): DiscoveryDocument["kind"][] {
  if (pathname.startsWith("/product/")) return ["Products", "Businesses", "Talent", "Services"];
  if (pathname.startsWith("/gig/")) return ["Services", "Talent", "Businesses", "Products"];
  if (pathname.startsWith("/project/")) return ["Jobs", "Talent", "Businesses", "Services"];
  return ["Products", "Services", "Businesses", "Talent", "Jobs"];
}

function RelatedDiscoveries({ pathname }: { pathname: string }) {
  const [result, setResult] = useState<{ pathname: string; items: DiscoveryDocument[] } | null>(null);
  const { saved, toggleSave } = useDiscoveryBookmarks();
  const loading = result?.pathname !== pathname;
  const items = loading ? [] : result.items;

  useEffect(() => {
    const controller = new AbortController();
    void loadDiscoveryPage(0, controller.signal).then(({ documents }) => {
      if (controller.signal.aborted) return;
      const kinds = preferredKinds(pathname);
      const candidates = kinds.flatMap(kind => documents.filter(item => item.kind === kind && item.href !== pathname));
      const unique = [...new Map(candidates.map(item => [item.id, item])).values()];
      setResult({ pathname, items: unique.slice(0, 8) });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ pathname, items: [] });
    });
    return () => controller.abort();
  }, [pathname]);

  if (!loading && items.length === 0) return null;
  return <section className={styles.related} aria-labelledby="related-discoveries-title">
    <div className={styles.relatedHeading}>
      <div><span>Keep looking around</span><h2 id="related-discoveries-title">More to explore</h2></div>
      <Link href="/discover">See everything</Link>
    </div>
    <p className={styles.relatedIntro}>Explore more products, services, and local sellers without leaving Kowon.</p>
    <div className={styles.relatedGrid} aria-busy={loading}>
      {items.map(item => <DiscoveryCard key={item.id} item={item} saved={saved.includes(item.id)} onSave={toggleSave}/>) }
      {loading && Array.from({ length: 4 }, (_, index) => <div className={styles.relatedSkeleton} key={index} aria-hidden="true" />)}
    </div>
  </section>;
}

function MarketplaceMobileNav({ savedCount, savedPulse }: { savedCount: number; savedPulse: boolean }) {
  return <nav className={`${discoveryStyles.mobileBottomNav} ${styles.mobileNav}`} aria-label="Marketplace navigation">
    <Link href="/discover"><House size={21}/><span>Home</span></Link>
    <Link href="/discover?view=Services"><Wrench size={20}/><span>Services</span></Link>
    <QuickCreateButton className={discoveryStyles.addNav} iconSize={28}/>
    <Link href="/discover?view=Products"><ShoppingBag size={20}/><span>Products</span></Link>
    <Link href="/discover?saved=1" aria-label={`Saved items${savedCount ? `, ${savedCount}` : ""}`}><SavedBookmarkIcon count={savedCount} pulse={savedPulse} size={20}/><span>Saved</span></Link>
  </nav>;
}

export default function DetailPanel({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { saved, justSaved } = useDiscoveryBookmarks();
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") router.back(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [router]);
  return <div className={styles.page}>
    <div className={styles.content}><DiscoveryDetailContext.Provider value>{children}</DiscoveryDetailContext.Provider></div>
    <RelatedDiscoveries pathname={pathname}/>
    <MarketplaceMobileNav savedCount={saved.length} savedPulse={justSaved}/>
  </div>;
}
