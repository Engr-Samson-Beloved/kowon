/** Shared retrieval contract: a semantic retriever can return the same documents later. */
export const discoveryKinds = ["All", "Services", "Products", "Businesses", "Talent", "Jobs", "Portfolios"] as const;
export type DiscoveryKind = typeof discoveryKinds[number];
export interface DiscoveryDocument {
  id: string; kind: Exclude<DiscoveryKind, "All">; title: string; description: string;
  href: string; image?: string | null; avatar?: string | null; owner: string; category: string;
  location?: string | null; area?: string | null; verified?: string;
  price?: number; priceLabel?: string; availability?: string; delivery?: string;
  date: string; skills: string[];
}
export interface DiscoveryQuery { text: string; kind: DiscoveryKind; location: string; category: string; maxPrice: string; delivery: string; savedOnly: boolean }
export function normalize(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
export function readDiscoveryQuery(params: URLSearchParams): DiscoveryQuery {
  const legacy: Record<string, DiscoveryKind> = { showcase: "Services", products: "Products", providers: "Businesses", exchange: "Jobs", Work: "Services", People: "Talent", Brands: "Businesses" };
  const view = params.get("view") || params.get("tab") || "All";
  return { text: params.get("q") || "", kind: discoveryKinds.includes(view as DiscoveryKind) ? view as DiscoveryKind : legacy[view] || "All", location: params.get("location") || "", category: params.get("category") || "", maxPrice: params.get("maxPrice") || "", delivery: params.get("delivery") || "", savedOnly: params.get("saved") === "1" };
}
export function discoveryUrl(query: DiscoveryQuery) {
  const p = new URLSearchParams();
  if (query.text) p.set("q", query.text);
  if (query.kind !== "All") p.set("view", query.kind);
  if (query.location) p.set("location", query.location);
  if (query.category) p.set("category", query.category);
  if (query.maxPrice) p.set("maxPrice", query.maxPrice);
  if (query.delivery) p.set("delivery", query.delivery);
  if (query.savedOnly) p.set("saved", "1");
  return `/discover${p.size ? `?${p}` : ""}`;
}
/** Token matching across typed documents; filters stay independent of retrieval strategy. */
export function searchDiscovery(documents: DiscoveryDocument[], query: DiscoveryQuery, saved: string[] = []) {
  const tokens = normalize(query.text).split(/\s+/).filter(Boolean);
  return documents.filter(d => {
    if (query.kind !== "All" && d.kind !== query.kind) return false;
    if (query.savedOnly && !saved.includes(d.id)) return false;
    if (query.location && !normalize(`${d.location || ""} ${d.area || ""}`).includes(normalize(query.location))) return false;
    if (query.category && d.category !== query.category) return false;
    if (query.maxPrice && (d.price === undefined || d.price > Number(query.maxPrice))) return false;
    if (query.delivery && d.delivery !== query.delivery && d.delivery !== "both") return false;
    const haystack = normalize([d.title, d.description, d.owner, d.category, ...d.skills].join(" "));
    return tokens.every(t => haystack.includes(t));
  });
}
