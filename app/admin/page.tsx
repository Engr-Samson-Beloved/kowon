"use client";

import CoinLoader from "@/components/coin-loader";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  Trash2,
  ExternalLink,
  AlertCircle,
  Star,
  Eye,
  EyeOff,
} from "lucide-react";
import { supabase, syncAuthCookie } from "@/components/supabase-client";
import Navbar from "@/components/navbar";
import brandStyles from "@/components/brand.module.css";
import { fetchPublicProfilesMap } from "@/lib/auth-helpers";
import type { Profile, Report, Review, VerificationRequest } from "@/lib/types";

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [verifications, setVerifications] = useState<(VerificationRequest & { user?: Profile })[]>([]);
  const [reviews, setReviews] = useState<(Review & { reviewer?: Profile; reviewee?: Profile })[]>([]);
  const [metrics, setMetrics] = useState({ profiles: 0, gigs: 0, products: 0, enquiries: 0 });
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    const [
      { data: reportsData },
      { data: verifyData },
      { data: reviewsData },
      { count: pCount },
      { count: gCount },
      { count: prCount },
      { count: eCount },
    ] = await Promise.all([
      supabase.from("reports").select("*").order("created_at", { ascending: false }),
      supabase.from("verification_requests").select("*, user:profiles(*)").order("created_at", { ascending: false }),
      supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("gigs").select("id", { count: "exact", head: true }),
      supabase.from("products").select("id", { count: "exact", head: true }),
      supabase.from("enquiries").select("id", { count: "exact", head: true }),
    ]);

    const rawReviews = (reviewsData || []) as Review[];
    const profileMap = await fetchPublicProfilesMap(
      rawReviews.flatMap((r) => [r.reviewer_id, r.reviewee_id])
    );

    setReports((reportsData || []) as Report[]);
    setVerifications((verifyData || []) as (VerificationRequest & { user?: Profile })[]);
    setReviews(
      rawReviews.map((r) => ({
        ...r,
        reviewer: profileMap[r.reviewer_id],
        reviewee: profileMap[r.reviewee_id],
      }))
    );
    setMetrics({
      profiles: pCount ?? 0,
      gigs: gCount ?? 0,
      products: prCount ?? 0,
      enquiries: eCount ?? 0,
    });
  }, []);

  useEffect(() => {
    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        syncAuthCookie(false);
        router.replace("/auth/login?redirect=/admin");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.role !== "admin") {
        setAuthorized(false);
        setLoading(false);
        return;
      }

      setAuthorized(true);
      await loadAdminData();
      setLoading(false);
    };

    void init();
  }, [router, loadAdminData]);

  const handleRemoveListing = async (report: Report) => {
    setBusyId(report.id);
    if (report.target_type === "gig") {
      await supabase.from("gigs").update({ is_active: false, status: "archived" }).eq("id", report.target_id);
    } else if (report.target_type === "product") {
      await supabase.from("products").update({ is_active: false, status: "archived" }).eq("id", report.target_id);
    } else if (report.target_type === "project") {
      await supabase.from("projects").update({ status: "cancelled" }).eq("id", report.target_id);
    } else if (report.target_type === "review") {
      await supabase.from("reviews").update({ is_hidden: true }).eq("id", report.target_id);
    } else if (report.target_type === "profile") {
      await supabase
        .from("profiles")
        .update({ is_verified: false, identity_verified: false, business_verified: false })
        .eq("id", report.target_id);
    }

    await supabase
      .from("reports")
      .update({ status: "resolved", reviewed_at: new Date().toISOString() })
      .eq("id", report.id);

    await loadAdminData();
    setBusyId(null);
  };

  const handleDismissReport = async (reportId: string) => {
    setBusyId(reportId);
    await supabase
      .from("reports")
      .update({ status: "dismissed", reviewed_at: new Date().toISOString() })
      .eq("id", reportId);
    await loadAdminData();
    setBusyId(null);
  };

  const handleVerificationDecision = async (req: VerificationRequest, decision: "approved" | "rejected") => {
    setBusyId(req.id);
    await supabase
      .from("verification_requests")
      .update({ status: decision, reviewed_at: new Date().toISOString() })
      .eq("id", req.id);

    if (decision === "approved") {
      const patch =
        req.verification_type === "business"
          ? { is_verified: true, business_verified: true }
          : { is_verified: true, identity_verified: true };
      await supabase.from("profiles").update(patch).eq("id", req.user_id);
    }

    await loadAdminData();
    setBusyId(null);
  };

  const handleToggleReviewVisibility = async (review: Review) => {
    setBusyId(review.id);
    await supabase
      .from("reviews")
      .update({ is_hidden: !review.is_hidden })
      .eq("id", review.id);
    await loadAdminData();
    setBusyId(null);
  };

  if (loading) {
    return (
      <div className={`${brandStyles.market} ${brandStyles.workspace} min-h-screen bg-background text-foreground`}>
        <Navbar />
        <div className="flex items-center justify-center h-[60vh]">
          <CoinLoader />
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className={`${brandStyles.market} ${brandStyles.workspace} min-h-screen bg-background text-foreground`}>
        <Navbar />
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4 px-4 text-center">
          <AlertCircle className="h-10 w-10 text-red-500" />
          <h1 className="font-sans text-2xl font-bold">Admin access required</h1>
          <p className="text-sm text-stone-600 max-w-md">
            This moderation console is restricted to KÒ WÓN administrators.
          </p>
          <Link href="/" className="bg-primary text-primary-foreground text-sm font-bold px-5 py-2.5">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`${brandStyles.market} ${brandStyles.workspace} min-h-screen bg-background text-foreground`}>
      <Navbar />

      <main className="app-container w-full px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <div className="page-heading">
          <div>
            <span className="eyebrow">Administration</span>
            <h1>Trust, Moderation & Health</h1>
            <p>Review reported listings, verify identities/businesses, and monitor marketplace activity.</p>
          </div>
        </div>

        {/* Health Stats */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Profiles", val: metrics.profiles },
            { label: "Services", val: metrics.gigs },
            { label: "Products", val: metrics.products },
            { label: "Direct Enquiries", val: metrics.enquiries },
          ].map((stat) => (
            <div key={stat.label} className="bg-card rounded-2xl border border-border p-5">
              <span className="text-xs font-bold text-stone-600 block">{stat.label}</span>
              <p className="text-2xl font-bold mt-1">{stat.val}</p>
            </div>
          ))}
        </section>

        {/* Reports Moderation Queue */}
        <section className="space-y-4">
          <h2 className="font-sans text-xl font-bold flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-600" />
            Reported Listings & Profiles ({reports.filter((r) => r.status === "open").length} open)
          </h2>

          {reports.length === 0 ? (
            <div className="bg-card rounded-2xl border border-border p-8 text-center text-sm text-stone-600">
              No reports submitted yet.
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => {
                const targetPath =
                  report.target_type === "gig"
                    ? `/gig/${report.target_id}`
                    : report.target_type === "product"
                      ? `/product/${report.target_id}`
                      : report.target_type === "project"
                        ? `/project/${report.target_id}`
                        : report.target_type === "review"
                          ? "#reviews-moderation"
                          : `/profile/${report.target_id}`;

                return (
                  <div key={report.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase px-2 py-0.5 bg-stone-100 border border-border">
                          {report.target_type}
                        </span>
                        <span className={`text-xs font-bold px-2 py-0.5 border ${
                          report.status === "open"
                            ? "bg-red-500/10 text-red-600 border-red-500/20"
                            : "bg-stone-100 text-stone-600 border-border"
                        }`}>
                          {report.status}
                        </span>
                        <Link href={targetPath} className="text-xs text-primary underline inline-flex items-center gap-1">
                          Inspect target <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                      <p className="text-sm font-bold">{report.reason}</p>
                      {report.details && <p className="text-sm text-stone-600">{report.details}</p>}
                    </div>

                    {report.status === "open" && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === report.id}
                          onClick={() => handleRemoveListing(report)}
                          className="bg-red-600 text-white text-xs font-bold px-3.5 py-2 hover:bg-red-700 flex items-center gap-1.5"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {report.target_type === "profile"
                            ? "Revoke Badges"
                            : report.target_type === "review"
                              ? "Hide Review"
                              : "Remove Listing"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === report.id}
                          onClick={() => handleDismissReport(report.id)}
                          className="border border-border text-xs font-semibold px-3.5 py-2 hover:border-primary"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Verification Queue */}
        <section className="space-y-4">
          <h2 className="font-sans text-xl font-bold flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Verification Requests ({verifications.filter((v) => v.status === "pending").length} pending)
          </h2>

          {verifications.length === 0 ? (
            <div className="bg-card rounded-2xl border border-border p-8 text-center text-sm text-stone-600">
              No verification requests yet.
            </div>
          ) : (
            <div className="space-y-3">
              {verifications.map((req) => (
                <div key={req.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase px-2 py-0.5 bg-primary/10 text-primary border border-primary/20">
                        {req.verification_type}
                      </span>
                      <span className="text-xs font-semibold text-stone-600">{req.status}</span>
                    </div>
                    <p className="text-sm font-bold">
                      {req.user?.company_name || req.user?.full_name || req.user_id}
                    </p>
                    {req.notes && <p className="text-xs text-stone-600">{req.notes}</p>}
                    <a
                      href={req.document_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary underline inline-flex items-center gap-1"
                    >
                      View submitted document <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {req.status === "pending" && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleVerificationDecision(req, "approved")}
                        className="bg-green-700 text-white text-xs font-bold px-3.5 py-2 hover:bg-green-800 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleVerificationDecision(req, "rejected")}
                        className="border border-border text-xs font-semibold px-3.5 py-2 hover:border-red-500 hover:text-red-600 flex items-center gap-1.5"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Reviews Moderation */}
        <section id="reviews-moderation" className="space-y-4">
          <h2 className="font-sans text-xl font-bold flex items-center gap-2">
            <Star className="h-5 w-5 text-amber-500" />
            Reviews Moderation ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <div className="bg-card rounded-2xl border border-border p-8 text-center text-sm text-stone-600">
              No reviews submitted yet.
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => (
                <div key={review.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-amber-600">{review.rating}/5 Stars</span>
                      <span className="text-stone-500">
                        By {review.reviewer?.company_name || review.reviewer?.full_name || review.reviewer_id}
                        {" → "}
                        {review.reviewee?.company_name || review.reviewee?.full_name || review.reviewee_id}
                      </span>
                      {review.is_hidden && (
                        <span className="bg-red-500/10 text-red-600 border border-red-500/20 px-2 py-0.5 font-bold">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-stone-700">
                      {review.comment ? `"${review.comment}"` : "(No written comment)"}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === review.id}
                    onClick={() => handleToggleReviewVisibility(review)}
                    className={`border text-xs font-bold px-3.5 py-2 flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      review.is_hidden
                        ? "border-green-600 text-green-700 hover:bg-green-50"
                        : "border-red-500/40 text-red-600 hover:bg-red-50"
                    }`}
                  >
                    {review.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    {review.is_hidden ? "Restore Review" : "Hide Review"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
