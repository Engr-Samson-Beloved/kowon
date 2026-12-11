"use client";

import { Suspense, useEffect, useRef, useState } from "react";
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
import {
  Search,
  ArrowRight,
  ArrowUpRight,
  SlidersHorizontal,
  X,
  Camera,
  Code,
  Scissors,
  Sparkles,
  Wrench,
  BookOpen,
  MapPin,
  Star,
  Package,
  Briefcase,
  RefreshCw,
  Building2,
  ShieldCheck,
} from "lucide-react";
import Navbar from "@/components/navbar";
import { supabase } from "@/components/supabase-client";
import { fetchPublicProfilesMap, getStorefrontPath } from "@/lib/auth-helpers";
import { DELIVERY_MODE_LABELS } from "@/lib/types";
import type { DeliveryMode, Gig, Product, Profile, Project } from "@/lib/types";

const categoryLabels = [
  ["All", "All categories"],
  ["Code & Dev", "Design & websites"],
  ["Fashion & Crafts", "Fashion & crafts"],
  ["Visual Media", "Photos & video"],
  ["Beauty & Style", "Beauty & style"],
  ["Technical Services", "Repairs & technical"],
  ["Academics", "Learning & mentoring"],
];
const icons = {
  "Code & Dev": Code,
  "Fashion & Crafts": Scissors,
  "Visual Media": Camera,
  "Beauty & Style": Sparkles,
  "Technical Services": Wrench,
  Academics: BookOpen,
};
const tabs = [
  { id: "showcase", name: "Find a service", icon: Search },
  { id: "products", name: "Buy a product", icon: Package },
  { id: "providers", name: "Businesses & talent", icon: Building2 },
  { id: "exchange", name: "Find work", icon: Briefcase },
];
const categoryLabel = (value: string) => categoryLabels.find(([key]) => key === value)?.[1] || value;
const money = (value: number) => `₦${value.toLocaleString("en-NG")}`;

function MarketplaceContent() {
  const params = useSearchParams();
  const rawTab = params.get("tab");
  const tab =
    rawTab === "products"
      ? "products"
      : rawTab === "exchange"
        ? "exchange"
        : rawTab === "providers"
          ? "providers"
          : "showcase";

  const [query, setQuery] = useState(params.get("q") || "");
  const [category, setCategory] = useState(params.get("category") || "All");
  const [price, setPrice] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [deliveryFilter, setDeliveryFilter] = useState<"all" | DeliveryMode>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [gigs, setGigs] = useState<Gig[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [providers, setProviders] = useState<Profile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const previousTab = useRef(tab);

  useEffect(() => {
    if (previousTab.current !== tab) {
      setCategory("All");
      previousTab.current = tab;
    }
  }, [tab]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        if (tab === "showcase") {
          const { data, error } = await supabase
            .from("gigs")
            .select("*")
            .eq("is_active", true)
            .order("created_at", { ascending: false });
          if (error) throw error;
          const published = ((data || []) as Gig[]).filter((g) => g.status !== "draft" && g.status !== "archived");
          const profilesMap = await fetchPublicProfilesMap(published.map((g) => g.artisan_id));
          if (!cancelled) setGigs(published.map((g) => ({ ...g, artisan: profilesMap[g.artisan_id] })));
        } else if (tab === "products") {
          const { data, error } = await supabase
            .from("products")
            .select("*")
            .eq("is_active", true)
            .order("created_at", { ascending: false });
          if (error) throw error;
          const published = ((data || []) as Product[]).filter((p) => p.status !== "draft" && p.status !== "archived");
          const profilesMap = await fetchPublicProfilesMap(published.map((p) => p.artisan_id));
          if (!cancelled) setProducts(published.map((p) => ({ ...p, artisan: profilesMap[p.artisan_id] })));
        } else if (tab === "providers") {
          const { data, error } = await supabase
            .from("public_profiles")
            .select("*")
            .in("role", ["business", "talent", "student", "client"])
            .eq("storefront_published", true)
            .order("created_at", { ascending: false });
          if (error) throw error;
          if (!cancelled) setProviders((data || []) as Profile[]);
        } else {
          const { data, error } = await supabase
            .from("projects")
            .select("*")
            .eq("status", "open")
            .order("created_at", { ascending: false });
          if (error) throw error;
          const openJobs = (data || []) as Project[];
          const profilesMap = await fetchPublicProfilesMap(openJobs.map((p) => p.client_id));
          if (!cancelled) setProjects(openJobs.map((p) => ({ ...p, client: profilesMap[p.client_id] })));
        }
      } catch (cause) {
        if (!cancelled) {
          const dbError = cause as { code?: string };
          setError(dbError.code === "42P01" || dbError.code === "PGRST205"
            ? "The public profile database view is missing. Apply the Supabase schema to show businesses and talent."
            : "We couldn’t load the listings. Please check your connection and try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [tab, retry]);

  const matchesLocation = (loc?: string | null, area?: string | null) => {
    const term = locationFilter.trim().toLowerCase();
    if (!term) return true;
    return `${loc || ""} ${area || ""}`.toLowerCase().includes(term);
  };

  const matchesDelivery = (mode?: string | null, homeService?: boolean) => {
    if (deliveryFilter === "all") return true;
    if (deliveryFilter === "home_service") {
      return mode === "home_service" || Boolean(homeService);
    }
    if (mode === "both") return true;
    return mode === deliveryFilter;
  };

  const matches = (title: string, itemCategory: string, amount: number, extra = "") =>
    (category === "All" || category === itemCategory) &&
    (!price || amount <= Number(price)) &&
    `${title} ${extra} ${categoryLabel(itemCategory)}`.toLowerCase().includes(query.trim().toLowerCase());
  const services = gigs.filter(
    (g) =>
      matches(g.title, g.category, g.starting_price, `${g.artisan?.company_name || ""} ${g.artisan?.full_name || ""}`) &&
      matchesLocation(g.artisan?.location, g.artisan?.service_area) &&
      matchesDelivery(g.delivery_mode || g.artisan?.delivery_mode, g.home_service)
  );

  const shop = products.filter(
    (p) =>
      matches(p.title, p.category, p.price, `${p.artisan?.company_name || ""} ${p.artisan?.full_name || ""}`) &&
      matchesLocation(p.artisan?.location, p.artisan?.service_area)
  );

  const filteredProviders = providers.filter((p) => {
    const name = p.company_name || p.full_name || "";
    const text = `${name} ${p.skill_category || ""} ${p.bio || ""} ${(p.skills || []).join(" ")}`.toLowerCase();
    const qMatch = text.includes(query.trim().toLowerCase());
    const catMatch = category === "All" || p.skill_category === category;
    return qMatch && catMatch && matchesLocation(p.location, p.service_area) && matchesDelivery(p.delivery_mode);
  });

  const jobs = projects.filter(
    (p) =>
      matches(p.title, p.category, p.budget, p.description) &&
      matchesLocation(p.client?.location)
  );

  const availableCategories = Array.from(new Set((tab === "showcase" ? gigs.map((g) => g.category)
    : tab === "products" ? products.map((p) => p.category)
    : tab === "providers" ? providers.map((p) => p.skill_category)
    : projects.map((p) => p.category)).filter((value): value is string => Boolean(value?.trim())))).sort((a, b) => categoryLabel(a).localeCompare(categoryLabel(b)));
  const categories = [["All", "All categories"], ...availableCategories.map((value) => [value, categoryLabel(value)])];

  const count =
    tab === "showcase"
      ? services.length
      : tab === "products"
        ? shop.length
        : tab === "providers"
          ? filteredProviders.length
          : jobs.length;

  const filtered = Boolean(query || category !== "All" || price || locationFilter || deliveryFilter !== "all");
  const clear = () => {
    setQuery("");
    setCategory("All");
    setPrice("");
    setLocationFilter("");
    setDeliveryFilter("all");
  };
  const tabUrl = (id: string) => {
    const values = new URLSearchParams({ tab: id });
    if (query) values.set("q", query);
    if (category !== "All") values.set("category", category);
    return `/marketplace?${values.toString()}`;
  };

  const hero =
    tab === "products"
      ? { photo: fashionPhoto, alt: "Gold embroidery on a traditional outfit", accent: heritagePhoto, accentAlt: "African fashion expressed through vibrant fabric and jewellery", note: "Made with a little more soul." }
      : tab === "exchange"
        ? { photo: trainingPhoto, alt: "Learners developing practical computer skills together", accent: repairPhoto, accentAlt: "A mechanic holding spanners", note: "Your skill belongs here." }
        : tab === "providers"
          ? { photo: heritagePhoto, alt: "Business owner showcasing African craft", accent: fashionPhoto, accentAlt: "Detailed traditional embroidery", note: "Real storefronts. Good hands." }
          : { photo: cameraPhoto, alt: "A videographer focused on his camera", accent: beautyPhoto, accentAlt: "A makeup artist creating a beauty look", note: "Good work starts with people." };

  const itemNoun =
    tab === "exchange"
      ? "job"
      : tab === "products"
        ? "product"
        : tab === "providers"
          ? "storefront"
          : "service";

  return (
    <div className={styles.market}>
      <Navbar />
      <section className={styles.marketHero} aria-label="Explore the KÓ WON marketplace">
        <div className={styles.marketHeroInner}>
          <div className={styles.marketHeroCopy}>
            <p>Local commerce & services · KÓ WON Marketplace</p>
            <h1>
              {tab === "showcase" ? (
                <>Good hands.<br /><em>Right here.</em></>
              ) : tab === "products" ? (
                <>Made with care.<br /><em>Found by you.</em></>
              ) : tab === "providers" ? (
                <>Businesses & talent.<br /><em>Ready to help.</em></>
              ) : (
                <>Your skill.<br /><em>Its next chapter.</em></>
              )}
            </h1>
            <p>
              {tab === "showcase"
                ? "For your next outfit, your big idea, or the thing that needs fixing. Find someone who gets it."
                : tab === "products"
                  ? "Discover products with a personal touch. See the price, meet the seller, and enquire or order."
                  : tab === "providers"
                    ? "Browse local businesses and independent professionals by skill, area, and availability."
                    : "See what people need help with. Find a job that fits your skill, then send your offer."}
            </p>
            <Link href={tab === "exchange" ? "/dashboard/client" : "/auth/signup"}>
              {tab === "exchange" ? "Need help? Post a job" : "Create your storefront"}
              <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className={styles.marketArt}>
            <div className={styles.marketSun} aria-hidden="true" />
            <div className={styles.marketPhoto}>
              <Image src={hero.photo} alt={hero.alt} fill preload placeholder="blur" sizes="(max-width: 760px) 30vw, 260px" style={{ objectPosition: tab === "exchange" ? "62% 45%" : "50% 38%" }} />
            </div>
            <div className={styles.marketAccent}>
              <Image src={hero.accent} alt={hero.accentAlt} fill placeholder="blur" sizes="(max-width: 760px) 20vw, 160px" style={{ objectPosition: "50% 28%" }} />
            </div>
            <BrandStar className={styles.marketStar} />
            <span className={styles.marketCaption}>{hero.note}</span>
          </div>
        </div>
      </section>
      <div className={styles.marketRibbon}>
        <span>MADE HERE. <BrandStar /> FOUND HERE.</span>
        <span>DIFFERENT SKILLS. ONE SHARED SPIRIT.</span>
      </div>
      <main className="marketplace-shell app-container py-10 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-stone-600">Looking for a local business?</p>
          <Link href="/businesses" className="button-secondary">
            Find businesses by area <ArrowUpRight size={17} />
          </Link>
        </div>
        <nav className="market-tabs" aria-label="What would you like to do?">
          {tabs.map(({ id, name, icon: Icon }) => (
            <Link key={id} href={tabUrl(id)} aria-current={tab === id ? "page" : undefined}>
              <Icon size={19} />
              {name}
            </Link>
          ))}
        </nav>
        <section className="market-search-panel" aria-label="Search and filter listings">
          <div className="market-search">
            <Search size={21} aria-hidden="true" />
            <label className="sr-only" htmlFor="listing-search">
              Search {tab === "exchange" ? "jobs" : tab === "products" ? "products" : tab === "providers" ? "businesses & talent" : "services"}
            </label>
            <input
              id="listing-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === "providers"
                  ? "Search business name, tailor, barber, developer…"
                  : tab === "exchange"
                    ? "Try: website, photography, tailoring…"
                    : "What are you looking for?"
              }
            />
          </div>
          <button
            className="button-secondary"
            onClick={() => setFiltersOpen(!filtersOpen)}
            aria-expanded={filtersOpen}
            aria-controls="market-filters"
          >
            <SlidersHorizontal size={17} />
            Filters
            {(price || locationFilter || deliveryFilter !== "all") && <span className="filter-dot" />}
          </button>
        </section>

        {filtersOpen && (
          <div id="market-filters" className="market-filters flex-wrap">
            <div>
              <label htmlFor="location-filter">Area / City</label>
              <input
                id="location-filter"
                type="text"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="e.g. Yaba, Ikeja, Lagos"
              />
              <p>Filter by city or neighbourhood.</p>
            </div>

            {tab !== "products" && tab !== "exchange" && (
              <div>
                <label htmlFor="delivery-filter">Delivery / Service mode</label>
                <select
                  id="delivery-filter"
                  value={deliveryFilter}
                  onChange={(e) => setDeliveryFilter(e.target.value as "all" | DeliveryMode)}
                  className="bg-white border border-[#c3cbbb] px-3 py-2.5 min-w-[200px]"
                >
                  <option value="all">Any mode</option>
                  {(Object.keys(DELIVERY_MODE_LABELS) as DeliveryMode[]).map((m) => (
                    <option key={m} value={m}>{DELIVERY_MODE_LABELS[m]}</option>
                  ))}
                </select>
                <p>Online, walk-in, or home service.</p>
              </div>
            )}

            {tab !== "providers" && (
              <div>
                <label htmlFor="max-price">
                  {tab === "exchange" ? "Highest job budget (₦)" : "Most you want to spend (₦)"}
                </label>
                <input
                  id="max-price"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Any price"
                />
                <p>Leave empty to see all prices.</p>
              </div>
            )}

            <button className="button-secondary" onClick={clear}>
              Reset filters
            </button>
          </div>
        )}

        <div className="category-options" role="group" aria-label="Choose a type of service">
          {categories.map(([value, label]) => (
            <button key={value} aria-pressed={category === value} onClick={() => setCategory(value)}>
              {label}
            </button>
          ))}
        </div>

        <div className="results-heading" role="status" aria-live="polite">
          <span>
            {loading
              ? "Loading listings…"
              : error
                ? "Listings unavailable"
                : `${count} ${itemNoun}${count === 1 ? "" : "s"}${filtered ? " found" : " to explore"}`}
          </span>
          {filtered && (
            <button onClick={clear}>
              <X size={15} />
              Clear all filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="listing-grid" aria-label="Loading listings" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="listing-card animate-pulse">
                <div className="listing-art bg-stone-200" />
                <div className="p-5 space-y-4">
                  <div className="h-4 w-3/4 bg-stone-200 rounded" />
                  <div className="h-3 w-1/2 bg-stone-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="empty-state" role="alert">
            <RefreshCw size={30} />
            <h2>Let’s try that again.</h2>
            <p>{error}</p>
            <button className="button-primary" onClick={() => setRetry((n) => n + 1)}>
              Try again
            </button>
          </div>
        ) : count === 0 ? (
          <div className="empty-state">
            <Search size={32} />
            <h2>{filtered ? "No matches this time." : "New listings are on the way."}</h2>
            <p>
              {filtered
                ? "Try a different word, choose another category, or clear your filters."
                : "You can explore another section or create a storefront for your business or skills."}
            </p>
            {filtered ? (
              <button className="button-primary" onClick={clear}>
                Show all listings
              </button>
            ) : (
              <Link className="button-primary" href="/auth/signup">
                Join KÓ WON
                <ArrowRight size={17} />
              </Link>
            )}
          </div>
        ) : tab === "exchange" ? (
          <div className="job-list">
            {jobs.map((project) => (
              <article key={project.id} className="job-card">
                <div>
                  <span className="category-label">{categoryLabel(project.category)}</span>
                  <h2>
                    <Link href={`/project/${project.id}`}>{project.title}</Link>
                  </h2>
                  <p className="line-clamp-2">{project.description}</p>
                  <span className="listing-person">
                    Posted by {project.client?.company_name || project.client?.full_name || "a KÓ WON member"}
                  </span>
                </div>
                <div className="job-action">
                  <span>Job budget</span>
                  <strong>{money(project.budget)}</strong>
                  <Link className="button-primary" href={`/project/${project.id}`}>
                    See job details
                    <ArrowRight size={17} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : tab === "providers" ? (
          <div className="listing-grid">
            {filteredProviders.map((prov) => {
              const isBusiness = prov.role === "business" || (prov.role === "client" && Boolean(prov.company_name));
              const name = isBusiness ? prov.company_name || prov.full_name : prov.full_name;
              const href = getStorefrontPath(prov);
              const isVerified = prov.is_verified || prov.identity_verified || prov.business_verified;
              return (
                <article className="listing-card" key={prov.id}>
                  <Link href={href} className="listing-art listing-art-0" tabIndex={-1} aria-hidden="true">
                    {prov.avatar_url ? (
                      <img src={prov.avatar_url} alt="" loading="lazy" />
                    ) : (
                      <Building2 size={58} strokeWidth={1.2} />
                    )}
                    <span>{isBusiness ? "Business Storefront" : "Independent Talent"}</span>
                  </Link>
                  <div className="listing-body">
                    <div className="listing-person justify-between">
                      <span className="flex items-center gap-1.5">
                        <span className="person-initial">{(name || "K").slice(0, 1)}</span>
                        {prov.skill_category || "Services & Commerce"}
                      </span>
                      {isVerified && <ShieldCheck size={15} className="text-primary" />}
                    </div>
                    <h2>
                      <Link href={href}>{name || "KÓ WON Member"}</Link>
                    </h2>
                    <p className="listing-location">
                      <MapPin size={14} />
                      {prov.location || prov.service_area || prov.school || "Nigeria"}
                    </p>
                    <div className="listing-bottom">
                      <span>
                        {prov.total_reviews > 0 ? (
                          <>
                            <Star size={14} />
                            {prov.avg_rating.toFixed(1)} <small>({prov.total_reviews})</small>
                          </>
                        ) : (
                          "New storefront"
                        )}
                      </span>
                      <div>
                        <small>Delivery</small>
                        <strong className="text-xs">{DELIVERY_MODE_LABELS[prov.delivery_mode || "both"]}</strong>
                      </div>
                    </div>
                    <Link href={href} className="listing-view">
                      Visit storefront
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="listing-grid">
            {(tab === "showcase" ? services : shop).map((item) => {
              const isService = "starting_price" in item;
              const Icon = icons[item.category as keyof typeof icons] || Package;
              const href = `/${isService ? "gig" : "product"}/${item.id}`;
              const providerName = item.artisan?.company_name || item.artisan?.full_name || "KÓ WON member";
              return (
                <article className="listing-card" key={item.id}>
                  <Link
                    href={href}
                    className={`listing-art listing-art-${Math.max(0, categories.findIndex(([key]) => key === item.category)) % 4}`}
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    {item.image_url ? (
                      <img src={item.image_url} alt="" loading="lazy" />
                    ) : (
                      <Icon size={66} strokeWidth={1.2} />
                    )}
                    <span>{categoryLabel(item.category)}</span>
                  </Link>
                  <div className="listing-body">
                    <div className="listing-person">
                      <span className="person-initial">{providerName.slice(0, 1)}</span>
                      {providerName}
                    </div>
                    <h2>
                      <Link href={href}>{item.title}</Link>
                    </h2>
                    <p className="listing-location">
                      <MapPin size={14} />
                      {item.artisan?.location || item.artisan?.service_area || item.artisan?.school || "Ask provider for location"}
                    </p>
                    <div className="listing-bottom">
                      <span>
                        {isService ? (
                          item.total_reviews > 0 ? (
                            <>
                              <Star size={14} />
                              {item.avg_rating.toFixed(1)} <small>({item.total_reviews})</small>
                            </>
                          ) : (
                            DELIVERY_MODE_LABELS[item.delivery_mode || "both"]
                          )
                        ) : item.in_stock > 0 ? (
                          "In stock"
                        ) : (
                          "Out of stock"
                        )}
                      </span>
                      <div>
                        <small>{isService ? (item.pricing_type === "fixed" ? "Price" : "From") : "Price"}</small>
                        <strong>
                          {isService && item.pricing_type === "quote"
                            ? "Quote"
                            : money(isService ? item.starting_price : item.price)}
                        </strong>
                      </div>
                    </div>
                    <Link href={href} className="listing-view">
                      {isService ? "See service" : "See product"}
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="market-help">
          <div>
            <h2>Not sure where to start?</h2>
            <p>Browse verified businesses, open a listing to enquire, or post a job for providers to bid.</p>
          </div>
          <Link href="/marketplace?tab=exchange" className="button-secondary">
            Explore available jobs
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </main>
      <footer className={styles.marketFooter}>
        <span>© {new Date().getFullYear()} KÓ WON · From Nigeria, toward Africa.</span>
        <Link href="/#our-story">Our story ↗</Link>
      </footer>
    </div>
  );
}

function MarketplaceWithParams() {
  const params = useSearchParams();
  return <MarketplaceContent key={params.toString()} />;
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={<div className="app-container py-20" role="status">Loading marketplace…</div>}>
      <MarketplaceWithParams />
    </Suspense>
  );
}
