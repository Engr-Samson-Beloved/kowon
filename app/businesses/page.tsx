"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, MapPin, ArrowUpRight, Building2 } from "lucide-react";
import Navbar from "@/components/navbar";
import ResponsiveImage from "@/components/responsive-image";
import CreateStorefrontButton from "@/components/create-storefront-button";
import { supabase } from "@/components/supabase-client";
import { getStorefrontPath } from "@/lib/auth-helpers";
import styles from "@/components/brand.module.css";

type Business = { id: string; slug: string | null; company_name: string | null; full_name: string; location: string | null; skill_category: string | null; bio: string | null; avatar_url: string | null; skills: string[] | null };
export default function Businesses() {
  const [businesses,setBusinesses]=useState<Business[]>([]); const [query,setQuery]=useState(""); const [area,setArea]=useState(""); const [loading,setLoading]=useState(true); const [error,setError]=useState(false); const [retry,setRetry]=useState(0);
  useEffect(()=>{let active=true; supabase.from("public_profiles").select("id,slug,company_name,full_name,location,skill_category,bio,avatar_url,skills").in("role",["business","client"]).eq("storefront_published",true).not("company_name","is",null).order("company_name").then(({data,error})=>{if(!active)return;setError(Boolean(error));setBusinesses((data || []) as Business[]);setLoading(false);});return()=>{active=false;};},[retry]);
  const normalize=(s:string)=>s.trim().toLocaleLowerCase();
  const results=businesses.filter(b=>`${b.company_name || ""} ${b.skill_category || ""} ${b.bio || ""} ${(b.skills || []).join(" ")}`.toLocaleLowerCase().includes(normalize(query)) && (!area.trim() || (b.location || "").toLocaleLowerCase().includes(normalize(area))));
  return <div className={styles.market}><Navbar/><main className="app-container py-10 sm:py-14"><div className="page-heading"><div><span className="eyebrow">KÒ WÓN community</span><h1 style={{fontFamily:"Georgia, serif",fontWeight:400}}>Find a business.<br/><em>Make a connection.</em></h1><p>Search by business name, what they do, and the town or area they have listed.</p></div><CreateStorefrontButton className="button-primary inline-flex items-center gap-2">Create your storefront <ArrowUpRight size={17}/></CreateStorefrontButton></div>
    <div className="grid md:grid-cols-2 gap-3"><label className="market-search"><Search size={20}/><span className="sr-only">Business name or activity</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try salon, barber, or a business name"/></label><label className="market-search"><MapPin size={20}/><span className="sr-only">Town or area</span><input type="search" value={area} onChange={e=>setArea(e.target.value)} placeholder="Town or area, e.g. Nairobi"/></label></div>
    <p className="text-sm text-stone-600 mt-3">Matches use the location written on each profile. They are not measured distances.</p>
    <div className="results-heading" role="status">{loading ? "Finding businesses…" : error ? "Businesses could not be loaded" : `${results.length} ${results.length === 1 ? "business" : "businesses"}${area.trim() ? ` matching ${area.trim()}` : " to explore"}`}</div>
    {error ? <div className="empty-state"><p>Check your connection and try again.</p><button className="button-primary" onClick={()=>{setLoading(true);setRetry(x=>x+1)}}>Try again</button></div> : !loading && results.length===0 ? <div className="empty-state"><h2>No matches yet.</h2><p>Try another area or a shorter search.</p><button className="button-primary" onClick={()=>{setArea("");setQuery("")}}>Show all businesses</button></div> : <div className="listing-grid">{results.map(b=><article key={b.id} className="listing-card border border-border p-5"><div className="flex items-center gap-3"><div className="person-initial" style={{width:48,height:48}}>{b.avatar_url ? <ResponsiveImage src={b.avatar_url} alt="" width={96} height={96} sizes="48px" className="w-full h-full object-cover rounded-full"/> : <Building2 size={23}/>}</div><div><h2 className="text-xl font-semibold"><Link href={getStorefrontPath(b)}>{b.company_name}</Link></h2><p className="text-sm text-stone-600">{b.skill_category || "Local business"}</p></div></div><p className="listing-location mt-4"><MapPin size={16}/>{b.location || "Location not provided"}</p>{b.bio && <p className="text-sm text-stone-600 mt-3 line-clamp-3">{b.bio}</p>}<Link className="listing-view" href={getStorefrontPath(b)}>See business profile <ArrowUpRight size={17}/></Link></article>)}</div>}
  </main></div>;
}
