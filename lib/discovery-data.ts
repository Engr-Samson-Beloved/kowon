import { supabase } from "@/components/supabase-client";
import { getStorefrontPath } from "@/lib/auth-helpers";
import type { Gig, Product, Profile, Project } from "@/lib/types";
import type { DiscoveryDocument } from "./discovery-search";

const PAGE_SIZE = 24;
export async function loadDiscoveryPage(page: number, signal: AbortSignal) {
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(15000)]);
  const from = page * PAGE_SIZE;
  const results = await Promise.all([
    supabase.from("gigs").select("*").eq("is_active", true).order("created_at", { ascending: false }).order("id").range(from, from + PAGE_SIZE - 1).abortSignal(requestSignal),
    supabase.from("products").select("*").eq("is_active", true).order("created_at", { ascending: false }).order("id").range(from, from + PAGE_SIZE - 1).abortSignal(requestSignal),
    supabase.from("public_profiles").select("*").eq("storefront_published", true).in("role", ["business", "talent", "student", "client"]).order("created_at", { ascending: false }).order("id").range(from, from + PAGE_SIZE - 1).abortSignal(requestSignal),
    supabase.from("projects").select("*").eq("status", "open").order("created_at", { ascending: false }).order("id").range(from, from + PAGE_SIZE - 1).abortSignal(requestSignal),
  ]);
  const gigs = ((results[0].data || []) as Gig[]).filter(g => g.status !== "draft" && g.status !== "archived");
  const products = ((results[1].data || []) as Product[]).filter(p => p.status !== "draft" && p.status !== "archived");
  const profiles = (results[2].data || []) as Profile[];
  const projects = (results[3].data || []) as Project[];
  const ids = [...new Set([...gigs.map(g => g.artisan_id), ...products.map(p => p.artisan_id), ...projects.map(p => p.client_id)])];
  // Owners are fetched by ID independently of the paginated storefront feed.
  const owners = ids.length ? await supabase.from("public_profiles").select("*").in("id", ids).abortSignal(requestSignal) : { data: [], error: null };
  const map = new Map([...profiles, ...((owners.data || []) as Profile[])].map(p => [p.id, p]));
  const name = (p?: Profile) => p?.company_name || p?.full_name || "";
  const common = (p?: Profile) => ({ owner: name(p), location: p?.location, area: p?.service_area });
  const verification = (p: Profile) => p.business_verified ? "Business verified" : p.identity_verified ? "Identity verified" : p.is_verified ? "Verified profile" : undefined;
  const groups: DiscoveryDocument[][] = [
    gigs.map(g => ({ id: `service:${g.id}`, kind: "Services", title: g.title, description: g.description, href: `/gig/${g.id}`, image: g.image_url, ...common(map.get(g.artisan_id)), category: g.category, price: g.pricing_type === "quote" ? undefined : g.starting_price, priceLabel: g.pricing_type === "quote" ? "Request a quote" : g.pricing_type === "starting_at" ? "From" : "", availability: g.duration_label || (g.delivery_days ? `${g.delivery_days}-day delivery` : undefined), delivery: g.home_service ? "home_service" : g.delivery_mode, date: g.created_at, skills: g.skills || [] })),
    products.map(p => ({ id: `product:${p.id}`, kind: "Products", title: p.title, description: p.description, href: `/product/${p.id}`, image: p.image_url, ...common(map.get(p.artisan_id)), category: p.category, price: p.price, availability: p.in_stock > 0 ? "In stock" : "Out of stock", delivery: p.delivery_mode, date: p.created_at, skills: [] })),
    profiles.map(p => ({ id: `profile:${p.id}`, kind: p.company_name || p.role === "business" || p.role === "client" ? "Businesses" : "Talent", title: name(p), description: p.bio || "", href: getStorefrontPath(p), image: p.gallery_urls?.[0] || p.avatar_url, ...common(p), verified: verification(p), category: p.skill_category || "", delivery: p.delivery_mode || undefined, date: p.created_at, skills: p.skills || [] })),
    projects.map(p => ({ id: `job:${p.id}`, kind: "Jobs", title: p.title, description: p.description, href: `/project/${p.id}`, ...common(map.get(p.client_id)), category: p.category, price: p.budget, priceLabel: "Budget", availability: "Open for proposals", date: p.created_at, skills: [] })),
    profiles.filter(p => p.gallery_urls?.length).map(p => ({ id: `portfolio:${p.id}`, kind: "Portfolios", title: `${name(p)} · Selected work`, description: p.bio || "", href: getStorefrontPath(p), image: p.gallery_urls[0], ...common(p), category: p.skill_category || "", date: p.created_at, skills: p.skills || [] })),
  ];
  const documents = Array.from({ length: Math.max(0, ...groups.map(g => g.length)) }, (_, i) => groups.flatMap(g => g[i] ? [g[i]] : [])).flat();
  return { documents, hasMore: results.some(r => (r.data?.length || 0) === PAGE_SIZE), partialError: results.some(r => r.error) || Boolean(owners.error) };
}
