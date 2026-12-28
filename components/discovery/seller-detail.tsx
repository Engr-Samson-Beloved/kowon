"use client";
/* Seller imagery is served from public storefront storage URLs. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { MapPin, ShieldCheck, Store, UserRound } from "lucide-react";
import Navbar from "@/components/navbar";
import BackToDiscover from "@/components/discovery/back-to-discover";
import { DiscoveryCard } from "@/components/discovery/cards";
import EnquiryActions from "@/components/enquiry-actions";
import type { Gig, Product, Profile } from "@/lib/types";
import type { DiscoveryDocument } from "@/lib/discovery-search";
import styles from "./seller-detail.module.css";

const BOOKMARKS_KEY = "kowon-discovery-bookmarks-v1";

function makeDocuments(profile: Profile, gigs: Gig[], products: Product[]): DiscoveryDocument[] {
  const owner = profile.company_name || profile.full_name;
  const common = { owner, location: profile.location, area: profile.service_area, avatar: profile.avatar_url };
  return [
    ...products.map(product => ({
      id: `product:${product.id}`, kind: "Products" as const, title: product.title, description: product.description || "",
      href: `/product/${product.id}`, image: product.image_url, ...common, category: product.category || "Product",
      price: product.price, availability: product.in_stock > 0 ? "In stock" : "Out of stock", delivery: product.delivery_mode,
      date: product.created_at, skills: [],
    })),
    ...gigs.map(gig => ({
      id: `service:${gig.id}`, kind: "Services" as const, title: gig.title, description: gig.description || "",
      href: `/gig/${gig.id}`, image: gig.image_url, ...common, category: gig.category || "Service",
      ...(gig.pricing_type === "quote" ? {} : { price: gig.starting_price }),
      ...(gig.pricing_type === "quote" ? { priceLabel: "Request a quote" } : gig.pricing_type === "starting_at" ? { priceLabel: "From" } : {}),
      availability: gig.duration_label || (gig.delivery_days ? `${gig.delivery_days}-day delivery` : undefined),
      delivery: gig.home_service ? "home_service" : gig.delivery_mode, date: gig.created_at, skills: gig.skills || [],
    })),
  ];
}

export default function SellerDetail({ profile, gigs, products }: { profile: Profile; gigs: Gig[]; products: Product[] }) {
  const [saved, setSaved] = useState<string[]>([]);
  const isBusiness = profile.role === "business" || profile.role === "client";
  const name = profile.company_name || profile.full_name || "Kowon seller";
  const items = makeDocuments(profile, gigs, products);
  const cover = profile.discovery_image_url || profile.gallery_urls?.[0] || products[0]?.image_url || gigs[0]?.image_url || null;
  const verified = profile.business_verified ? "Business verified" : profile.identity_verified ? "Identity verified" : profile.is_verified ? "Verified profile" : null;

  useEffect(() => {
    void Promise.resolve().then(() => {
      try {
        const stored: unknown = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || "[]");
        if (Array.isArray(stored)) setSaved(stored.filter((item): item is string => typeof item === "string"));
      } catch {
        // Bookmarks can still be changed for this visit when storage is unavailable.
      }
    });
  }, []);

  const toggleSave = (id: string) => {
    const next = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next)); } catch { /* Keep the current session's saved state. */ }
  };

  return <div className={styles.page}>
    <Navbar/>
    <main className={styles.main}>
      <BackToDiscover/>
      <section className={styles.seller} aria-labelledby="seller-title">
        <div className={`${styles.cover} ${cover ? "" : styles.coverFallback}`}>
          {cover && <img src={cover} alt={`${name} cover`} loading="eager"/>}
          <span className={styles.type}>{isBusiness ? <Store size={15}/> : <UserRound size={15}/>} {isBusiness ? "Local business" : "Independent provider"}</span>
          <div className={`${styles.avatar} ${isBusiness ? styles.businessAvatar : ""}`}>
            {profile.avatar_url ? <img src={profile.avatar_url} alt={`${name} profile`}/> : isBusiness ? <Store size={26}/> : <UserRound size={26}/>}
          </div>
        </div>
        <div className={styles.sellerBody}>
          <div className={styles.sellerIntro}>
            <div className={styles.nameRow}><h1 id="seller-title">{name}</h1>{verified && <span className={styles.verified}><ShieldCheck size={17}/>{verified}</span>}</div>
            {profile.skill_category && <p className={styles.category}>{profile.skill_category}</p>}
            {profile.location && <p className={styles.location}><MapPin size={16}/>{profile.location}{profile.service_area ? ` · ${profile.service_area}` : ""}</p>}
            {profile.bio && <p className={styles.bio}>{profile.bio}</p>}
            {profile.avg_rating > 0 && profile.total_reviews > 0 && <p className={styles.rating}>{profile.avg_rating.toFixed(1)} · {profile.total_reviews} reviews</p>}
          </div>
          <div className={styles.contact}>
            <p>Contact this {isBusiness ? "business" : "provider"}</p>
            <EnquiryActions recipientId={profile.id} recipientName={name} listingType="profile" whatsappNumber={profile.whatsapp_number || profile.phone} whatsappEnabled={profile.whatsapp_enabled}/>
          </div>
        </div>
      </section>

      {products.length > 0 && <section className={styles.listings} aria-labelledby="seller-products-title">
        <div className={styles.sectionHeading}><div><span>From this seller</span><h2 id="seller-products-title">Products</h2></div><span>{products.length} available</span></div>
        <div className={styles.listingGrid}>{items.filter(item => item.kind === "Products").map(item => <DiscoveryCard key={item.id} item={item} saved={saved.includes(item.id)} onSave={toggleSave}/>)}</div>
      </section>}

      {gigs.length > 0 && <section className={styles.listings} aria-labelledby="seller-services-title">
        <div className={styles.sectionHeading}><div><span>Work available from this provider</span><h2 id="seller-services-title">Services</h2></div><span>{gigs.length} listed</span></div>
        <div className={styles.listingGrid}>{items.filter(item => item.kind === "Services").map(item => <DiscoveryCard key={item.id} item={item} saved={saved.includes(item.id)} onSave={toggleSave}/>)}</div>
      </section>}

      {products.length === 0 && gigs.length === 0 && <section className={styles.noListings}><span>{isBusiness ? "Business profile" : "Seller profile"}</span><h2>Contact {name}</h2><p>{isBusiness ? "This business has not published products or services yet." : "This provider has not published products or services yet."}</p></section>}
    </main>
  </div>;
}
