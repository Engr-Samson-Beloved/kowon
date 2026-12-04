"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BrandStar } from "@/components/brand-shell";
import styles from "@/components/brand.module.css";
import cameraPhoto from "@/public/FrontPage/videographer.jpeg";
import beautyPhoto from "@/public/FrontPage/Makeup.jpeg";
import fashionPhoto from "@/public/FrontPage/_.jpeg";
import trainingPhoto from "@/public/FrontPage/computer-training.jpeg";
import repairPhoto from "@/public/FrontPage/REpair2.jpeg";
import heritagePhoto from "@/public/FrontPage/african-heritage.jpeg";
import { useSearchParams } from "next/navigation";
import { Search, ArrowRight, ArrowUpRight, SlidersHorizontal, X, Camera, Code, Scissors, Sparkles, Wrench, BookOpen, MapPin, Star, Package, Briefcase, RefreshCw } from "lucide-react";
import Navbar from "@/components/navbar";
import { supabase } from "@/components/supabase-client";
import type { Gig, Product, Project } from "@/lib/types";

const categories = [
  ["All", "All services"], ["Code & Dev", "Design & websites"], ["Fashion & Crafts", "Fashion & crafts"],
  ["Visual Media", "Photos & video"], ["Beauty & Style", "Beauty & style"], ["Technical Services", "Repairs & technical"], ["Academics", "Learning & mentoring"],
];
const icons = { "Code & Dev": Code, "Fashion & Crafts": Scissors, "Visual Media": Camera, "Beauty & Style": Sparkles, "Technical Services": Wrench, "Academics": BookOpen };
const tabs = [{id: "showcase", name: "Find a service", icon: Search}, {id: "products", name: "Buy a product", icon: Package}, {id: "exchange", name: "Find work", icon: Briefcase}];
const categoryLabel = (value: string) => categories.find(([key]) => key === value)?.[1] || value;
const money = (value: number) => `₦${value.toLocaleString("en-NG")}`;

function MarketplaceContent() {
  const params = useSearchParams();
  const tab = params.get("tab") === "products" ? "products" : params.get("tab") === "exchange" ? "exchange" : "showcase";
  const [query, setQuery] = useState(params.get("q") || "");
  const [category, setCategory] = useState(params.get("category") || "All");
  const [price, setPrice] = useState("");
  const [area, setArea] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [gigs, setGigs] = useState<Gig[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        if (tab === "showcase") {
          const { data, error } = await supabase.from("gigs").select("*, artisan:profiles(id, full_name, school, location, avatar_url)").eq("is_active", true).order("created_at", { ascending: false });
          if (error) throw error;
          if (!cancelled) setGigs((data || []) as Gig[]);
        } else if (tab === "products") {
          const { data, error } = await supabase.from("products").select("*, artisan:profiles(id, full_name, school, location, avatar_url)").eq("is_active", true).order("created_at", { ascending: false });
          if (error) throw error;
          if (!cancelled) setProducts((data || []) as Product[]);
        } else {
          const { data, error } = await supabase.from("projects").select("*, client:profiles(id, full_name, company_name, location)").eq("status", "open").order("created_at", { ascending: false });
          if (error) throw error;
          if (!cancelled) setProjects((data || []) as Project[]);
        }
      } catch {
        if (!cancelled) setError("We couldn’t load the listings. Please check your connection and try again.");
      } finally { if (!cancelled) setLoading(false); }
    }
    void load();
    return () => { cancelled = true; };
  }, [tab, retry]);

  const matches = (title: string, itemCategory: string, amount: number, extra = "") =>
    (category === "All" || category === itemCategory) && (!price || amount <= Number(price)) &&
    `${title} ${extra} ${categoryLabel(itemCategory)}`.toLowerCase().includes(query.trim().toLowerCase());
  const services = gigs.filter(g => matches(g.title, g.category, g.starting_price, g.artisan?.full_name));
  const shop = products.filter(p => matches(p.title, p.category, p.price, p.artisan?.full_name));
  const jobs = projects.filter(p => matches(p.title, p.category, p.budget, p.description) && (!area.trim() || (p.client?.location || "").toLowerCase().includes(area.trim().toLowerCase())));
  const count = tab === "showcase" ? services.length : tab === "products" ? shop.length : jobs.length;
  const filtered = Boolean(query || category !== "All" || price || area);
  const clear = () => { setQuery(""); setCategory("All"); setPrice(""); setArea(""); };
  const tabUrl = (id: string) => {
    const values = new URLSearchParams({ tab: id });
    if (query) values.set("q", query);
    if (category !== "All") values.set("category", category);
    return `/marketplace?${values.toString()}`;
  };

  const hero = tab === "products"
    ? { photo: fashionPhoto, alt: "Gold embroidery on a traditional outfit", accent: heritagePhoto, accentAlt: "African fashion expressed through vibrant fabric and jewellery", note: "Made with a little more soul." }
    : tab === "exchange"
      ? { photo: trainingPhoto, alt: "Learners developing practical computer skills together", accent: repairPhoto, accentAlt: "A mechanic holding spanners", note: "Your skill belongs here." }
      : { photo: cameraPhoto, alt: "A videographer focused on his camera", accent: beautyPhoto, accentAlt: "A makeup artist creating a beauty look", note: "Good work starts with people." };

  return <div className={styles.market}>
    <Navbar />
    <section className={styles.marketHero} aria-label="Explore the KÓ WON marketplace">
      <div className={styles.marketHeroInner}>
        <div className={styles.marketHeroCopy}>
          <p>Local skills. African ambition. / The marketplace</p>
          <h1>{tab === "showcase" ? <>Good hands.<br /><em>Right here.</em></> : tab === "products" ? <>Made with care.<br /><em>Found by you.</em></> : <>Your skill.<br /><em>Its next chapter.</em></>}</h1>
          <p>{tab === "showcase" ? "For your next outfit, your big idea, or the thing that needs fixing. Find someone who gets it." : tab === "products" ? "Discover products with a personal touch. See the price, meet the seller, and find something that feels like you." : "See what people need help with. Find a job that fits your skill, then send the client your offer."}</p>
          <Link href={tab === "exchange" ? "/dashboard/client" : "/auth/signup"}>{tab === "exchange" ? "Need help? Post a job" : "Your skills belong here too"}<ArrowUpRight size={17}/></Link>
        </div>
        <div className={styles.marketArt}>
          <div className={styles.marketSun} aria-hidden="true"/>
          <div className={styles.marketPhoto}><Image src={hero.photo} alt={hero.alt} fill preload placeholder="blur" sizes="(max-width: 760px) 30vw, 260px" style={{objectPosition: tab === "exchange" ? "62% 45%" : "50% 38%"}}/></div>
          <div className={styles.marketAccent}><Image src={hero.accent} alt={hero.accentAlt} fill placeholder="blur" sizes="(max-width: 760px) 20vw, 160px" style={{objectPosition:"50% 28%"}}/></div>
          <BrandStar className={styles.marketStar}/><span className={styles.marketCaption}>{hero.note}</span>
        </div>
      </div>
    </section>
    <div className={styles.marketRibbon}><span>MADE HERE. <BrandStar/> FOUND HERE.</span><span>DIFFERENT SKILLS. ONE SHARED SPIRIT.</span></div>
    <main className="marketplace-shell app-container py-10 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-stone-600">Looking for a local business?</p><Link href="/businesses" className="button-secondary">Find businesses by area <ArrowUpRight size={17}/></Link></div>
      <nav className="market-tabs" aria-label="What would you like to do?">{tabs.map(({id,name,icon:Icon})=><Link key={id} href={tabUrl(id)} aria-current={tab === id ? "page" : undefined}><Icon size={19}/>{name}</Link>)}</nav>
      <section className="market-search-panel" aria-label="Search and filter listings">
        <div className="market-search"><Search size={21} aria-hidden="true"/><label className="sr-only" htmlFor="listing-search">Search {tab === "exchange" ? "jobs" : tab === "products" ? "products" : "services"}</label><input id="listing-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={tab === "exchange" ? "Try: website, photography, tailoring…" : "What are you looking for?"}/></div>
        <button className="button-secondary" onClick={()=>setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} aria-controls="market-filters"><SlidersHorizontal size={17}/>Price filter{price && <span className="filter-dot"/>}</button>
      </section>
      {tab === "exchange" && <div className="mt-4"><label htmlFor="job-area" className="text-sm font-semibold">Find jobs by the business’s town or area</label><input id="job-area" type="search" className="block w-full max-w-md border border-border bg-white p-3 mt-2" placeholder="e.g. Nairobi" value={area} onChange={e=>setArea(e.target.value)} /><p className="text-sm text-stone-600 mt-2">Based on the business profile’s written location; this does not measure distance.</p></div>}
      {filtersOpen && <div id="market-filters" className="market-filters"><div><label htmlFor="max-price">{tab === "exchange" ? "Highest job budget (₦)" : "Most you want to spend (₦)"}</label><input id="max-price" type="number" min="0" inputMode="numeric" value={price} onChange={e=>setPrice(e.target.value)} placeholder="Any price"/><p>Leave this empty to see all prices.</p></div><button className="button-secondary" onClick={()=>setPrice("")}>Clear price</button></div>}
      <div className="category-options" role="group" aria-label="Choose a type of service">{categories.map(([value,label])=><button key={value} aria-pressed={category === value} onClick={()=>setCategory(value)}>{value === "All" ? "All categories" : label}</button>)}</div>
      <div className="results-heading" role="status" aria-live="polite"><span>{loading ? "Loading listings…" : error ? "Listings unavailable" : `${count} ${tab === "exchange" ? "job" : tab === "products" ? "product" : "service"}${count === 1 ? "" : "s"}${filtered ? " found" : " to explore"}`}</span>{filtered && <button onClick={clear}><X size={15}/>Clear all filters</button>}</div>
      {loading ? <div className="listing-grid" aria-label="Loading listings" aria-busy="true">{[0,1,2,3,4,5].map(i=><div key={i} className="listing-card animate-pulse"><div className="listing-art bg-stone-200"/><div className="p-5 space-y-4"><div className="h-4 w-3/4 bg-stone-200 rounded"/><div className="h-3 w-1/2 bg-stone-200 rounded"/></div></div>)}</div> : error ? <div className="empty-state" role="alert"><RefreshCw size={30}/><h2>Let’s try that again.</h2><p>{error}</p><button className="button-primary" onClick={()=>setRetry(n=>n+1)}>Try again</button></div> : count === 0 ? <div className="empty-state"><Search size={32}/><h2>{filtered ? "No matches this time." : "New listings are on the way."}</h2><p>{filtered ? "Try a different word, choose another category, or clear your filters." : "You can explore another section or join the community to offer your skills."}</p>{filtered ? <button className="button-primary" onClick={clear}>Show all listings</button> : <Link className="button-primary" href="/auth/signup">Join KÓ WON<ArrowRight size={17}/></Link>}</div> : tab === "exchange" ? <div className="job-list">{jobs.map(project=><article key={project.id} className="job-card"><div><span className="category-label">{categoryLabel(project.category)}</span><h2><Link href={`/project/${project.id}`}>{project.title}</Link></h2><p className="line-clamp-2">{project.description}</p><span className="listing-person">Posted by {project.client?.company_name || project.client?.full_name || "a KÓ WON member"} · {project.client?.location || "Location not provided"}</span></div><div className="job-action"><span>Job budget</span><strong>{money(project.budget)}</strong><Link className="button-primary" href={`/project/${project.id}`}>See job details<ArrowRight size={17}/></Link></div></article>)}</div> : <div className="listing-grid">{(tab === "showcase" ? services : shop).map(item=>{
        const isService = "starting_price" in item;
        const Icon = icons[item.category as keyof typeof icons] || Package;
        const href = `/${isService ? "gig" : "product"}/${item.id}`;
        return <article className="listing-card" key={item.id}>
          <Link href={href} className={`listing-art listing-art-${Math.max(0, categories.findIndex(([key])=>key === item.category)) % 4}`} tabIndex={-1} aria-hidden="true">{item.image_url ? <img src={item.image_url} alt="" loading="lazy"/> : <Icon size={66} strokeWidth={1.2}/>}<span>{categoryLabel(item.category)}</span></Link>
          <div className="listing-body"><div className="listing-person"><span className="person-initial">{item.artisan?.full_name?.slice(0,1) || "K"}</span>{item.artisan?.full_name || "KÓ WON member"}</div><h2><Link href={href}>{item.title}</Link></h2><p className="listing-location"><MapPin size={14}/>{item.artisan?.location || item.artisan?.school || "Ask the seller about location"}</p><div className="listing-bottom"><span>{isService ? item.total_reviews > 0 ? <><Star size={14}/>{item.avg_rating.toFixed(1)} <small>({item.total_reviews})</small></> : "New service" : item.in_stock > 0 ? "In stock" : "Out of stock"}</span><div><small>{isService ? "From" : "Price"}</small><strong>{money(isService ? item.starting_price : item.price)}</strong></div></div><Link href={href} className="listing-view">{isService ? "See service" : "See product"}<ArrowUpRight size={17}/></Link></div>
        </article>;
      })}</div>}
      <div className="market-help"><div><h2>Not sure where to start?</h2><p>Open a listing to see the price, who is offering it, and what to do next.</p></div><Link href="/marketplace?tab=exchange" className="button-secondary">Explore available jobs<ArrowUpRight size={17}/></Link></div>
    </main>
    <footer className={styles.marketFooter}><span>© {new Date().getFullYear()} KÓ WON · From Nigeria, toward Africa.</span><Link href="/#our-story">Our story ↗</Link></footer>
  </div>;
}

function MarketplaceWithParams() {
  const params = useSearchParams();
  return <MarketplaceContent key={params.toString()}/>;
}
export default function MarketplacePage() {
  return <Suspense fallback={<div className="app-container py-20" role="status">Loading marketplace…</div>}><MarketplaceWithParams/></Suspense>;
}
