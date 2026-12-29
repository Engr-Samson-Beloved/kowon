"use client";
/* Marketplace images come from seller storage, so native lazy loading is intentional. */
import { useState } from "react";
import Link from "next/link";
import ResponsiveImage from "@/components/responsive-image";
import { ArrowUpRight, Bookmark, Check, BriefcaseBusiness, MapPin, ShieldCheck, Store, UserRound, Package, Wrench, Images } from "lucide-react";
import type { DiscoveryDocument } from "@/lib/discovery-search";
import styles from "@/app/discover/discover.module.css";
export interface CardProps { item: DiscoveryDocument; saved: boolean; onSave: (id: string) => void }
const icons = { Businesses: Store, Products: Package, Services: Wrench, Talent: UserRound, Jobs: BriefcaseBusiness, Portfolios: Images };

function ImageArea({ item, className = "" }: { item: DiscoveryDocument; className?: string }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const Icon = icons[item.kind];
  return <div className={`${styles.image} ${className} ${loaded ? styles.loaded : ""}`}>
    {item.image && !failed ? <ResponsiveImage src={item.image} alt={`${item.title} showcase`} fill sizes="(max-width: 760px) 50vw, (max-width: 1100px) 33vw, (max-width: 1699px) 25vw, 20vw" onLoad={() => setLoaded(true)} onError={() => setFailed(true)}/> : <div className={styles.placeholder}><Icon size={32}/><strong>{item.kind === "Jobs" ? item.title : item.category || item.title}</strong>{item.kind === "Jobs" && <p>{item.description.slice(0, 150)}{item.description.length > 150 ? "…" : ""}</p>}<span>{item.kind === "Jobs" ? "Your next chapter starts here." : "Good work, waiting to be discovered."}</span></div>}
  </div>;
}
function SaveButton({ item, saved, onSave }: CardProps) {
  return <button className={`${styles.save} ${saved ? styles.isSaved : ""}`} aria-label={`${saved ? "Unsave" : "Save"} ${item.title}`} aria-pressed={saved} onClick={() => onSave(item.id)}><Bookmark size={17} fill={saved ? "currentColor" : "none"}/></button>;
}
function KindBadge({ item }: { item: DiscoveryDocument }) {
  const Icon = icons[item.kind];
  const label = item.kind === "Talent" ? "Talent" : item.kind === "Businesses" ? "Business" : item.kind === "Portfolios" ? "Portfolio" : item.kind.slice(0, -1);
  return <span className={styles.badge}><Icon size={13}/>{label}</span>;
}
function Verified({ item }: { item: DiscoveryDocument }) {
  return item.verified ? <span className={styles.verifiedLabel}><ShieldCheck size={15}/>{item.verified}</span> : null;
}
function ShortDescription({ item }: { item: DiscoveryDocument }) {
  return item.description.trim() ? <p className={styles.cardDescription}>{item.description.trim()}</p> : null;
}
function Details({ item }: { item: DiscoveryDocument }) {
  return <div className={styles.meta}>{item.location && <span><MapPin size={13}/>{item.location}</span>}{item.price !== undefined ? <strong>{item.priceLabel ? `${item.priceLabel} ` : ""}₦{item.price.toLocaleString("en-NG")}</strong> : item.priceLabel && <strong>{item.priceLabel}</strong>}</div>;
}
function GenericCard({ item, saved, onSave }: CardProps) {
  return <article className={`${styles.card} ${styles[item.kind.toLowerCase()]}`}>
    <Link href={item.href} scroll={false} className={styles.cardLink}>
      <div className={styles.visualWrap}><ImageArea item={item}/><KindBadge item={item}/><span className={styles.open}><ArrowUpRight size={17}/></span></div>
      <div className={styles.caption}><div className={styles.cardHeading}><h2>{item.title}</h2><Verified item={item}/></div><p>{item.category || item.owner}</p><ShortDescription item={item}/><Details item={item}/>
        {item.availability && <small className={item.availability === "Out of stock" ? styles.unavailable : styles.availability}>{item.availability !== "Out of stock" && <Check size={11}/>} {item.availability}</small>}
      </div>
    </Link><SaveButton item={item} saved={saved} onSave={onSave}/>
  </article>;
}
export function TalentCard({ item, saved, onSave }: CardProps) {
  return <article className={`${styles.card} ${styles.talentCard}`}>
    <Link href={item.href} scroll={false} className={styles.talentCardLink} aria-label={`View ${item.title}`}>
      <div className={styles.talentBannerWrap}><ImageArea item={item} className={styles.talentBanner}/><div className={styles.talentPortrait}>{item.avatar ? <ResponsiveImage src={item.avatar} alt={`${item.title} profile`} fill sizes="58px"/> : <UserRound size={30}/>}</div></div>
      <div className={styles.talentCaption}>
        <div className={styles.cardHeading}><h2>{item.title}</h2><Verified item={item}/></div>
        {item.category && <p className={styles.talentCategory}>{item.category}</p>}
        <Details item={item}/><ShortDescription item={item}/>
      </div>
    </Link>
    <div className={styles.talentActions}><Link href={item.href} scroll={false} className={styles.talentDetails}>View details <ArrowUpRight size={16}/></Link><button type="button" className={`${styles.talentSave} ${saved ? styles.isSaved : ""}`} aria-label={`${saved ? "Unsave" : "Save"} ${item.title}`} aria-pressed={saved} onClick={() => onSave(item.id)}><Bookmark size={19} fill={saved ? "currentColor" : "none"}/></button></div>
  </article>;
}
export function BusinessCard({ item, saved, onSave }: CardProps) {
  return <article className={`${styles.card} ${styles.businessCard}`}>
    <Link href={item.href} scroll={false} className={styles.cardLink}>
      <div className={styles.businessVisual}><ImageArea item={item}/><KindBadge item={item}/><span className={styles.open}><ArrowUpRight size={17}/></span>{item.avatar && <span className={styles.businessLogo}><ResponsiveImage src={item.avatar} alt={`${item.title} logo`} fill sizes="58px"/></span>}</div>
      <div className={styles.businessCaption}><div className={styles.cardHeading}><h2>{item.title}</h2><Verified item={item}/></div><p>{item.category || "Local business"}</p><ShortDescription item={item}/><Details item={item}/></div>
    </Link><SaveButton item={item} saved={saved} onSave={onSave}/>
  </article>;
}
export function ProductCard({ item, saved, onSave }: CardProps) {
  return <article className={`${styles.card} ${styles.productCard}`}>
    <Link href={item.href} scroll={false} className={styles.cardLink}>
      <div className={styles.productVisual}><ImageArea item={item}/><KindBadge item={item}/><span className={styles.productPrice}>{item.price !== undefined ? `₦${item.price.toLocaleString("en-NG")}` : item.priceLabel || "View product"}</span></div>
      <div className={styles.productCaption}><div className={styles.cardHeading}><h2>{item.title}</h2></div><p>{item.category || item.owner}</p><ShortDescription item={item}/><Details item={item}/>{item.availability && <small className={item.availability === "Out of stock" ? styles.unavailable : styles.availability}>{item.availability !== "Out of stock" && <Check size={11}/>} {item.availability}</small>}</div>
    </Link><SaveButton item={item} saved={saved} onSave={onSave}/>
  </article>;
}
export function ServiceCard(props: CardProps) { return <GenericCard {...props}/>; }
export function JobCard(props: CardProps) { return <GenericCard {...props}/>; }
export function PortfolioCard(props: CardProps) { return <TalentCard {...props}/>; }
const components = { Businesses: BusinessCard, Products: ProductCard, Services: ServiceCard, Talent: TalentCard, Jobs: JobCard, Portfolios: PortfolioCard };
export function DiscoveryCard(props: CardProps) { const Component = components[props.item.kind]; return <Component {...props}/>; }
export function CardSkeleton() { return <div className={styles.skeleton} aria-hidden="true"><div/><span/><span/></div>; }
