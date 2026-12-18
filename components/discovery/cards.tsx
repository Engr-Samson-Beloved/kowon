"use client";
/* Images belong to sellers with arbitrary storage origins, so native lazy loading is intentional. */
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, Check, BriefcaseBusiness, MapPin, ShieldCheck, Store, UserRound, Package, Wrench, Images } from "lucide-react";
import type { DiscoveryDocument } from "@/lib/discovery-search";
import styles from "@/app/discover/discover.module.css";
export interface CardProps { item: DiscoveryDocument; saved: boolean; onSave: (id: string) => void }
const icons = { Businesses: Store, Products: Package, Services: Wrench, Talent: UserRound, Jobs: BriefcaseBusiness, Portfolios: Images };
function CardShell({ item, saved, onSave }: CardProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const Icon = icons[item.kind];
  return <article className={`${styles.card} ${styles[item.kind.toLowerCase()]}`}>
    <Link href={item.href} className={styles.cardLink}>
      <div className={`${styles.image} ${loaded ? styles.loaded : ""}`}>
        {item.image && !failed ? <img src={item.image} alt={item.title} loading="lazy" decoding="async" onLoad={() => setLoaded(true)} onError={() => setFailed(true)}/> : <div className={styles.placeholder}><Icon size={32}/><strong>{item.kind === "Jobs" ? item.title : item.category || item.title}</strong>{item.kind === "Jobs" && <p>{item.description.slice(0, 150)}{item.description.length > 150 ? "…" : ""}</p>}<span>{item.kind === "Jobs" ? "Your next chapter starts here." : "Good work, waiting to be discovered."}</span></div>}
        {(item.kind === "Businesses" || item.kind === "Talent") && item.avatar && item.avatar !== item.image && <span className={styles.avatar}><img src={item.avatar} alt="" loading="lazy"/></span>}
        <span className={styles.badge}><Icon size={12}/>{item.kind === "Talent" ? "Talent" : item.kind === "Businesses" ? "Business" : item.kind === "Portfolios" ? "Portfolio" : item.kind.slice(0,-1)}</span>
        <span className={styles.open}><ArrowUpRight size={17}/></span>
      </div>
      <div className={styles.caption}><div className={styles.cardHeading}><h2>{item.title}</h2>{item.verified && <ShieldCheck size={16} className={styles.verified} aria-label={item.verified}><title>{item.verified}</title></ShieldCheck>}</div>
        <p>{item.kind === "Businesses" || item.kind === "Talent" ? item.category : item.owner || item.category}</p>
        <div className={styles.meta}>{item.location && <span><MapPin size={12}/>{item.location}</span>}{item.price !== undefined ? <strong>{item.priceLabel} {`₦${item.price.toLocaleString("en-NG")}`}</strong> : item.priceLabel && <strong>{item.priceLabel}</strong>}</div>
        {item.availability && <small className={item.availability === "Out of stock" ? styles.unavailable : styles.availability}>{item.availability !== "Out of stock" && <Check size={11}/>} {item.availability}</small>}
      </div>
    </Link><button className={`${styles.save} ${saved ? styles.isSaved : ""}`} aria-label={`${saved ? "Unsave" : "Save"} ${item.title}`} aria-pressed={saved} onClick={() => onSave(item.id)}><Bookmark size={17} fill={saved ? "currentColor" : "none"}/></button>
  </article>;
}
export function BusinessCard(props: CardProps) { return <CardShell {...props}/>; }
export function ProductCard(props: CardProps) { return <CardShell {...props}/>; }
export function ServiceCard(props: CardProps) { return <CardShell {...props}/>; }
export function TalentCard(props: CardProps) { return <CardShell {...props}/>; }
export function JobCard(props: CardProps) { return <CardShell {...props}/>; }
export function PortfolioCard(props: CardProps) { return <CardShell {...props}/>; }
const components = { Businesses: BusinessCard, Products: ProductCard, Services: ServiceCard, Talent: TalentCard, Jobs: JobCard, Portfolios: PortfolioCard };
export function DiscoveryCard(props: CardProps) { const Component = components[props.item.kind]; return <Component {...props}/>; }
export function CardSkeleton() { return <div className={styles.skeleton} aria-hidden="true"><div/><span/><span/></div>; }
