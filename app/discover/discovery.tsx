"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ArrowUpRight, Search, MapPin, ChevronDown, SlidersHorizontal, Bookmark, X, RotateCw } from "lucide-react";
import Navbar from "@/components/navbar";
import { DiscoveryCard, CardSkeleton } from "@/components/discovery/cards";
import { loadDiscoveryPage } from "@/lib/discovery-data";
import { discoveryKinds, discoveryUrl, readDiscoveryQuery, searchDiscovery, type DiscoveryDocument, type DiscoveryQuery, type DiscoveryKind } from "@/lib/discovery-search";
import styles from "./discover.module.css";

const STORAGE_KEY = "kowon-discovery-bookmarks-v1";
const baseQuery: DiscoveryQuery = { text: "", kind: "All", location: "", category: "", maxPrice: "", delivery: "", savedOnly: false };
const promptSets: Record<DiscoveryKind, { label: string; kind: DiscoveryKind; text: string }[]> = {
  All: [{ label: "Something made for me", kind: "Products", text: "" }, { label: "A skilled hand nearby", kind: "Services", text: "" }, { label: "Talent for my next idea", kind: "Talent", text: "" }, { label: "My next opportunity", kind: "Jobs", text: "" }],
  Products: [{ label: "Fashion & crafts", kind: "Products", text: "fashion" }, { label: "See what’s in store", kind: "Products", text: "" }],
  Services: [{ label: "Photography", kind: "Services", text: "photography" }, { label: "Repairs", kind: "Services", text: "repair" }, { label: "Beauty & style", kind: "Services", text: "beauty" }],
  Talent: [{ label: "Web developers", kind: "Talent", text: "web" }, { label: "Designers", kind: "Talent", text: "design" }, { label: "Meet local talent", kind: "Talent", text: "" }],
  Businesses: [{ label: "Find local brands", kind: "Businesses", text: "" }, { label: "Fashion businesses", kind: "Businesses", text: "fashion" }],
  Jobs: [{ label: "Creative opportunities", kind: "Jobs", text: "creative" }, { label: "Website projects", kind: "Jobs", text: "website" }, { label: "All open jobs", kind: "Jobs", text: "" }],
  Portfolios: [{ label: "Visual media", kind: "Portfolios", text: "visual" }, { label: "Explore creative work", kind: "Portfolios", text: "" }],
};
function SearchHero({ query, onChange, locations }: { query: DiscoveryQuery; onChange: (change: Partial<DiscoveryQuery>) => void; locations: string[] }) {
  const [draft, setDraft] = useState(query.text);
  return <section className={styles.hero} aria-label="Search the Kowon community"><span className={styles.heroEyebrow}>LOCAL ROOTS. LIMITLESS POSSIBILITIES.</span><div className={styles.heroSun} aria-hidden="true">✳</div><h1>Good hands.<br/><em>Great things.</em></h1><p>Find your people. Discover their work.<br/>Bring your next good thing to life.</p>
    <form className={styles.searchForm} role="search" onSubmit={e => { e.preventDefault(); onChange({ text: draft.trim(), location: String(new FormData(e.currentTarget).get("location") || "").trim() }); }}><label htmlFor="discovery-search" className="sr-only">What are you looking for? Search products, services, talent and jobs</label><div className={styles.searchInput}><Search size={21} aria-hidden="true"/><input id="discovery-search" type="search" name="q" value={draft} onChange={e => setDraft(e.target.value)} placeholder="What do you have in mind?"/><button type="submit" aria-label="Search marketplace"><ArrowRight size={21}/></button></div><div className={styles.location}><MapPin size={15} aria-hidden="true"/><label htmlFor="discovery-location">Discover in</label><input id="discovery-location" name="location" list="discovery-locations" defaultValue={query.location} placeholder="Everywhere" onBlur={e => { if (e.target.value.trim() !== query.location) onChange({ location: e.target.value.trim(), text: draft.trim() }); }}/><datalist id="discovery-locations">{locations.map(l => <option key={l} value={l}/>)}</datalist><ChevronDown size={13} aria-hidden="true"/></div></form>
    <div className={styles.prompts} aria-label="Suggested searches">{promptSets[query.kind].map(p => <button key={p.label} onClick={() => onChange({ kind: p.kind, text: p.text, category: "", savedOnly: false })}>{p.label}<ArrowUpRight size={13}/></button>)}</div><span className={styles.heroFoot}>NIGERIAN ROOTS. AFRICAN AMBITION.</span>
  </section>;
}
function Feed() {
  const params = useSearchParams();
  const router = useRouter();
  const query = readDiscoveryQuery(new URLSearchParams(params.toString()));
  const [documents, setDocuments] = useState<DiscoveryDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [retry, setRetry] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [storageError, setStorageError] = useState("");
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { try { const data: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); if (active && Array.isArray(data)) setSaved(data.filter((v): v is string => typeof v === "string")); } catch { /* Bookmarks continue for this session when storage is unavailable. */ } });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void loadDiscoveryPage(page, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setDocuments(previous => { const merged = new Map((page === 0 ? [] : previous).map(d => [d.id, d])); result.documents.forEach(d => merged.set(d.id, d)); return [...merged.values()]; });
      setHasMore(result.hasMore); setError(result.partialError);
      if (result.hasMore && !result.partialError) setPage(current => current + 1);
      else setLoading(false);
    }).catch(() => { if (!controller.signal.aborted) { setError(true); setLoading(false); } });
    return () => controller.abort();
  }, [page, retry]);
  const update = (changes: Partial<DiscoveryQuery>) => router.push(discoveryUrl({ ...query, ...changes }), { scroll: false });
  const toggleSave = (id: string) => {
    const next = saved.includes(id) ? saved.filter(s => s !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setStorageError(""); } catch { setStorageError("Saved for this visit. Your browser couldn’t store bookmarks for next time."); }
  };
  const filtered = searchDiscovery(documents, query, saved);
  const locations = [...new Set(documents.map(d => d.location).filter((l): l is string => Boolean(l)))].sort();
  const categories = [...new Set(documents.map(d => d.category).filter(Boolean))].sort();
  const filtersActive = Boolean(query.text || query.location || query.category || query.maxPrice || query.delivery || query.savedOnly);
  return <div className={styles.page}><Navbar/><main id="discovery" className={styles.main}>
    <div className={styles.toolbar}><nav aria-label="Discovery categories">{discoveryKinds.map(kind => <Link key={kind} href={discoveryUrl({ ...query, kind })} aria-current={query.kind === kind ? "page" : undefined}>{kind === "All" ? "Discover" : kind}</Link>)}</nav><div className={styles.tools}><button onClick={() => update({ savedOnly: !query.savedOnly })} aria-pressed={query.savedOnly}><Bookmark size={16}/><span>Saved</span>{saved.length > 0 && <small>{saved.length}</small>}</button><button onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} aria-controls="discovery-filters"><SlidersHorizontal size={16}/><span>Filters</span></button></div></div>
    {filtersOpen && <section className={styles.filters} id="discovery-filters" aria-label="Filter discovery"><label>Category<select value={query.category} onChange={e => update({ category: e.target.value })}><option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label><label>Maximum price / budget (₦)<input type="number" min="0" value={query.maxPrice} placeholder="Any price" onChange={e => update({ maxPrice: e.target.value })}/></label><label>Delivery / service mode<select value={query.delivery} onChange={e => update({ delivery: e.target.value })}><option value="">Any mode</option><option value="online">Online</option><option value="in_person">In person</option><option value="home_service">Home service</option><option value="pickup">Product pickup</option><option value="delivery">Product delivery</option></select></label><button onClick={() => update(baseQuery)}>Reset all</button></section>}
    <div className={styles.feedLabel}><span>{query.savedOnly ? "Your saved discoveries" : query.text ? `Results for “${query.text}”` : "A world of good work, all around you."}</span><span role="status" aria-live="polite">{loading ? "Finding good things…" : `${filtered.length} discoveries loaded`}{query.location && ` · ${query.location}`}</span></div>
    {filtersActive && <div className={styles.activeFilters}>{[query.location, query.category, query.maxPrice && `Up to ₦${Number(query.maxPrice).toLocaleString("en-NG")}`, query.delivery, query.savedOnly && "Saved only"].filter(Boolean).map(v => <span key={String(v)}>{v}</span>)}<button onClick={() => update(baseQuery)}>Clear search & filters <X size={13}/></button></div>}
    {error && <div className={styles.notice} role="alert">Some listings couldn’t load. You can still explore available results. <button onClick={() => { setLoading(true); setRetry(r => r + 1); }}><RotateCw size={13}/>Try again</button></div>}
    {storageError && <p className={styles.notice} role="status">{storageError}</p>}
    <div className={`${styles.grid} ${filtered.length < 3 && !loading ? styles.sparse : ""}`} aria-busy={loading}>
      <SearchHero key={`${query.text}:${query.location}`} query={query} onChange={update} locations={locations}/>
      {filtered.map(item => <DiscoveryCard key={item.id} item={item} saved={saved.includes(item.id)} onSave={toggleSave}/>)}
      {loading && Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i}/>)}
      {!loading && filtered.length === 0 && <section className={styles.empty}><span aria-hidden="true">✳</span><h2>{query.savedOnly ? "Keep good things close." : filtersActive || query.kind !== "All" ? "Let’s look a little wider." : "The next good thing could be yours."}</h2><p>{query.savedOnly ? "Tap the bookmark on any discovery to find it here. Saved on this browser." : documents.length ? "Try a different phrase, another location, or explore all categories." : "Published work, products, businesses and open opportunities will appear here as the community grows."}</p><div><button onClick={() => update(baseQuery)}>Explore everything <ArrowRight size={16}/></button><Link href="/auth/signup?redirect=/profile/edit">Share your work <ArrowUpRight size={16}/></Link></div></section>}
    </div>
    {hasMore && <div className={styles.loadMore}><p>Search covers the discoveries loaded so far.</p><button disabled={loading} onClick={() => { setLoading(true); setPage(p => p + 1); }}>{loading ? "Loading…" : "Discover more"}<ArrowRight size={17}/></button></div>}
    <footer className={styles.footer}><span>Different skills. One shared spirit.</span><span>Bookmarks stay on this browser.</span><Link href="/dashboard/client">Post an opportunity <ArrowUpRight size={15}/></Link></footer>
  </main></div>;
}
export default function Discovery() { return <Suspense fallback={<div className={styles.page}><Navbar/><div className={styles.loadingGrid}>{Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i}/>)}</div></div>}><Feed/></Suspense>; }
