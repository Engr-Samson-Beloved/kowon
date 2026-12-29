"use client";
import BackToDiscover from "@/components/discovery/back-to-discover";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/components/supabase-client";
import Navbar from "@/components/navbar";
import ResponsiveImage from "@/components/responsive-image";
import CoinLoader from "@/components/coin-loader";
import EnquiryActions from "@/components/enquiry-actions";
import ReportButton from "@/components/report-button";
import brandStyles from "@/components/brand.module.css";
import publicStyles from "@/components/public-pages.module.css";
import { fetchPublicProfilesMap, getStorefrontPath, isProviderRole } from "@/lib/auth-helpers";
import { storefrontUrl } from "@/lib/storefront-domain";
import { DELIVERY_MODE_LABELS } from "@/lib/types";
import type { Profile, Gig, Product, Review, Project } from "@/lib/types";
import {
  Star,
  MapPin,
  GraduationCap,
  ExternalLink,
  Shield,
  ShieldCheck,
  Briefcase,
  Building2,
  Package,
  MessageSquare,
  Edit3,
  Award,
  AlertCircle,
  Phone,
  Globe,
  Clock,
  ChevronRight,
  Share2,
  Check,
  ImageIcon,
  Truck,
} from "lucide-react";

type Tab = "overview" | "gigs" | "products" | "gallery" | "reviews" | "projects";

const RANK_COLORS: Record<string, string> = {
  Bronze: "bg-amber-700/20 text-amber-600 border-amber-700/30",
  Silver: "bg-neutral-400/20 text-stone-600 border-neutral-400/30",
  "Gold Pro": "bg-yellow-500/20 text-yellow-600 border-yellow-500/30",
};

interface PublicProfileViewProps {
  identifier: string;
  mode: "id" | "slug";
  initialProfile?: Profile | null;
  initialGigs?: Gig[];
  initialProducts?: Product[];
  standalone?: boolean;
}

export default function PublicProfileView({
  identifier,
  mode,
  initialProfile,
  initialGigs = [],
  initialProducts = [],
  standalone: isStandalone,
}: PublicProfileViewProps) {
  const [profile, setProfile] = useState<Profile | null>(initialProfile || null);
  const [loading, setLoading] = useState(!initialProfile);
  const [notFound, setNotFound] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [gigs, setGigs] = useState<Gig[]>(initialGigs);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [reviews, setReviews] = useState<(Review & { reviewer?: Profile })[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  const [activeTab, setActiveTab] = useState<Tab>(() =>
    initialProfile?.role === "business" ? "overview" : initialGigs.length === 0 && initialProducts.length > 0 ? "products" : "gigs",
  );
  const standalone = isStandalone ?? (typeof window !== "undefined" && /^[a-z0-9-]+\.kowon\.ng$/i.test(window.location.hostname) && !/^(app|www)\.kowon\.ng$/i.test(window.location.hostname));

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setCurrentUserId(user?.id ?? null);

      let profileData: Profile | null = null;
      if (mode === "slug") {
        const { data } = await supabase
          .from("public_profiles")
          .select("*")
          .eq("slug", identifier)
          .maybeSingle();
        profileData = (data as Profile) || null;
        if (!profileData) {
          const { data: byId } = await supabase
            .from("public_profiles")
            .select("*")
            .eq("id", identifier)
            .maybeSingle();
          profileData = (byId as Profile) || null;
        }
      } else {
        const { data } = await supabase
          .from("public_profiles")
          .select("*")
          .eq("id", identifier)
          .maybeSingle();
        profileData = (data as Profile) || null;
      }

      if (!profileData && user && mode === "id" && user.id === identifier) {
        const { data: ownProfile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();
        profileData = (ownProfile as Profile) || null;
      }

      if (profileData && !profileData.storefront_published && user?.id !== profileData.id) profileData = null;

      if (!profileData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setProfile(profileData);
      const pid = profileData.id;
      const isProvider = isProviderRole(profileData.role);

      if (isProvider) {
        const [{ data: gigsData }, { data: productsData }, { data: reviewsData }, { data: projectsData }] =
          await Promise.all([
            supabase
              .from("gigs")
              .select("*")
              .eq("artisan_id", pid)
              .eq("is_active", true)
              .neq("status", "draft")
              .neq("status", "archived")
              .order("created_at", { ascending: false }),
            supabase
              .from("products")
              .select("*")
              .eq("artisan_id", pid)
              .eq("is_active", true)
              .neq("status", "draft")
              .neq("status", "archived")
              .order("created_at", { ascending: false }),
            supabase
              .from("reviews")
              .select("*")
              .eq("reviewee_id", pid)
              .or("is_hidden.is.null,is_hidden.eq.false")
              .order("created_at", { ascending: false }),
            supabase
              .from("projects")
              .select("*, proposals(count)")
              .eq("client_id", pid)
              .eq("status", "open")
              .order("created_at", { ascending: false }),
          ]);

        void supabase.rpc("record_public_view", {
          p_target_type: "profile",
          p_target_id: pid,
        });

        const loadedGigs = (gigsData || []) as Gig[];
        const loadedProducts = (productsData || []) as Product[];
        const rawReviews = (reviewsData || []) as Review[];
        const reviewerMap = await fetchPublicProfilesMap(rawReviews.map((r) => r.reviewer_id));

        setGigs(loadedGigs);
        setProducts(loadedProducts);
        setReviews(rawReviews.map((r) => ({ ...r, reviewer: reviewerMap[r.reviewer_id] })));
        setProjects((projectsData || []) as Project[]);

        if (profileData.role === "business" && loadedGigs.length === 0 && loadedProducts.length === 0) {
          setActiveTab("overview");
        } else if (loadedGigs.length === 0 && loadedProducts.length > 0) {
          setActiveTab("products");
        } else {
          setActiveTab("gigs");
        }
      } else {
        const { data: projectsData } = await supabase
          .from("projects")
          .select("*, proposals(count)")
          .eq("client_id", pid)
          .eq("status", "open")
          .order("created_at", { ascending: false });
        setProjects((projectsData || []) as Project[]);
        setActiveTab("overview");
      }

      setLoading(false);
    };

    void load();
  }, [identifier, mode]);

  const isOwn = Boolean(currentUserId && profile && currentUserId === profile.id);

  const handleCopyShareLink = async () => {
    if (!profile) return;
    const sharePath = getStorefrontPath(profile);
    const fullUrl = profile.slug && profile.storefront_published
      ? storefrontUrl(profile.slug)
      : `https://kowon.ng${sharePath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  if (loading) {
    return (
      <div className={`${brandStyles.market} ${brandStyles.storefront} min-h-screen bg-background text-foreground`}>
        <Navbar />
        <div className="flex items-center justify-center h-[60vh]">
          <CoinLoader label="Loading storefront" />
        </div>
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className={`${brandStyles.market} ${brandStyles.storefront} min-h-screen bg-background text-foreground`}>
        <Navbar />
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
          <AlertCircle className="h-10 w-10 text-stone-600" />
          <p className="text-sm text-stone-600">Storefront or profile not found.</p>
          <Link
            href="/marketplace"
            className="bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-2 hover:bg-foreground hover:text-background transition-colors"
          >
            Explore Marketplace
          </Link>
        </div>
      </div>
    );
  }

  const isBusiness = profile.role === "business" || profile.role === "client";
  const isProvider = isProviderRole(profile.role);
  const displayName = isBusiness ? profile.company_name || profile.full_name || "Business" : profile.full_name || "Member";
  const gallery = profile.gallery_urls || [];

  const providerTabs: { key: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    ...(profile.role === "business"
      ? [{ key: "overview" as Tab, label: "Overview", icon: <Building2 className="h-3.5 w-3.5" /> }]
      : []),
    { key: "gigs", label: "Services", icon: <Briefcase className="h-3.5 w-3.5" />, count: gigs.length },
    { key: "products", label: "Products", icon: <Package className="h-3.5 w-3.5" />, count: products.length },
    ...(gallery.length > 0
      ? [{ key: "gallery" as Tab, label: "Completed work", icon: <ImageIcon className="h-3.5 w-3.5" />, count: gallery.length }]
      : []),
    { key: "reviews", label: "Reviews", icon: <MessageSquare className="h-3.5 w-3.5" />, count: reviews.length },
    ...(projects.length > 0
      ? [{ key: "projects" as Tab, label: "Open Projects", icon: <Briefcase className="h-3.5 w-3.5" />, count: projects.length }]
      : []),
  ];

  const customerTabs: { key: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: "overview", label: isBusiness ? "Business Overview" : "Overview", icon: <Building2 className="h-3.5 w-3.5" /> },
    { key: "projects", label: "Open Projects", icon: <Briefcase className="h-3.5 w-3.5" />, count: projects.length },
  ];

  const tabs = isProvider ? providerTabs : customerTabs;

  const renderStars = (rating: number) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-3 w-3 ${
            star <= Math.round(rating) ? "text-yellow-400 fill-yellow-400" : "text-neutral-400"
          }`}
        />
      ))}
    </div>
  );

  return (
    <div className={`${brandStyles.market} ${brandStyles.storefront} ${profile.storefront_theme === "indigo" ? brandStyles.storefrontIndigo : profile.storefront_theme === "forest" ? brandStyles.storefrontForest : ""} min-h-screen bg-background text-foreground`}>
      {!standalone && <Navbar />}

      <main className="app-container w-full px-4 sm:px-6 lg:px-8 py-12">
        <BackToDiscover />
        {isOwn && !profile.storefront_published && <div role="status" className="mb-6 border border-amber-300 bg-amber-50 p-4 text-sm"><strong>Your storefront is a private preview.</strong><p>Publish it to appear in Discover and let everyone visit your storefront.</p><Link href="/profile/edit" className="underline font-semibold">Edit and publish storefront ↗</Link></div>}
        {isBusiness ? <header className={publicStyles.businessHero}>
          <div className={publicStyles.businessIntro}><p className={publicStyles.eyebrow}>{profile.skill_category || "Independent business"}</p><h1>{displayName}</h1>{profile.location && <p className={publicStyles.location}><MapPin size={16}/>{profile.location}</p>}{profile.bio && <p className={publicStyles.introText}>{profile.bio}</p>}<a href="#published-work" className={publicStyles.primaryAction} onClick={() => setActiveTab(products.length ? "products" : gigs.length ? "gigs" : "overview")}>{products.length ? "Explore products" : gigs.length ? "Explore services" : "Explore our business"} <ChevronRight size={17}/></a></div>
          <div className={publicStyles.businessImages}>{(gallery.length > 0 || products.some(p => p.image_url)) ? Array.from(new Set([...gallery, ...products.map(p => p.image_url).filter((u): u is string => Boolean(u))])).slice(0,3).map((url,index) => <ResponsiveImage key={url} src={url} alt={`${displayName}: work and products, photo ${index + 1}`} width={1400} height={1000} sizes="(max-width: 760px) 100vw, 66vw" loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "auto"}/>) : <div className={publicStyles.imageFallback}>{profile.avatar_url ? <ResponsiveImage src={profile.avatar_url} alt={`${displayName} logo`} width={320} height={320} sizes="160px"/> : <Building2 size={42}/>}</div>}{profile.avatar_url && <div className={publicStyles.businessMark}><ResponsiveImage src={profile.avatar_url} alt={`${displayName} logo`} width={160} height={160} sizes="56px"/></div>}</div>
        </header> : <header className={publicStyles.portfolioHero}>
          <div className={publicStyles.portfolioCopy}><p className={publicStyles.eyebrow}>Portfolio {profile.skill_category && ` · ${profile.skill_category}`}</p><h1>{displayName}</h1>{profile.location && <p className={publicStyles.location}><MapPin size={16}/>{profile.location}</p>}{profile.bio && <p className={publicStyles.introText}>{profile.bio}</p>}<a href="#published-work" className={publicStyles.portfolioAction} onClick={() => setActiveTab(gallery.length ? "gallery" : gigs.length ? "gigs" : products.length ? "products" : "gigs")}>Explore my work <ChevronRight size={17}/></a></div>
          <div className={publicStyles.portfolioPortrait}>{profile.avatar_url ? <ResponsiveImage src={profile.avatar_url} alt={displayName} width={400} height={400} sizes="(max-width: 760px) 88px, 200px"/> : <div className={publicStyles.portraitFallback}>{displayName.substring(0,2).toUpperCase()}</div>}</div>
          {gallery[0] && <div className={publicStyles.portfolioWork}><ResponsiveImage src={gallery[0]} alt={`Work by ${displayName}`} width={1400} height={700} sizes="(max-width: 760px) 100vw, 100vw"/><span>Selected work</span></div>}
        </header>}

        <div className={brandStyles.storefrontIntro}><span>{standalone ? displayName : "THE KÒ WÓN COMMUNITY"}</span><span>Good work starts with people. ✳</span></div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-7xl mx-auto">
          {/* Left Column — Storefront Card */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-card rounded-2xl border border-border p-6">
              <div className="flex flex-col items-center text-center">
                <div className="h-24 w-24 rounded-full bg-stone-100 border-2 border-border overflow-hidden mb-4">
                  {profile.avatar_url ? (
                    <ResponsiveImage
                      src={profile.avatar_url}
                      alt={displayName}
                      width={192}
                      height={192}
                      sizes="96px"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-2xl font-bold text-primary">
                      {displayName.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>

                <h2 className="font-sans text-2xl font-bold">{displayName}</h2>
                {isBusiness && profile.company_name && profile.full_name && (
                  <p className="text-sm text-stone-600 mt-1">Contact: {profile.full_name}</p>
                )}

                {profile.school && (
                  <div className="flex items-center gap-1.5 text-stone-600 text-sm mt-1.5">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {profile.school}
                  </div>
                )}

                {profile.skill_category && (
                  <p className="text-sm text-primary font-semibold mt-1">{profile.skill_category}</p>
                )}

                {/* Verification & Role Badges */}
                <div className="flex items-center gap-2 mt-3 flex-wrap justify-center">
                  <span className="bg-primary/15 text-primary border border-primary/30 text-xs font-bold px-2.5 py-0.5 flex items-center gap-1">
                    {isBusiness ? (
                      <>
                        <Building2 className="h-3 w-3" />
                        Business Storefront
                      </>
                    ) : profile.role === "talent" || profile.role === "student" ? (
                      <>
                        <Award className="h-3 w-3" />
                        Independent Talent
                      </>
                    ) : (
                      "Customer"
                    )}
                  </span>

                  {(profile.business_verified || (isBusiness && profile.is_verified)) && (
                    <span
                      title="Business documents reviewed by KÒ WÓN"
                      className="bg-green-500/15 text-green-700 border border-green-500/30 text-xs font-bold px-2 py-0.5 flex items-center gap-1"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      Business Verified
                    </span>
                  )}

                  {(profile.identity_verified || (!isBusiness && profile.is_verified)) && (
                    <span
                      title="Identity documents reviewed by KÒ WÓN"
                      className="bg-green-500/15 text-green-700 border border-green-500/30 text-xs font-bold px-2 py-0.5 flex items-center gap-1"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      ID Verified
                    </span>
                  )}

                  {!profile.is_verified && !profile.identity_verified && !profile.business_verified && (
                    <span className="bg-stone-100 text-stone-600 border border-border text-xs font-semibold px-2 py-0.5 flex items-center gap-1">
                      <Shield className="h-3 w-3" />
                      Standard Profile
                    </span>
                  )}

                  {isProvider && profile.rank && profile.rank !== "Bronze" && (
                    <span className={`text-xs font-bold px-2 py-0.5 border flex items-center gap-1 ${RANK_COLORS[profile.rank] || RANK_COLORS.Bronze}`}>
                      <Award className="h-2.5 w-2.5" />
                      {profile.rank}
                    </span>
                  )}
                </div>

                {isProvider && (
                  <div className="flex items-center gap-2 mt-3">
                    {renderStars(profile.avg_rating)}
                    <span className="text-sm text-stone-600">
                      {profile.avg_rating.toFixed(1)} ({profile.total_reviews})
                    </span>
                  </div>
                )}

                <div className="w-full space-y-2.5 mt-5">
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="w-full border border-border hover:border-primary text-sm font-semibold px-4 py-2 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copiedLink ? <Check className="h-4 w-4 text-green-600" /> : <Share2 className="h-4 w-4" />}
                    {copiedLink ? "Link copied" : isBusiness ? "Share storefront" : "Share portfolio"}
                  </button>

                  {!isOwn && (
                    <EnquiryActions
                      recipientId={profile.id}
                      recipientName={displayName}
                      listingType="profile"
                      listingId={profile.id}
                      listingTitle={displayName}
                      whatsappNumber={profile.whatsapp_number || profile.phone}
                      whatsappEnabled={profile.whatsapp_enabled}
                    />
                  )}

                  {isOwn && (
                    <Link
                      href="/profile/edit"
                      className="bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-2.5 hover:bg-foreground hover:text-background transition-colors cursor-pointer flex items-center gap-2 w-full justify-center"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {isBusiness ? "Edit Storefront" : "Edit Profile"}
                    </Link>
                  )}
                </div>

                {!isOwn && (
                  <div className="mt-4 pt-3 border-t border-border w-full flex justify-center">
                    <ReportButton targetType="profile" targetId={profile.id} targetLabel={displayName} />
                  </div>
                )}
              </div>
            </div>

            {profile.bio && (
              <div className="bg-card rounded-2xl border border-border p-6">
                <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block mb-3">
                  About
                </span>
                <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">
                  {profile.bio}
                </p>
              </div>
            )}

            {/* Availability & Delivery Details */}
            <div className="bg-card rounded-2xl border border-border p-6">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block mb-3">
                Details & Contact
              </span>
              <div className="space-y-2.5">
                {profile.location && (
                  <div className="flex items-center gap-2 text-sm text-stone-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>{profile.location}{profile.service_area ? ` · Serves ${profile.service_area}` : ""}</span>
                  </div>
                )}
                {!profile.location && profile.service_area && (
                  <div className="flex items-center gap-2 text-sm text-stone-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>Serves {profile.service_area}</span>
                  </div>
                )}
                {profile.delivery_mode && (
                  <div className="flex items-center gap-2 text-sm text-stone-600">
                    <Truck className="h-3.5 w-3.5 shrink-0" />
                    <span>{DELIVERY_MODE_LABELS[profile.delivery_mode] || profile.delivery_mode}</span>
                  </div>
                )}
                {profile.operating_hours && (
                  <div className="flex items-center gap-2 text-sm text-stone-600">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>Hours: {profile.operating_hours}</span>
                  </div>
                )}
                {profile.phone && (
                  <div className="flex items-center gap-2 text-sm text-stone-600">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    {profile.phone}
                  </div>
                )}
                {profile.portfolio_url && (
                  <a
                    href={profile.portfolio_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-primary hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5 shrink-0" />
                    {isBusiness ? "Business Website" : "Portfolio"}
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                )}
                {profile.created_at && (
                  <div className="flex items-center gap-2 text-sm text-stone-600">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    Joined {new Date(profile.created_at).toLocaleDateString("en-NG", { year: "numeric", month: "short" })}
                  </div>
                )}
              </div>
            </div>

            {profile.skills && profile.skills.length > 0 && (
              <div className="bg-card rounded-2xl border border-border p-6">
                <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block mb-3">
                  {isBusiness ? "Specialties & Focus Areas" : "Skills"}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="bg-primary/15 text-primary border border-primary/25 text-xs font-bold px-2.5 py-1"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* Right Column — Storefront Tabs */}
          <section id="published-work" className="lg:col-span-8 space-y-6">
            <div className="flex items-center gap-1 border-b border-border overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  aria-pressed={activeTab === tab.key}
                  className={`flex items-center gap-1.5 text-sm normal-case tracking-normal font-bold px-4 py-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === tab.key
                      ? "border-primary text-primary"
                      : "border-transparent text-stone-600 hover:text-foreground"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                  {tab.count !== undefined && (
                    <span className="text-sm ml-1 text-stone-600">{tab.count}</span>
                  )}
                </button>
              ))}
            </div>

            {activeTab === "overview" && (
              <div className="space-y-4">
                <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-primary block mb-1">
                        {isBusiness ? "Business Storefront" : "Member Profile"}
                      </span>
                      <h2 className="font-sans text-xl font-bold">{displayName}</h2>
                      {profile.skill_category && (
                        <p className="text-sm text-stone-600 mt-0.5">{profile.skill_category}</p>
                      )}
                    </div>
                    {isOwn && (
                      <Link
                        href="/profile/edit"
                        className="border border-border text-sm font-semibold px-3.5 py-2 hover:border-primary transition-colors shrink-0"
                      >
                        Edit details
                      </Link>
                    )}
                  </div>

                  <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">
                    {profile.bio ||
                      (isOwn
                        ? "Add a short description about your storefront and work so customers know how you can help."
                        : "No overview added yet.")}
                  </p>

                  {gigs.length > 0 || products.length > 0 ? (
                    <div className="pt-3 border-t border-border flex flex-wrap gap-3">
                      {gigs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("gigs")}
                          className="text-sm font-bold text-primary underline cursor-pointer"
                        >
                          Browse {gigs.length} service{gigs.length === 1 ? "" : "s"} →
                        </button>
                      )}
                      {products.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("products")}
                          className="text-sm font-bold text-primary underline cursor-pointer"
                        >
                          Browse {products.length} product{products.length === 1 ? "" : "s"} →
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            {activeTab === "gigs" && (
              <div className="space-y-4">
                {gigs.length === 0 ? (
                  <EmptyState icon={<Briefcase className="h-8 w-8" />} message="No services listed yet." />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {gigs.map((gig) => (
                      <Link
                        key={gig.id}
                        href={`/gig/${gig.id}`}
                        className="bg-card rounded-2xl border border-border p-5 hover:bg-stone-50 transition-colors group block"
                      >
                        {gig.image_url && (
                          <div className={brandStyles.productPhoto}>
                            <ResponsiveImage
                              src={gig.image_url}
                              alt={gig.title}
                              width={900}
                              height={700}
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        )}
                        <p className="text-xs uppercase tracking-wider text-stone-600 font-bold mb-1">
                          {gig.category}
                        </p>
                        <h3 className="text-sm font-semibold group-hover:text-primary transition-colors line-clamp-2">
                          {gig.title}
                        </h3>
                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center gap-1">
                            {renderStars(gig.avg_rating)}
                            <span className="text-xs text-stone-600">({gig.total_reviews})</span>
                          </div>
                          <span className="text-sm font-bold text-primary">
                            {gig.pricing_type === "quote"
                              ? "Request quote"
                              : gig.pricing_type === "fixed"
                                ? `₦${gig.starting_price.toLocaleString()}`
                                : `From ₦${gig.starting_price.toLocaleString()}`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-2 text-xs text-stone-600">
                          <span>{gig.duration_label || `${gig.delivery_days} day delivery`}</span>
                          <span>{DELIVERY_MODE_LABELS[gig.delivery_mode] || "Online & In-person"}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "products" && (
              <div className="space-y-4">
                {products.length === 0 ? (
                  <EmptyState icon={<Package className="h-8 w-8" />} message="No products listed yet." />
                ) : (
                  <div className={brandStyles.productCollection}>
                    {products.map((product) => (
                      <Link
                        key={product.id}
                        href={`/product/${product.id}`}
                        className={`${brandStyles.productStory} group block`}
                      >
                        {product.image_url && (
                          <div className={brandStyles.productPhoto}>
                            <ResponsiveImage
                              src={product.image_url}
                              alt={product.title}
                              width={900}
                              height={900}
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        )}
                        <p className="text-xs uppercase tracking-wider text-stone-600 font-bold mb-1">
                          {product.category}
                        </p>
                        <h3 className="text-sm font-semibold group-hover:text-primary transition-colors line-clamp-2">
                          {product.title}
                        </h3>
                        {product.description && <p className={brandStyles.productDescription}>{product.description}</p>}
                        <div className="flex items-center justify-between mt-3">
                          <span className="text-sm font-bold text-primary">
                            ₦{product.price.toLocaleString()}
                          </span>
                          <span className="text-xs text-stone-600">
                            {product.in_stock > 0 ? "Available" : "Out of stock"}
                          </span>
                        </div>
                        <span className={brandStyles.productExplore}>See details & enquire <ChevronRight size={17}/></span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "gallery" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {gallery.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="bg-card rounded-2xl border border-border overflow-hidden aspect-square">
                    <ResponsiveImage src={url} alt={`${displayName} work sample ${idx + 1}`} width={900} height={900} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="space-y-4">
                {reviews.length === 0 ? (
                  <EmptyState icon={<MessageSquare className="h-8 w-8" />} message="No reviews yet." />
                ) : (
                  reviews.map((review) => (
                    <div key={review.id} className="bg-card rounded-2xl border border-border p-5">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-stone-100 flex items-center justify-center text-sm font-bold text-primary border border-border">
                            {review.reviewer?.full_name?.substring(0, 2).toUpperCase() || "U"}
                          </div>
                          <div>
                            <p className="text-sm font-semibold">{review.reviewer?.full_name || "Customer"}</p>
                            <p className="text-xs text-stone-600">
                              {new Date(review.created_at).toLocaleDateString("en-NG", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}
                            </p>
                          </div>
                        </div>
                        {renderStars(review.rating)}
                      </div>
                      {review.comment && (
                        <p className="text-sm text-stone-600 mt-3 leading-relaxed">{review.comment}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === "projects" && (
              <div className="space-y-4">
                {projects.length === 0 ? (
                  <EmptyState icon={<Briefcase className="h-8 w-8" />} message="No open projects." />
                ) : (
                  projects.map((project) => {
                    const proposalCount = Array.isArray(project.proposals)
                      ? project.proposals.length > 0 && typeof project.proposals[0] === "object" && "count" in project.proposals[0]
                        ? (project.proposals[0] as { count: number }).count
                        : project.proposals.length
                      : 0;

                    return (
                      <Link
                        key={project.id}
                        href={`/project/${project.id}`}
                        className="block bg-card rounded-2xl border border-border p-5 hover:bg-stone-50 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs uppercase tracking-wider text-stone-600 font-bold mb-1">
                              {project.category}
                            </p>
                            <h3 className="text-sm font-semibold">{project.title}</h3>
                            <p className="text-sm text-stone-600 mt-1.5 line-clamp-2">{project.description}</p>
                          </div>
                          <ChevronRight className="h-4 w-4 text-neutral-600 shrink-0 ml-4" />
                        </div>
                        <div className="flex items-center gap-4 mt-4 text-xs text-stone-600">
                          <span className="font-bold text-primary text-sm">
                            ₦{project.budget.toLocaleString()}
                          </span>
                          <span>{project.deadline_days} day deadline</span>
                          <span>{proposalCount} offer{proposalCount !== 1 ? "s" : ""}</span>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode; message: string }) {
  return (
    <div className="bg-card rounded-2xl border border-border p-12 flex flex-col items-center justify-center text-stone-600">
      {icon}
      <p className="text-sm mt-3">{message}</p>
    </div>
  );
}
