"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import ScrollAnimate from "@/components/scroll-animate";
import Navbar from "@/components/navbar";
import { 
  Search, 
  MapPin, 
  Star, 
  Briefcase, 
  ArrowUpRight, 
  TrendingUp, 
  Camera, 
  Scissors, 
  Code, 
  BookOpen, 
  Sparkles, 
  HelpCircle,
  Plus,
} from "lucide-react";
import { supabase } from "@/components/supabase-client";
import type { Gig, Project } from "@/lib/types";

const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  "Code & Dev": Code,
  "Fashion & Crafts": Scissors,
  "Visual Media": Camera,
  "Beauty & Style": Sparkles,
  "Technical Services": Code,
  "Academics": BookOpen,
};

function getCategoryIcon(category: string) {
  return CATEGORY_ICON_MAP[category] || HelpCircle;
}

function getInitials(name: string | null | undefined): string {
  if (!name) return "??";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const PLACEHOLDERS = [
  "Search Next.js developers...",
  "Search bespoke traditional wear...",
  "Search outdoor portrait photography...",
  "Search calculus tutoring...",
  "Search hardware laptop repairs..."
];

export default function Page() {
  const [activeTab, setActiveTab] = useState<"showcase" | "exchange">("showcase");
  const [placeholder, setPlaceholder] = useState("");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentWord = PLACEHOLDERS[placeholderIdx];
    let timer;

    if (isDeleting) {
      timer = setTimeout(() => {
        setPlaceholder(currentWord.substring(0, charIdx - 1));
        setCharIdx((prev) => prev - 1);
      }, 50);
    } else {
      timer = setTimeout(() => {
        setPlaceholder(currentWord.substring(0, charIdx + 1));
        setCharIdx((prev) => prev + 1);
      }, 100);
    }

    if (!isDeleting && charIdx === currentWord.length) {
      timer = setTimeout(() => setIsDeleting(true), 2500);
    } else if (isDeleting && charIdx === 0) {
      setIsDeleting(false);
      setPlaceholderIdx((prev) => (prev + 1) % PLACEHOLDERS.length);
    }

    return () => clearTimeout(timer);
  }, [charIdx, isDeleting, placeholderIdx]);
    const [gigs, setGigs] = useState<Gig[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const { data: gigsData } = await supabase
        .from("gigs")
        .select("*, artisan:profiles(id, full_name, school, avatar_url, rank, avg_rating, total_reviews, skills)")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      const { data: projectsData } = await supabase
        .from("projects")
        .select("*, client:profiles(id, full_name, company_name), proposals(count)")
        .eq("status", "open")
        .order("created_at", { ascending: false });

      if (gigsData) setGigs(gigsData as any);
      if (projectsData) setProjects(projectsData as any);
      setLoading(false);
    };
    fetchData();
  }, []);

  const categories = ["All", "Code & Dev", "Fashion & Crafts", "Visual Media", "Beauty & Style", "Technical Services", "Academics"];

  // Filter logic
  const filteredGigs = gigs.filter(gig => {
    const matchesCategory = selectedCategory === "All" || gig.category === selectedCategory;
    const matchesSearch = gig.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (gig.artisan?.full_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (gig.artisan?.school || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const filteredProjects = projects.filter(project => {
    const matchesCategory = selectedCategory === "All" || project.category === selectedCategory;
    const matchesSearch = project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          project.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="dark min-h-screen bg-background text-foreground flex flex-col font-sans">
      
      {/* Top Alert Promo Banner (Upwork style) */}
      <div className="bg-primary/10 border-b border-primary/20 py-2.5 px-6 text-center text-[10px] sm:text-xs font-semibold tracking-wider text-primary uppercase flex items-center justify-center gap-2">
        <span>Rooted in student talent. Growing toward an Africa-wide marketplace.</span>
        <a href="#marketplace" className="underline hover:text-white transition-colors ml-1 font-bold">Browse Live Gigs & Bids →</a>
      </div>
      
      {/* JSON-LD Structured Schema Markup for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": "KÓ WON",
            "url": "https://kowon.com.ng",
            "description": "Discover freelance talent, local services, and the next chapter of KÓ WON: a marketplace growing from Nigerian student roots toward Africa.",
            "potentialAction": {
              "@type": "SearchAction",
              "target": "https://kowon.com.ng/?search={search_term_string}",
              "query-input": "required name=search_term_string"
            }
          })
        }}
      />

      {/* 1. HEADER (Consistent Premium Navigation) */}
      <Navbar />

      <main className="flex-1">
        {/* 2. HERO SECTION (Editorial, Asymmetric Grid with Search Transformation) */}
      <section className="px-6 py-12 lg:py-20 lg:px-24 max-w-7xl mx-auto w-full transition-all duration-700">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Left Text & Search Column (Grows from 7 columns to full 12 columns) */}
          <div className={`transition-all duration-700 ease-in-out ${isSearchActive ? "lg:col-span-12" : "lg:col-span-7"} space-y-8`}>
            
            {/* Header / Brand Subtitle (Collapses on search) */}
            <div className={`transition-all duration-500 ease-in-out origin-top ${
              isSearchActive 
                ? "max-h-0 opacity-0 overflow-hidden transform -translate-y-4" 
                : "max-h-12 opacity-100 transform translate-y-0"
            }`}>
              <div className="inline-flex items-center gap-2 border-l-2 border-primary pl-4 py-0.5">
                <span className="text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400 font-bold">
                  African talent. Local connection. Bigger possibilities.
                </span>
              </div>
            </div>
            
            {/* Hero Main Heading (Collapses on search) */}
            <div className={`transition-all duration-500 ease-in-out origin-top ${
              isSearchActive 
                ? "max-h-0 opacity-0 overflow-hidden transform -translate-y-6" 
                : "max-h-[300px] opacity-100 transform translate-y-0"
            }`}>
              <h1 className="font-serif text-5xl md:text-7xl font-extralight tracking-tight leading-none">
                Find talent. Build brands. <br />
                <span className="italic text-primary font-normal">Get things done.</span>
              </h1>
              
              <p className="max-w-md text-neutral-400 text-sm leading-relaxed font-light mt-4">
                From digital projects to hands-on services, discover people who bring your ideas to life. Born in Nigeria’s student community, KÓ WON is growing into a marketplace for independent talent and businesses across Africa.
              </p>
            </div>

            {/* Segmented Option Toggle (Upwork style) */}
            <div className={`transition-all duration-500 ease-in-out origin-top ${
              isSearchActive 
                ? "max-h-0 opacity-0 overflow-hidden mt-0" 
                : "max-h-16 opacity-100 mt-4"
            }`}>
              <div className="inline-flex bg-neutral-900 border border-border p-1">
                <button 
                  onClick={() => {
                    setActiveTab("showcase");
                    setIsSearchActive(false);
                  }}
                  className={`px-6 py-2 text-xs font-semibold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                    activeTab === "showcase" 
                      ? "bg-primary text-primary-foreground font-bold" 
                      : "text-neutral-400 hover:text-foreground"
                  }`}
                >
                  Hire Talent
                </button>
                <button 
                  onClick={() => {
                    setActiveTab("exchange");
                    setIsSearchActive(false);
                  }}
                  className={`px-6 py-2 text-xs font-semibold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                    activeTab === "exchange" 
                      ? "bg-primary text-primary-foreground font-bold" 
                      : "text-neutral-400 hover:text-foreground"
                  }`}
                >
                  Find Work
                </button>
              </div>
            </div>

            {/* Direct Search Bar (Elevates and animates width) */}
            <div className="space-y-2">
              {isSearchActive && (
                <span className="text-[10px] uppercase tracking-wider text-primary font-bold block animate-fade-in">
                  Search Directory Active
                </span>
              )}
              <div className={`flex items-center bg-card border border-border rounded-full p-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-500 ease-in-out ${
                isSearchActive ? "shadow-lg max-w-3xl border-primary" : "max-w-xl"
              }`}>
                <Search className="h-5 w-5 text-neutral-400 ml-4 shrink-0" />
                <input 
                  type="text" 
                  aria-label="Search services and talent"
                  placeholder={placeholder} 
                  className="w-full bg-transparent border-none outline-none text-sm text-foreground placeholder-neutral-400 px-3 py-2.5 rounded-full"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchActive(true)}
                />
                
                {isSearchActive && (
                  <button 
                    type="button"
                    onClick={() => {
                      setIsSearchActive(false);
                      setSearchQuery("");
                    }}
                    className="text-neutral-400 hover:text-primary px-3 text-xs uppercase tracking-wider font-semibold transition-colors shrink-0 mr-1"
                  >
                    Cancel
                  </button>
                )}
                
                <button 
                  onClick={() => {
                    setIsSearchActive(true);
                    document.getElementById("marketplace")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="bg-primary hover:bg-white hover:text-black text-primary-foreground font-semibold px-6 py-2.5 rounded-full text-xs uppercase tracking-wider transition-all duration-300 shrink-0"
                >
                  {activeTab === "showcase" ? "Find Talent" : "Find Work"}
                </button>
              </div>
            </div>

            {/* Trending skill tags (collapses on search) */}
            <div className={`transition-all duration-500 ease-in-out origin-top ${
              isSearchActive 
                ? "max-h-0 opacity-0 overflow-hidden mt-0" 
                : "max-h-16 opacity-100 mt-2"
            }`}>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-neutral-500">Trending:</span>
                {["Next.js", "Bespoke Senator", "Photoshoot", "Math Tutor"].map((tag) => (
                  <button 
                    key={tag}
                    onClick={() => {
                      setSearchQuery(tag);
                      setIsSearchActive(true);
                      document.getElementById("marketplace")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="px-2.5 py-1 bg-neutral-900 border border-border hover:border-primary hover:text-primary text-[10px] uppercase font-bold text-neutral-300 transition-all cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>



            {/* Trending Skills Ticker (Upwork style) */}
            <div className={`overflow-hidden border-t border-b border-border/40 py-3 mt-6 max-w-lg transition-all duration-500 ${isSearchActive ? "max-h-0 opacity-0 py-0 border-y-0" : "max-h-16 opacity-100"}`}>
              <div className="flex items-center gap-4 text-[9px] tracking-widest font-bold shrink-0 select-none overflow-x-auto scrollbar-none">
                <span className="text-primary uppercase shrink-0 font-serif font-black">EXPLORE SKILLS:</span>
                <div className="flex gap-6 shrink-0 animate-pulse text-neutral-400">
                  <span>WEB DEVELOPMENT</span>
                  <span>•</span>
                  <span>FASHION & CRAFTS</span>
                  <span>•</span>
                  <span>TUTORING</span>
                  <span>•</span>
                  <span>VIDEOGRAPHY</span>
                </div>
              </div>
            </div>

            {/* Micro Stats (Collapses on search) */}
            <div className={`flex gap-8 border-t border-border/80 pt-6 max-w-lg transition-all duration-500 origin-top ${
              isSearchActive 
                ? "max-h-0 opacity-0 overflow-hidden mt-0 pt-0 border-t-0" 
                : "max-h-24 opacity-100 mt-6"
            }`}>
              <div>
                <p className="text-2xl font-serif text-primary font-bold">Online</p>
                <p className="text-xs text-neutral-700 dark:text-neutral-400 uppercase tracking-wider font-semibold">Digital services</p>
              </div>
              <div className="border-l border-border h-10 my-auto"></div>
              <div>
                <p className="text-2xl font-serif text-primary font-bold">Local</p>
                <p className="text-xs text-neutral-700 dark:text-neutral-400 uppercase tracking-wider font-semibold">Hands-on skills</p>
              </div>
              <div className="border-l border-border h-10 my-auto"></div>
              <div>
                <p className="text-2xl font-serif text-primary font-bold">Africa</p>
                <p className="text-xs text-neutral-700 dark:text-neutral-400 uppercase tracking-wider font-semibold">Our next chapter</p>
              </div>
            </div>

          </div>

          {/* Right Asymmetric Gallery (Slides right and fades out on active search) */}
          <div className={`transition-all duration-700 ease-in-out ${
            isSearchActive 
              ? "lg:col-span-0 hidden opacity-0 pointer-events-none transform translate-x-12" 
              : "lg:col-span-5 grid grid-cols-2 gap-4 h-[480px] relative opacity-100 transform translate-x-0"
          }`}>
            <div className="space-y-4">
              <div className="h-56 bg-neutral-900 border border-border overflow-hidden relative group p-6 flex flex-col justify-end">
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
                <div className="absolute top-4 right-4 z-20 bg-primary/20 text-primary border border-primary/30 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase">
                  UI/UX Design
                </div>
                <div className="z-20">
                  <p className="font-serif text-lg text-white">Tunde Opeyemi</p>
                  <p className="text-xs text-neutral-300">University of Lagos</p>
                </div>
              </div>
              <div className="h-[200px] bg-neutral-800 border border-border overflow-hidden relative group p-6 flex flex-col justify-end">
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
                <div className="absolute top-4 right-4 z-20 bg-primary/20 text-primary border border-primary/30 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase">
                  Photography
                </div>
                <div className="z-20">
                  <p className="font-serif text-lg text-white">Aisha Mohammed</p>
                  <p className="text-xs text-neutral-300">Obafemi Awolowo Univ.</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-8">
              <div className="h-[200px] bg-neutral-800 border border-border overflow-hidden relative group p-6 flex flex-col justify-end">
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
                <div className="absolute top-4 right-4 z-20 bg-primary/20 text-primary border border-primary/30 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase">
                  Tailoring
                </div>
                <div className="z-20">
                  <p className="font-serif text-lg text-white">Chinwe Egwu</p>
                  <p className="text-xs text-neutral-300">University of Ibadan</p>
                </div>
              </div>
              <div className="h-56 bg-neutral-900 border border-border overflow-hidden relative group p-6 flex flex-col justify-end">
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
                <div className="absolute top-4 right-4 z-20 bg-primary/20 text-primary border border-primary/30 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase">
                  BeautyGlam
                </div>
                <div className="z-20">
                  <p className="font-serif text-lg text-white">Bolaji Salako</p>
                  <p className="text-xs text-neutral-300">University of Ilorin</p>
                </div>
              </div>
            </div>
            
            {/* Absolute Decorative Accents */}
            <div className="absolute -bottom-6 -left-6 h-12 w-12 border-b-2 border-l-2 border-primary z-0 hidden lg:block" />
            <div className="absolute -top-6 -right-6 h-12 w-12 border-t-2 border-r-2 border-primary z-0 hidden lg:block" />
          </div>
          
        </div>
      </section>



      {/* 4. THE MARKETPLACE HUB (The Showcase / The Exchange Toggle) */}
      <section id="marketplace" className={`px-6 lg:px-24 bg-background text-foreground flex-1 transition-all duration-500 ${isSearchActive ? "py-8" : "py-20"}`}>
        <div className="max-w-7xl mx-auto">
          
          {/* Header & Tabs */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <span className="text-xs uppercase tracking-widest text-primary font-bold">
                {isSearchActive ? "Filtered Search Results" : "Active Board"}
              </span>
              <h2 className="font-serif text-3xl md:text-5xl font-light mt-2">
                {isSearchActive && searchQuery ? `Showing Results for "${searchQuery}"` : "Direct Marketplace"}
              </h2>
            </div>
            
            {/* Dual Bidding Tabs */}
            <div className="inline-flex border border-border p-1 bg-background">
              <button 
                onClick={() => { setActiveTab("showcase"); setSelectedCategory("All"); }}
                className={`px-6 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  activeTab === "showcase" 
                    ? "bg-primary text-primary-foreground font-bold" 
                    : "text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800"
                }`}
              >
                The Showcase (Catalog)
              </button>
              <button 
                onClick={() => { setActiveTab("exchange"); setSelectedCategory("All"); }}
                className={`px-6 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  activeTab === "exchange" 
                    ? "bg-primary text-primary-foreground font-bold" 
                    : "text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800"
                }`}
              >
                The Exchange (Bids)
              </button>
            </div>
          </div>

          {/* Categories Horizontal Filters */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none border-b border-border/50">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider shrink-0 transition-all ${
                  selectedCategory === cat
                    ? "border-b-2 border-primary text-foreground font-bold"
                    : "text-neutral-500 dark:text-neutral-400 hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* VIEW A: THE SHOWCASE (Fiverr style, Catalog of Gigs) */}
          {activeTab === "showcase" && (
            <div>
              {filteredGigs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredGigs.map((gig) => {
                    const CategoryIcon = getCategoryIcon(gig.category);
                    const initials = getInitials(gig.artisan?.full_name);
                    const imageBg = "bg-gradient-to-tr from-neutral-800 to-neutral-900";
                    const artisanName = gig.artisan?.full_name || "Artisan";
                    const artisanSchool = gig.artisan?.school || "Campus";
                    const artisanRank = gig.artisan?.rank || "Bronze";

                    return (
                      <div 
                        key={gig.id} 
                        className="group relative bg-card text-card-foreground border border-border p-6 transition-all duration-500 hover:shadow-xl hover:border-primary flex flex-col justify-between"
                      >
                        <div>
                          {/* Banner background representation */}
                          <div className={`h-40 w-full ${imageBg} relative overflow-hidden mb-5 flex items-center justify-center`}>
                            {gig.image_url ? (
                              <img src={gig.image_url} alt={gig.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                            ) : (
                              <CategoryIcon className="h-12 w-12 text-white/40 group-hover:scale-110 transition-transform duration-500" />
                            )}
                            <div className="absolute top-3 left-3 bg-background border border-border text-[9px] font-bold tracking-wider px-2 py-0.5 uppercase">
                              {gig.category}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 mb-4">
                            {gig.artisan?.avatar_url ? (
                              <img src={gig.artisan.avatar_url} alt={artisanName} className="h-10 w-10 object-cover rounded-none border border-border" />
                            ) : (
                              <div className="h-10 w-10 bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                                {initials}
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <Link href={`/profile/${gig.artisan_id}`} className="text-sm font-bold text-foreground hover:text-primary transition-colors">
                                  {artisanName}
                                </Link>
                                <span className={`text-[8px] font-bold px-1.5 py-0.5 border ${
                                  artisanRank === "Gold Pro"
                                    ? "bg-amber-500/10 text-amber-800 dark:text-amber-400 border-amber-500/20"
                                    : artisanRank === "Silver"
                                    ? "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20"
                                    : "bg-orange-500/10 text-orange-800 dark:text-orange-400 border-orange-500/20"
                                }`}>
                                  {artisanRank}
                                </span>
                              </div>
                              <p className="text-[10px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1 mt-0.5">
                                <MapPin className="h-3 w-3 shrink-0 text-primary" />
                                {artisanSchool}
                              </p>
                            </div>
                          </div>

                          <Link href={`/gig/${gig.id}`}>
                            <h3 className="font-serif text-lg font-normal text-foreground leading-tight line-clamp-2 hover:text-primary transition-colors cursor-pointer">
                              {gig.title}
                            </h3>
                          </Link>

                          {/* Skill Tags */}
                          <div className="flex flex-wrap gap-1.5 mt-4">
                            {(gig.skills || []).map((skill, index) => (
                              <span key={index} className="text-[9px] font-medium bg-neutral-100 dark:bg-neutral-900 border border-border text-neutral-600 dark:text-neutral-400 px-2 py-0.5">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-border mt-6 pt-4">
                          <div>
                            <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-semibold">Starting At</span>
                            <p className="text-lg font-bold text-foreground font-serif">₦{gig.starting_price.toLocaleString()}</p>
                          </div>
                          
                          <Link href={`/gig/${gig.id}`} className="flex items-center gap-1 bg-foreground text-background dark:bg-neutral-900 dark:text-white border border-border px-4 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-300">
                            Book Gig
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-20 border border-dashed border-border bg-neutral-50 dark:bg-neutral-900">
                  <HelpCircle className="h-12 w-12 text-neutral-400 mx-auto mb-4" />
                  <h3 className="text-lg font-serif">No Gigs Found</h3>
                  <p className="text-sm text-neutral-400 max-w-xs mx-auto mt-2">No service listings match that category or search yet.</p>
                </div>
              )}
            </div>
          )}

          {/* VIEW B: THE EXCHANGE (Upwork style, Client post bids) */}
          {activeTab === "exchange" && (
            <div className="space-y-6">
              {filteredProjects.length > 0 ? (
                filteredProjects.map((project) => {
                  const clientName = project.client?.company_name || project.client?.full_name || "Client";
                  const proposalsCount = Array.isArray(project.proposals)
                    ? project.proposals.length > 0 && typeof project.proposals[0] === "object" && "count" in project.proposals[0]
                      ? (project.proposals[0] as { count: number }).count
                      : project.proposals.length
                    : 0;

                  return (
                    <div 
                      key={project.id} 
                      className="border border-border bg-card text-card-foreground p-6 lg:p-8 hover:border-primary transition-all duration-300 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                    >
                      <div className="space-y-3 max-w-2xl">
                        <div className="flex items-center gap-3">
                          <span className="bg-primary/10 text-primary border border-primary/30 text-[9px] font-bold tracking-wider uppercase px-2 py-0.5">
                            {project.category}
                          </span>
                          <span className="text-[10px] text-neutral-400 font-semibold tracking-wider uppercase">
                            {project.school_limit}
                          </span>
                        </div>
                        
                        <Link href={`/project/${project.id}`}>
                          <h3 className="font-serif text-xl font-bold hover:text-primary transition-colors cursor-pointer">
                            {project.title}
                          </h3>
                        </Link>
                        
                        <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed font-light line-clamp-3">
                          {project.description}
                        </p>
                        
                        <div className="flex items-center gap-4 text-xs text-neutral-400">
                          <span>Posted by: <Link href={`/profile/${project.client_id}`} className="text-foreground hover:text-primary font-bold transition-colors">{clientName}</Link></span>
                          <span>•</span>
                          <span>{project.deadline_days} days left to apply</span>
                        </div>
                      </div>

                      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center border-t lg:border-t-0 border-border lg:border-l lg:pl-8 pt-4 lg:pt-0 gap-4 shrink-0 min-w-[200px]">
                        <div className="text-left lg:text-right">
                          <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-semibold">Budget</span>
                          <p className="text-2xl font-serif font-bold text-foreground">₦{project.budget.toLocaleString()}</p>
                          <p className="text-[10px] text-neutral-400 mt-0.5">{proposalsCount} proposal{proposalsCount !== 1 ? "s" : ""} submitted</p>
                        </div>

                        <Link href={`/project/${project.id}`} className="bg-primary text-primary-foreground font-semibold uppercase text-xs tracking-wider px-6 py-3 hover:bg-foreground hover:text-background transition-all duration-300">
                          Pitch Proposal
                        </Link>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-20 border border-dashed border-border bg-card text-card-foreground">
                  <HelpCircle className="h-12 w-12 text-neutral-400 mx-auto mb-4" />
                  <h3 className="text-lg font-serif">No Active Projects</h3>
                  <p className="text-sm text-neutral-400 max-w-xs mx-auto mt-2">There are no client bids listed under this category right now.</p>
                </div>
              )}

              {/* Client CTAs */}
              <div className="border border-border bg-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4 mt-12">
                <div>
                  <h4 className="font-serif text-lg font-bold">Have a custom task or craft project?</h4>
                  <p className="text-xs text-muted-foreground">Share your brief and invite independent talent to pitch their ideas.</p>
                </div>
                <Link href="/auth/signup" className="flex items-center gap-2 bg-foreground text-background font-semibold uppercase text-xs tracking-wider px-6 py-3 hover:bg-primary hover:text-primary-foreground transition-all duration-300">
                  <Plus className="h-4 w-4" />
                  Post a Project
                </Link>
              </div>
            </div>
          )}

        </div>
      </section>

      <section id="value" className={`bg-secondary text-secondary-foreground py-20 px-6 lg:px-24 ${isSearchActive ? "hidden" : ""}`}>
        <div className="max-w-7xl mx-auto">
          <span className="text-xs uppercase tracking-widest text-primary font-bold">Same roots. A wider horizon.</span>
          <h2 className="font-serif text-3xl md:text-5xl font-light mt-4 max-w-2xl">More ways to work. More room to grow.</h2>
          <p className="text-sm leading-relaxed text-muted-foreground mt-6 max-w-2xl">Affordability and student entrepreneurship remain at our heart. Our next chapter opens that opportunity to independent professionals and businesses, online and in your neighbourhood.</p>
          <div className="grid md:grid-cols-3 gap-6 mt-10">
            {[
              { title: "Find the right service", description: "Explore our live listings for digital expertise, creative work, and practical skills close to home.", label: "Browse services", href: "#marketplace", status: "Explore today" },
              { title: "Make your skills count", description: "A place for students and independent talent to connect with clients and discover project opportunities.", label: "Offer your skills", href: "/auth/signup", status: "Join the community" },
              { title: "Give your brand a home", description: "Planned business profiles will showcase your brand, portfolio, and services—not just the jobs you want to fill.", label: "Explore the business roadmap", href: "#roadmap", status: "Coming next" },
            ].map((item) => (
              <div key={item.title} className="border border-border bg-background p-8 flex flex-col items-start gap-5">
                <span className="text-[10px] uppercase tracking-widest text-primary font-bold">{item.status}</span>
                <h3 className="font-serif text-2xl">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed flex-1">{item.description}</p>
                <Link href={item.href} className="text-sm font-semibold text-primary inline-flex items-center gap-2">{item.label}<ArrowUpRight className="h-4 w-4" /></Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="roadmap" className={`py-20 px-6 lg:px-24 border-y border-border ${isSearchActive ? "hidden" : ""}`}>
        <div className="max-w-7xl mx-auto">
          <span className="text-xs uppercase tracking-widest text-primary font-bold">The next chapter · Planned features</span>
          <h2 className="font-serif text-3xl md:text-5xl font-light mt-4">Built around visibility. Designed for trust.</h2>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl mt-6">These capabilities are part of our direction, not a promise that they are available today. Rollout details and supported markets will be shared as they are ready.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
            {[
              ["Individual & business profiles", "A dedicated identity for your skills or your business, with space to showcase your brand and services."],
              ["Verification that helps you stand out", "Business checks, potentially including CAC registration in Nigeria or relevant local documents, with higher search visibility for verified businesses."],
              ["Payment protection", "Proposed escrow holds a client’s payment until agreed work is approved, with release terms and dispute handling to be defined before launch."],
              ["Reviews, reporting & safety", "Planned reviews and reporting tools to help people make informed choices and flag concerns, supported by clear community standards."],
              ["A little help from AI", "Planned tools to refine listing descriptions and improve product photos, so your work can make a stronger first impression."],
              ["From Nigeria, toward Africa", "Growing beyond our Nigerian beginnings, with online work and local services in more African markets as support becomes available."],
            ].map(([title, description]) => (
              <div key={title} className="border border-border p-7 space-y-4 bg-card">
                <Sparkles className="h-5 w-5 text-primary" />
                <h3 className="font-serif text-xl">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
          <div id="plans" className="mt-10 border border-primary/30 bg-primary/5 p-8 grid md:grid-cols-2 gap-8 scroll-mt-24">
            <div><span className="text-xs uppercase tracking-widest text-primary font-bold">Planned pricing approach</span><h3 className="font-serif text-2xl mt-3">Flexible ways to grow.</h3></div>
            <p className="text-sm text-muted-foreground leading-relaxed">We are exploring subscriptions for additional tools and visibility, alongside transaction-based fees. Prices, inclusions, and payment terms are not yet announced and will be shown clearly before you commit.</p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className={`bg-neutral-950 text-white py-20 px-6 lg:px-24 ${isSearchActive ? "hidden" : ""}`}>
        <div className="max-w-7xl mx-auto">
          <span className="text-xs uppercase tracking-widest text-primary font-bold">Start with a connection</span>
          <h2 className="font-serif text-3xl md:text-5xl font-light mt-4">Good work starts with a conversation.</h2>
          <div className="grid md:grid-cols-3 gap-10 mt-12">
            {[
              ["01", "Discover", "Browse service listings or explore open project briefs in the marketplace."],
              ["02", "Connect", "Review a provider’s profile or a project’s requirements and discuss the scope, location, and timing."],
              ["03", "Agree on the details", "Set clear expectations before starting. Our planned trust and payment tools will add more support as they launch."],
            ].map(([step, title, description]) => (
              <div key={step} className="space-y-4"><span className="font-serif text-5xl text-primary/50">{step}</span><h3 className="font-serif text-2xl">{title}</h3><p className="text-sm text-neutral-400 leading-relaxed">{description}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CALL TO ACTION (CTA) */}
      <section className={`bg-primary text-primary-foreground py-20 px-6 lg:px-24 text-center transition-all duration-500 ${isSearchActive ? "hidden opacity-0 pointer-events-none" : "opacity-100"}`}>
        <ScrollAnimate variant="fade-scale">
          <div className="max-w-4xl mx-auto space-y-8">
            <h2 className="font-serif text-4xl md:text-6xl font-light">
              Your next opportunity starts here.
            </h2>
            <p className="max-w-xl mx-auto text-sm opacity-90 leading-relaxed">
              Find a service, turn your skills into opportunity, or be part of our next chapter for African businesses. Students, you will always belong here.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link 
                href="/auth/signup"
                className="bg-foreground text-background font-semibold uppercase text-xs tracking-wider px-8 py-4 hover:bg-neutral-900 transition-colors inline-block"
              >
                Find Talents
              </Link>
              <Link 
                href="/auth/signup"
                className="border border-foreground text-foreground font-semibold uppercase text-xs tracking-wider px-8 py-4 hover:bg-foreground hover:text-background transition-colors inline-block"
              >
                List Your Services
              </Link>
            </div>
          </div>
        </ScrollAnimate>
      </section>
      </main>

      {/* 7. FOOTER */}
      <footer className="bg-neutral-950 text-neutral-400 py-16 px-6 lg:px-24 border-t border-neutral-900">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
          
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <h3 className="font-serif text-2xl text-white font-bold tracking-widest">KÓ WON</h3>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Born on campus. Built for bigger possibilities. Connecting skills, services, and ambition as we grow from Nigeria toward Africa.
            </p>
            <div className="text-[10px] text-primary bg-primary/10 border border-primary/20 inline-block px-2 py-0.5 font-bold uppercase tracking-wider">
              Yoruba: It’s Affordable
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-white text-xs font-bold uppercase tracking-wider">Marketplace</h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#marketplace" className="hover:text-primary transition-colors">The Showcase (Catalog)</a></li>
              <li><a href="#marketplace" className="hover:text-primary transition-colors">The Exchange (Bids)</a></li>
              <li><a href="#marketplace" className="hover:text-primary transition-colors">Creative portfolios</a></li>
              <li><a href="#marketplace" className="hover:text-primary transition-colors">Explore services</a></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-white text-xs font-bold uppercase tracking-wider">Information</h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#how-it-works" className="hover:text-primary transition-colors">How it works</a></li>
              <li><a href="#value" className="hover:text-primary transition-colors">Trust roadmap</a></li>
              <li><a href="#plans" className="hover:text-primary transition-colors">Planned pricing</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Support Channels</a></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-white text-xs font-bold uppercase tracking-wider">Mission Statement</h4>
            <p className="text-xs text-neutral-400 leading-relaxed italic">
              “To make talent and opportunity more accessible, helping students, independent professionals, and businesses grow through affordable services and meaningful connections.”
            </p>
          </div>

        </div>

        <div className="max-w-7xl mx-auto border-t border-neutral-900 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-neutral-400">
          <p>© {new Date().getFullYear()} KÓ WON. All rights reserved across Nigeria and Africa.</p>
          <p className="flex gap-4 mt-4 md:mt-0">
            <a href="#" className="hover:text-white transition-colors">Terms of Use</a>
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
          </p>
        </div>
      </footer>

    </div>
  );
}
