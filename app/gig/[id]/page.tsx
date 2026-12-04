"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Star,
  Clock,
  MapPin,
  CheckCircle,
  Sparkles,
  ArrowLeft,
  ShieldCheck,
  Loader2
} from "lucide-react";
import { supabase } from "@/components/supabase-client";
import Navbar from "@/components/navbar";
import EnquiryActions from "@/components/enquiry-actions";
import ReportButton from "@/components/report-button";
import brandStyles from "@/components/brand.module.css";
import { fetchPublicProfilesMap, getStorefrontPath } from "@/lib/auth-helpers";
import { DELIVERY_MODE_LABELS } from "@/lib/types";
import type { Gig, Review, Profile } from "@/lib/types";

export default function GigDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = React.use(props.params);
  const router = useRouter();
  const [gig, setGig] = useState<(Gig & { artisan: Profile }) | null>(null);
  const [reviews, setReviews] = useState<(Review & { reviewer: Pick<Profile, "full_name" | "avatar_url"> })[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [hiring, setHiring] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      // Fetch gig
      const { data: gigData } = await supabase
        .from("gigs")
        .select("*")
        .eq("id", id)
        .single();

      if (gigData) {
        const { data: reviewData } = await supabase
          .from("reviews")
          .select("*")
          .eq("reviewee_id", gigData.artisan_id)
          .order("created_at", { ascending: false })
          .limit(10);

        const rawReviews = (reviewData || []) as Review[];
        const profilesMap = await fetchPublicProfilesMap([
          gigData.artisan_id,
          ...rawReviews.map((r) => r.reviewer_id),
        ]);

        setGig({ ...(gigData as Gig), artisan: profilesMap[gigData.artisan_id] } as any);
        setReviews(
          rawReviews.map((r) => ({ ...r, reviewer: profilesMap[r.reviewer_id] })) as any
        );
      }

      // Check current user
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUser(user);
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (profile) setCurrentProfile(profile as Profile);
      }

      setLoading(false);
    };
    fetchData();
  }, [id]);

  const handleHire = async () => {
    if (!currentUser || !gig) return;
    setHiring(true);

    const { error } = await supabase.rpc("create_gig_order", {
      p_gig_id: gig.id,
    });

    if (error) {
      alert("Failed to create order: " + error.message);
      setHiring(false);
      return;
    }

    router.push("/dashboard/client");
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-3.5 w-3.5 ${i < Math.round(rating) ? "text-amber-400 fill-amber-400" : "text-neutral-600"}`}
      />
    ));
  };

  if (loading) {
    return (
      <div className={`${brandStyles.market} min-h-screen bg-background text-foreground flex flex-col`}>
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!gig) {
    return (
      <div className={`${brandStyles.market} min-h-screen bg-background text-foreground flex flex-col`}>
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <p className="text-stone-600 text-sm">This service is no longer available.</p>
          <Link href="/marketplace" className="text-primary text-sm underline">Back to marketplace</Link>
        </div>
      </div>
    );
  }

  const artisan = gig.artisan;

  return (
    <div className={`${brandStyles.market} min-h-screen bg-background text-foreground flex flex-col font-sans`}>
      <Navbar />

      <main className="app-container flex-1 w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="next-step"><strong>What to do here</strong>Read what’s included and check the delivery time. Agree on the work with the service provider before starting.</div>
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-stone-600 mb-6">
          <Link href="/marketplace" className="hover:text-primary transition-colors">Marketplace</Link>
          <span>/</span>
          <span className="text-foreground">{gig.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* LEFT: Gig Details */}
          <div className="lg:col-span-8 space-y-8">

            {/* Title & Category */}
            <div className="space-y-3">
              <span className="bg-primary/20 text-primary border border-primary/30 text-sm normal-case font-bold px-2 py-0.5 tracking-normal">
                {gig.category}
              </span>
              <h1 className="font-sans text-3xl font-bold leading-tight">{gig.title}</h1>
              <div className="flex items-center gap-4 text-sm text-stone-600">
                <div className="flex items-center gap-1">
                  {renderStars(gig.avg_rating)}
                  <span className="ml-1 font-semibold text-foreground">{gig.avg_rating}</span>
                  <span>({gig.total_reviews} reviews)</span>
                </div>
                <span>•</span>
                <span>{gig.total_orders} orders completed</span>
              </div>
            </div>

            {gig.image_url && <img className="detail-image" src={gig.image_url} alt={gig.title} />}

            {/* Description */}
            <div className="bg-card rounded-2xl border border-border p-6 space-y-3">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                About This Service
              </span>
              <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">
                {gig.description || "No description provided yet."}
              </p>
            </div>

            {/* Skills */}
            {gig.skills && gig.skills.length > 0 && (
              <div className="space-y-3">
                <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                  Skills
                </span>
                <div className="flex flex-wrap gap-2">
                  {gig.skills.map((skill) => (
                    <span key={skill} className="bg-card rounded-2xl border border-border text-sm px-3 py-1.5 text-stone-600 font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Delivery Info */}
            <div className="bg-card rounded-2xl border border-border p-6 flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary shrink-0" />
                <div>
                  <span className="text-sm normal-case text-stone-600 font-bold block">Delivery & Duration</span>
                  <span className="text-sm font-semibold">
                    {gig.duration_label ? `${gig.duration_label} · ` : ""}
                    {gig.delivery_days} day{gig.delivery_days === 1 ? "" : "s"}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-sm normal-case text-stone-600 font-bold block">Service Mode</span>
                <span className="text-sm font-semibold">
                  {DELIVERY_MODE_LABELS[gig.delivery_mode] || "Online & In-person"}
                </span>
              </div>
            </div>

            {/* Reviews Section */}
            <div className="space-y-4">
              <h2 className="font-sans text-xl font-bold">Reviews ({reviews.length})</h2>

              {reviews.length === 0 ? (
                <div className="bg-card rounded-2xl border border-border p-8 text-center">
                  <p className="text-sm text-stone-600">No customer reviews yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <div key={review.id} className="bg-card rounded-2xl border border-border hover:bg-stone-50 p-5 space-y-2 transition-all duration-300">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold normal-case">
                            {review.reviewer?.full_name?.substring(0, 2) || "?"}
                          </div>
                          <div>
                            <span className="text-sm font-semibold">{review.reviewer?.full_name}</span>
                            <div className="flex items-center gap-0.5 mt-0.5">{renderStars(review.rating)}</div>
                          </div>
                        </div>
                        <span className="text-sm text-stone-600 font-sans">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {review.comment && (
                        <p className="text-sm text-stone-600 leading-relaxed pl-9">&quot;{review.comment}&quot;</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Sticky Sidebar */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24 space-y-6">

              {/* Pricing Card */}
              <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm normal-case tracking-normal text-stone-600 font-bold">
                    {gig.pricing_type === "quote"
                      ? "Pricing"
                      : gig.pricing_type === "fixed"
                        ? "Fixed Price"
                        : "Starting Price"}
                  </span>
                  <span className="text-2xl font-bold font-sans text-primary">
                    {gig.pricing_type === "quote"
                      ? "Request Quote"
                      : `₦${gig.starting_price.toLocaleString()}`}
                  </span>
                </div>
                <div className="text-sm text-stone-600 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {DELIVERY_MODE_LABELS[gig.delivery_mode] || "Online & In-person"} · {gig.delivery_days} days
                </div>

                {/* Direct Enquiry & WhatsApp */}
                <EnquiryActions
                  recipientId={artisan.id}
                  recipientName={artisan.company_name || artisan.full_name}
                  listingType="service"
                  listingId={gig.id}
                  listingTitle={gig.title}
                  whatsappNumber={artisan.whatsapp_number || artisan.phone}
                  whatsappEnabled={artisan.whatsapp_enabled}
                />

                {/* CTA */}
                {!currentUser ? (
                  <Link
                    href={`/auth/login?redirect=/gig/${gig.id}`}
                    className="block text-center bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-3 hover:bg-foreground hover:text-background transition-colors"
                  >
                    Sign in to request this service
                  </Link>
                ) : currentUser.id !== gig.artisan_id ? (
                  <button
                    onClick={handleHire}
                    disabled={hiring}
                    className="w-full bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-3 hover:bg-foreground hover:text-background transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {hiring ? "Creating your order…" : "Request this service"}
                  </button>
                ) : null}

                <div className="pt-2 border-t border-border flex justify-center">
                  <ReportButton targetType="gig" targetId={gig.id} targetLabel={gig.title} />
                </div>
              </div>

              {/* Artisan / Business Profile Card */}
              <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
                <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                  About the service provider
                </span>

                <div className="flex items-center gap-3">
                  {artisan.avatar_url ? (
                    <img src={artisan.avatar_url} alt={artisan.company_name || artisan.full_name} className="h-12 w-12 rounded-full object-cover border border-border" />
                  ) : (
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm normal-case">
                      {(artisan.company_name || artisan.full_name)?.substring(0, 2)}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold">{artisan.company_name || artisan.full_name}</h3>
                      {(artisan.is_verified || artisan.identity_verified || artisan.business_verified) && (
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      )}
                    </div>
                    <p className="text-sm text-stone-600 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {artisan.location || artisan.school || "Nigeria"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-sm text-stone-600">
                  <div className="flex items-center gap-1">
                    {renderStars(artisan.avg_rating)}
                    <span className="font-semibold text-foreground ml-1">{artisan.avg_rating}</span>
                  </div>
                  <span>•</span>
                  <span>{artisan.completed_jobs} jobs done</span>
                </div>

                <Link
                  href={getStorefrontPath(artisan)}
                  className="block text-center border border-border hover:border-primary text-sm normal-case tracking-normal font-semibold px-4 py-2.5 transition-colors"
                >
                  See storefront
                </Link>
              </div>

            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
