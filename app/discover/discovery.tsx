"use client";

import { Suspense, useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ArrowUpRight, Search, SlidersHorizontal, Bookmark, X, RotateCw, MapPin, ChevronDown, ShoppingBag, Utensils, Wrench, Store, Shirt, UserRound, MoreHorizontal, House, MessageCircle, CirclePlus } from "lucide-react";
import Navbar from "@/components/navbar";
import { supabase } from "@/components/supabase-client";
import { DiscoveryCard, CardSkeleton } from "@/components/discovery/cards";
import { loadDiscoveryPage } from "@/lib/discovery-data";
import { discoveryUrl, readDiscoveryQuery, searchDiscovery, type DiscoveryDocument, type DiscoveryQuery, type DiscoveryKind } from "@/lib/discovery-search";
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
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const searchDockRef = useRef<HTMLDivElement>(null);
  const goToCreateFlow = async (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const createProfilePath = "/profile/edit?onboarding=1";
    try {
      const { data } = await supabase.auth.getSession();
      router.push(data.session ? createProfilePath : `/auth/signup?redirect=${encodeURIComponent(createProfilePath)}`);
    } catch {
      router.push(`/auth/signup?redirect=${encodeURIComponent(createProfilePath)}`);
    }
  };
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
  useEffect(() => {
    if (!suggestionsOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!searchDockRef.current?.contains(event.target as Node)) setSuggestionsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [suggestionsOpen]);
  const update = (changes: Partial<DiscoveryQuery>) => router.push(discoveryUrl({ ...query, ...changes }), { scroll: false });
  const toggleSave = (id: string) => {
    const next = saved.includes(id) ? saved.filter(s => s !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setStorageError(""); } catch { setStorageError("Saved for this visit. Your browser couldn’t store bookmarks for next time."); }
  };
  const filtered = searchDiscovery(documents, query, saved);
  const categories = [...new Set(documents.map(d => d.category).filter(Boolean))].sort();
  const locations = [...new Set(documents.map(d => d.location).filter((location): location is string => Boolean(location)))].sort();
  const filtersActive = Boolean(query.text || query.location || query.category || query.maxPrice || query.delivery || query.savedOnly);
  const quickLinks = [
    { label: "Products", kind: "Products" as const, icon: ShoppingBag, image: "/FrontPage/african-heritage.jpeg", text: "" },
    { label: "Food", kind: "Products" as const, icon: Utensils, image: "/FrontPage/brown%20sugar%20%E2%9D%A4%EF%B8%8F.jpeg", text: "food" },
    { label: "Services", kind: "Services" as const, icon: Wrench, image: "/FrontPage/Repair.jpeg", text: "" },
    { label: "Businesses", kind: "Businesses" as const, icon: Store, image: "/FrontPage/Makeup.jpeg", text: "" },
    { label: "Fashion", kind: "Products" as const, icon: Shirt, image: "/FrontPage/African%20Elegance%20_%20The%20Beauty%20of%20Heritage.jpeg", text: "fashion" },
    { label: "Talent", kind: "Talent" as const, icon: UserRound, image: "/FrontPage/videographer.jpeg", text: "" },
  ];
  return <div className={styles.page}><Navbar/><main id="discovery" className={styles.main}>
    <div className={styles.searchIntro}><span>Discover what’s around you</span><h1>What are you looking for?</h1></div>
    <div ref={searchDockRef} className={styles.searchDock}><form className={styles.stickySearch} role="search" action="/discover" onSubmit={e => { e.preventDefault(); setSuggestionsOpen(false); update({ text: String(new FormData(e.currentTarget).get("q") || "").trim() }); }}><div className={styles.searchTerm}><Search size={20} aria-hidden="true"/><label htmlFor="sticky-query" className="sr-only">Search businesses, services, products, people and jobs</label><input id="sticky-query" name="q" type="search" onFocus={() => setSuggestionsOpen(true)} onKeyDown={e => { if (e.key === "Escape") setSuggestionsOpen(false); }} defaultValue={query.text} key={query.text} placeholder="Businesses, services, products, people…"/></div><button type="submit" aria-label="Search Discover"><ArrowRight size={19}/></button></form>{suggestionsOpen && <div className={styles.suggestionPanel} aria-label="Suggested searches"><div><strong>Explore by interest</strong><button type="button" onClick={() => setSuggestionsOpen(false)} aria-label="Close suggestions"><X size={18}/></button></div>{promptSets[query.kind].map(p => <button type="button" key={p.label} onClick={() => { setSuggestionsOpen(false); update({ kind: p.kind, text: p.text, category: "", savedOnly: false }); }}>{p.label}<ArrowUpRight size={16}/></button>)}</div>}</div>
    <div className={styles.locationBar}><MapPin size={19} aria-hidden="true"/><span className={styles.locationLabel}>Looking around</span><button type="button" className={styles.locationToggle} onClick={() => setLocationOpen(!locationOpen)} aria-expanded={locationOpen}>{query.location || "All areas"}<ChevronDown size={16}/></button><span className={styles.locationHint}>Choose a city or area</span>{locationOpen && <div className={styles.locationPanel}><label htmlFor="area-search">City or area</label><input id="area-search" type="search" value={query.location} onChange={e => update({ location: e.target.value })} placeholder="For example, Yaba or Lagos" autoFocus/><div className={styles.locationOptions}><button type="button" onClick={() => { update({ location: "" }); setLocationOpen(false); }}>All areas</button>{locations.map(location => <button type="button" key={location} onClick={() => { update({ location }); setLocationOpen(false); }}>{location}</button>)}</div></div>}</div>
    <div className={styles.quickLinks} aria-label="Explore Kowon"><span className={styles.quickLinksLabel}>Explore</span>{quickLinks.map(({ label, kind, icon: Icon, image, text }) => <Link key={label} href={discoveryUrl({ ...query, kind, text, category: "", savedOnly: false })} aria-current={query.kind === kind && (!text || query.text === text) ? "page" : undefined} className={styles.quickLink}><span className={styles.quickLinkPhoto} style={{ backgroundImage: `linear-gradient(180deg, #142d2280, #142d2240), url("${image}")` }}><Icon size={20} aria-hidden="true"/></span><span>{label}</span></Link>)}<button type="button" className={`${styles.quickLink} ${styles.moreLink}`} onClick={() => setFiltersOpen(true)}><span className={styles.quickLinkPhoto}><MoreHorizontal size={21}/></span><span>More</span></button></div>
    <div className={styles.toolbar}><div className={styles.toolbarLead}><span>Find a local service, product or person</span><Link href={discoveryUrl({ ...query, kind: "Jobs", text: "", category: "", savedOnly: false })}>Browse jobs <ArrowUpRight size={15}/></Link></div><div className={styles.tools}><button onClick={() => update({ savedOnly: !query.savedOnly })} aria-pressed={query.savedOnly}><Bookmark size={16}/><span>Saved</span>{saved.length > 0 && <small>{saved.length}</small>}</button><button onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} aria-controls="discovery-filters"><SlidersHorizontal size={16}/><span>Filters</span></button></div></div>
    {filtersOpen && <section className={styles.filters} id="discovery-filters" aria-label="Filter discovery"><label>City or area<input type="search" list="discovery-locations" value={query.location} onChange={e => update({ location: e.target.value })} placeholder="Anywhere"/><datalist id="discovery-locations">{locations.map(location => <option key={location} value={location}/>)}</datalist></label><label>Category<select value={query.category} onChange={e => update({ category: e.target.value })}><option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label><label>Maximum price / budget (₦)<input type="number" min="0" value={query.maxPrice} placeholder="Any price" onChange={e => update({ maxPrice: e.target.value })}/></label><label>Delivery / service mode<select value={query.delivery} onChange={e => update({ delivery: e.target.value })}><option value="">Any mode</option><option value="online">Online</option><option value="in_person">In person</option><option value="home_service">Home service</option><option value="pickup">Product pickup</option><option value="delivery">Product delivery</option></select></label><button onClick={() => update(baseQuery)}>Reset all</button></section>}
    <div className={styles.feedLabel}><span>{query.savedOnly ? "Your saved discoveries" : query.text ? `Results for “${query.text}”` : "Explore the community"}</span><span role="status" aria-live="polite">{loading ? "Finding good things…" : `${filtered.length} discoveries loaded`}{query.location && ` · ${query.location}`}</span></div>
    {filtersActive && <div className={styles.activeFilters}>{[query.location, query.category, query.maxPrice && `Up to ₦${Number(query.maxPrice).toLocaleString("en-NG")}`, query.delivery, query.savedOnly && "Saved only"].filter(Boolean).map(v => <span key={String(v)}>{v}</span>)}<button onClick={() => update(baseQuery)}>Clear search & filters <X size={13}/></button></div>}
    {error && <div className={styles.notice} role="alert">Some listings couldn’t load. You can still explore available results. <button onClick={() => { setLoading(true); setRetry(r => r + 1); }}><RotateCw size={13}/>Try again</button></div>}
    {storageError && <p className={styles.notice} role="status">{storageError}</p>}
    <div className={`${styles.grid} ${filtered.length < 3 && !loading ? styles.sparse : ""}`} aria-busy={loading}>
      {filtered.map(item => <DiscoveryCard key={item.id} item={item} saved={saved.includes(item.id)} onSave={toggleSave}/>)}
      {loading && Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i}/>)}
      {!loading && filtered.length === 0 && <section className={styles.empty}><span aria-hidden="true">✳</span><h2>{query.savedOnly ? "Keep good things close." : filtersActive || query.kind !== "All" ? "Let’s look a little wider." : "The next good thing could be yours."}</h2><p>{query.savedOnly ? "Tap the bookmark on any discovery to find it here. Saved on this browser." : documents.length ? "Try a different phrase, another location, or explore all categories." : "Published work, products, businesses and open opportunities will appear here as the community grows."}</p><div><button onClick={() => update(baseQuery)}>Explore everything <ArrowRight size={16}/></button><Link href="/auth/signup?redirect=/profile/edit">Share your work <ArrowUpRight size={16}/></Link></div></section>}
    </div>
    {categories.length > 0 && <section className={styles.categorySection} aria-label="Browse available categories"><div className={styles.categoryHeading}><div><span>Made by people around you</span><h2>Explore by category</h2></div><button type="button" onClick={() => setFiltersOpen(true)}>All categories <ArrowRight size={16}/></button></div><div className={styles.categoryGrid}>{categories.slice(0, 6).map((category, index) => { const match = documents.find(item => item.category === category); const fallback = ["/FrontPage/African%20Elegance%20_%20The%20Beauty%20of%20Heritage.jpeg", "/FrontPage/Repair.jpeg", "/FrontPage/computer-training.jpeg", "/FrontPage/Makeup.jpeg", "/FrontPage/brown%20sugar%20%E2%9D%A4%EF%B8%8F.jpeg", "/FrontPage/african-heritage.jpeg"][index % 6]; const image = match?.image || fallback; return <button type="button" key={category} className={styles.categoryTile} onClick={() => update({ category, kind: "All" })}><span className={styles.categoryImage} style={{ backgroundImage: `linear-gradient(180deg, transparent 35%, #10291fbd), url("${image}")` }}/><span className={styles.categoryName}>{category}</span><ArrowUpRight size={16}/></button>; })}</div></section>}
    <section className={styles.communityBanner}><div className={styles.bannerCollage}><span style={{ backgroundImage: 'url("/FrontPage/african-heritage.jpeg")' }}/><span style={{ backgroundImage: 'url("/FrontPage/Repair.jpeg")' }}/><span style={{ backgroundImage: 'url("/FrontPage/brown%20sugar%20%E2%9D%A4%EF%B8%8F.jpeg")' }}/></div><div><span>Local knowledge. Good work.</span><h2>Find the people and small businesses who can help.</h2><p>Browse services, compare products, and reach out directly through Kowon.</p></div><Link href={discoveryUrl({ ...query, kind: "Services", text: "", category: "", savedOnly: false })}>Find a service <ArrowRight size={17}/></Link></section>
    {hasMore && <div className={styles.loadMore}><p>Search covers the discoveries loaded so far.</p><button disabled={loading} onClick={() => { setLoading(true); setPage(p => p + 1); }}>{loading ? "Loading…" : "Discover more"}<ArrowRight size={17}/></button></div>}
    <footer className={styles.footer}><span>Different skills. One shared spirit.</span><span>Bookmarks stay on this browser.</span><Link href="/dashboard/client">Post an opportunity <ArrowUpRight size={15}/></Link></footer>
    <nav className={styles.mobileBottomNav} aria-label="Marketplace navigation"><Link href={discoveryUrl({ ...query, kind: "All", text: "", category: "", savedOnly: false })} aria-current={query.kind === "All" ? "page" : undefined}><House size={21}/><span>Home</span></Link><Link href={discoveryUrl({ ...query, kind: "Services", text: "", category: "", savedOnly: false })} aria-current={query.kind === "Services" ? "page" : undefined}><Wrench size={20}/><span>Services</span></Link><Link className={styles.addNav} href="/auth/signup?redirect=%2Fprofile%2Fedit%3Fonboarding%3D1" onClick={goToCreateFlow} aria-label="Create a storefront"><CirclePlus size={28}/></Link><Link href={discoveryUrl({ ...query, kind: "Products", text: "", category: "", savedOnly: false })} aria-current={query.kind === "Products" ? "page" : undefined}><ShoppingBag size={20}/><span>Products</span></Link><Link href="/dashboard/inbox"><MessageCircle size={20}/><span>Messages</span></Link></nav>
  </main></div>;
}
export default function Discovery() { return <Suspense fallback={<div className={styles.page}><Navbar/><div className={styles.loadingGrid}>{Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i}/>)}</div></div>}><Feed/></Suspense>; }
