"use client";

import CoinLoader from "@/components/coin-loader";
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Wallet,
  FolderKanban,
  Users,
  Plus,
  Clock,
  CheckCircle2,
  X,
  MapPin,
  Building2,
  Edit3,
  ExternalLink,
  Calendar,
  MessageSquare,
  Printer,
  ArrowRight,
} from "lucide-react";
import { supabase, syncAuthCookie } from "@/components/supabase-client";
import brandStyles from "@/components/brand.module.css";
import dashboardStyles from "@/components/business-dashboard.module.css";
import BusinessProducts from "@/components/business-products";
import OrderReviewAction from "@/components/order-review-modal";
import BookingsPanel from "@/components/bookings-panel";
import ReceiptModal, { type ReceiptData } from "@/components/receipt-modal";
import { ensureUserProfile, fetchPublicProfilesMap } from "@/lib/auth-helpers";
import { GIG_CATEGORIES } from "@/lib/types";
import type { Booking, Enquiry, Profile, Order, Project, Proposal, Review } from "@/lib/types";

interface ClientFinancials {
  locked_escrow: number;
  total_spent: number;
}

export default function ClientDashboard() {
  const router = useRouter();
  const [pageLoading, setPageLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Profile
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Data
  const [orders, setOrders] = useState<(Order & { artisan?: Profile })[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [sentEnquiries, setSentEnquiries] = useState<(Enquiry & { recipient?: Profile })[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);
  const [myReviewsByOrder, setMyReviewsByOrder] = useState<Record<string, Review>>({});
  const [projects, setProjects] = useState<(Project & { proposals?: (Proposal & { artisan?: Profile })[] })[]>([]);
  const [financials, setFinancials] = useState<ClientFinancials>({ locked_escrow: 0, total_spent: 0 });

  // Modal toggles
  const [activeTenderForBids, setActiveTenderForBids] = useState<string | null>(null);
  const [activeCollabForReview, setActiveCollabForReview] = useState<string | null>(null);
  const [isPostingTender, setIsPostingTender] = useState(false);

  // New tender form
  const [newTenderTitle, setNewTenderTitle] = useState("");
  const [newTenderCategory, setNewTenderCategory] = useState<string>(GIG_CATEGORIES[0]);
  const [newTenderBudget, setNewTenderBudget] = useState("");
  const [newTenderDesc, setNewTenderDesc] = useState("");
  const [isSavingTender, setIsSavingTender] = useState(false);

  // Fetch helpers
  const fetchReviewsByUser = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("reviews")
      .select("*")
      .eq("reviewer_id", uid);
    if (data) {
      const map: Record<string, Review> = {};
      for (const r of data as Review[]) {
        map[r.order_id] = r;
      }
      setMyReviewsByOrder(map);
    }
  }, []);

  const fetchBookings = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("bookings")
      .select("*")
      .eq("customer_id", uid)
      .order("created_at", { ascending: false });
    if (data) {
      const profilesMap = await fetchPublicProfilesMap(data.map((b: any) => b.provider_id));
      setBookings(data.map((b: any) => ({ ...b, provider: profilesMap[b.provider_id] })) as Booking[]);
    }
  }, []);

  const fetchSentEnquiries = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("enquiries")
      .select("*")
      .eq("sender_id", uid)
      .order("created_at", { ascending: false });
    if (data) {
      const profilesMap = await fetchPublicProfilesMap(data.map((e: any) => e.recipient_id));
      setSentEnquiries(data.map((e: any) => ({ ...e, recipient: profilesMap[e.recipient_id] })) as any);
    }
  }, []);

  const fetchOrders = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("client_id", uid)
      .order("created_at", { ascending: false });
    if (data) {
      const profilesMap = await fetchPublicProfilesMap(data.map((o: any) => o.artisan_id));
      setOrders(data.map((o: any) => ({ ...o, artisan: profilesMap[o.artisan_id] })) as any);
    }
  }, []);

  const fetchProjects = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("projects")
      .select("*, proposals(*)")
      .eq("client_id", uid)
      .order("created_at", { ascending: false });
    if (data) {
      const artisanIds = data.flatMap((proj: any) => (proj.proposals || []).map((p: any) => p.artisan_id));
      const profilesMap = await fetchPublicProfilesMap(artisanIds);
      setProjects(
        data.map((proj: any) => ({
          ...proj,
          proposals: (proj.proposals || []).map((p: any) => ({ ...p, artisan: profilesMap[p.artisan_id] })),
        })) as any
      );
    }
  }, []);

  const fetchFinancials = useCallback(async (uid: string) => {
    const { data } = await supabase.rpc("get_client_financials", { uid });
    if (data) {
      const row = Array.isArray(data) ? data[0] : data;
      if (row) {
        setFinancials({
          locked_escrow: row.locked_escrow ?? 0,
          total_spent: row.total_spent ?? 0,
        });
      }
    }
  }, []);

  // Initial load
  useEffect(() => {
    const init = async () => {
      setPageLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        syncAuthCookie(false);
        router.replace("/auth/login?redirect=/dashboard/client");
        return;
      }

      setUserId(user.id);

      const ensured = await ensureUserProfile(user);
      if (ensured) setProfile(ensured);

      await Promise.all([
        fetchOrders(user.id),
        fetchBookings(user.id),
        fetchSentEnquiries(user.id),
        fetchProjects(user.id),
        fetchFinancials(user.id),
        fetchReviewsByUser(user.id),
      ]);

      setPageLoading(false);
    };
    init();
  }, [router, fetchOrders, fetchBookings, fetchSentEnquiries, fetchProjects, fetchFinancials, fetchReviewsByUser]);

  useEffect(() => {
    const handleDashboardCreate = (event: Event) => {
      const kind = (event as CustomEvent<{ kind?: string }>).detail?.kind;
      if (kind === "project") setIsPostingTender(true);
    };
    window.addEventListener("kowon:dashboard-create", handleDashboardCreate);
    return () => window.removeEventListener("kowon:dashboard-create", handleDashboardCreate);
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("quickAction") !== "create-project") return;
    window.dispatchEvent(new CustomEvent("kowon:dashboard-create", { detail: { kind: "project" } }));
    window.history.replaceState(null, "", "/dashboard/client");
  }, []);

  const activeHiresCount = orders.filter(o => o.order_status !== "completed" && o.order_status !== "cancelled").length;
  const clientDisplayName = profile?.company_name || profile?.full_name || "there";
  const compactNumber = (value: number) => new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 }).format(value);

  useEffect(() => {
    if (pageLoading || !isPostingTender) return;
    window.requestAnimationFrame(() => {
      const projectsSection = document.getElementById("client-projects");
      if (!projectsSection) return;
      projectsSection.scrollIntoView({ behavior: "smooth", block: "start" });
      projectsSection.querySelector<HTMLFormElement>("form")
        ?.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input:not([type='hidden']), select, textarea")
        ?.focus({ preventScroll: true });
    });
  }, [pageLoading, isPostingTender]);

  // Avatar upload
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    setIsUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const filePath = `avatars/${userId}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(filePath, file, { upsert: true });
      if (uploadError) { alert("Upload failed: " + uploadError.message); return; }
      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(filePath);
      await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", userId);
      await supabase.auth.updateUser({ data: { avatar_url: publicUrl } });
      setProfile(prev => prev ? { ...prev, avatar_url: publicUrl } : null);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  // Post project
  const handlePostTender = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenderTitle || !newTenderBudget || !userId) return;
    setIsSavingTender(true);

    const { error } = await supabase.from("projects").insert({
      client_id: userId,
      title: newTenderTitle,
      description: newTenderDesc,
      category: newTenderCategory,
      budget: parseFloat(newTenderBudget),
      school_limit: "Open to All",
    });

    if (error) { alert("Failed: " + error.message); }
    else {
      setNewTenderTitle(""); setNewTenderBudget(""); setNewTenderDesc("");
      setIsPostingTender(false);
      await fetchProjects(userId);
    }
    setIsSavingTender(false);
  };

  // Hire artisan (accept proposal via authorized RPC)
  const handleHireArtisan = async (_projectId: string, proposal: Proposal & { artisan?: Profile }) => {
    if (!userId) return;

    const { error: hireError } = await supabase.rpc("accept_project_proposal", {
      p_proposal_id: proposal.id,
    });
    if (hireError) {
      alert("Failed to hire: " + hireError.message);
      return;
    }

    setActiveTenderForBids(null);
    await Promise.all([fetchOrders(userId), fetchProjects(userId), fetchFinancials(userId)]);
  };

  // Release escrow via authorized RPC
  const handleReleaseEscrow = async (orderId: string) => {
    if (!userId) return;
    const { error } = await supabase.rpc("complete_order_and_release", {
      p_order_id: orderId,
    });
    if (error) {
      alert("Failed to release order: " + error.message);
      return;
    }

    setActiveCollabForReview(null);
    await Promise.all([fetchOrders(userId), fetchFinancials(userId)]);
  };

  const handleRequestRevision = async (orderId: string) => {
    if (!userId) return;
    const { error } = await supabase.rpc("request_order_revision", {
      p_order_id: orderId,
    });
    if (error) {
      alert("Failed to request revision: " + error.message);
      return;
    }

    setActiveCollabForReview(null);
    await fetchOrders(userId);
  };

  const selectedTender = projects.find(p => p.id === activeTenderForBids);
  const selectedCollab = orders.find(o => o.id === activeCollabForReview);

  if (pageLoading) {
    return (
      <div className={`${brandStyles.market} ${brandStyles.workspace} min-h-screen bg-background text-foreground flex flex-col font-sans`}>
        <div className="flex-1 flex items-center justify-center">
          <CoinLoader />
        </div>
      </div>
    );
  }

  return (
    <div className={`${brandStyles.market} ${brandStyles.workspace} min-h-screen bg-background text-foreground flex flex-col font-sans`}>
      <main className={`app-container flex-1 w-full px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 ${dashboardStyles.dashboardPage}`}>
        <div className="lg:col-span-12 page-heading">
          <div>
            <span className="eyebrow">Your Kowon workspace</span>
            <h1>Good day, {clientDisplayName.split(" ")[0]} 👋</h1>
            <p>Find the right people, manage your projects and keep your work moving.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => { setIsPostingTender(true); document.getElementById("client-projects")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="button-primary flex items-center gap-1.5">
              <Plus className="h-4 w-4" /> Post a project
            </button>
            <Link href="/discover" className="button-secondary flex items-center gap-1.5">Find a service <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>

        <section className={`${dashboardStyles.metrics} lg:col-span-12`} id="client-insights" aria-label="Your activity">
          <div><Users size={19}/><strong>{compactNumber(activeHiresCount)}</strong><span>Active hires</span></div>
          <div><FolderKanban size={19}/><strong>{compactNumber(projects.length)}</strong><span>Projects</span></div>
          <div><Wallet size={19}/><strong>₦{compactNumber(financials.locked_escrow)}</strong><span>On hold</span></div>
          <div><Wallet size={19}/><strong>₦{compactNumber(financials.total_spent)}</strong><span>Total spent</span></div>
        </section>

        {(!profile?.bio || !profile?.location) && (
          <div className="lg:col-span-12 bg-card rounded-2xl border border-primary/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
                  <Building2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold">
                  {profile?.role === "business" ? "Complete your business storefront" : "Complete your profile"}
                </h2>
                <p className="text-sm text-stone-600 mt-0.5">
                  Add your location and details so businesses and talent know who they’re working with.
                </p>
              </div>
            </div>
            <Link
              href="/profile/edit?onboarding=1"
              className="bg-primary text-primary-foreground text-sm font-bold px-4 py-2.5 hover:bg-foreground hover:text-background transition-colors shrink-0 text-center"
            >
              Update profile
            </Link>
          </div>
        )}

        {userId && <BusinessProducts userId={userId} />}
        {/* Left: Summary */}
        <div className="lg:col-span-4 space-y-6">
          {/* Profile */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <div className="flex items-center gap-4">
              <label className="cursor-pointer block relative h-14 w-14 rounded-full overflow-hidden border border-border hover:border-primary transition-all duration-300 shrink-0">
                {isUploading ? (
                  <div className="h-full w-full bg-card rounded-2xl border border-border flex items-center justify-center">
                    <span className="inline-block h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : profile?.avatar_url ? (
                  <Image src={profile.avatar_url} alt="Avatar" fill sizes="56px" unoptimized className="object-cover" />
                ) : (
                  <div className="h-full w-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm normal-case">
                    {(profile?.company_name || profile?.full_name || "CL").substring(0, 2).toUpperCase()}
                  </div>
                )}
                <input aria-label="Upload a photo" type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" disabled={isUploading} />
              </label>
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">{profile?.company_name || profile?.full_name || "Your profile"}</h3>
                {profile?.company_name && profile?.full_name && (
                  <p className="text-xs text-stone-600 truncate">{profile.full_name}</p>
                )}
                <p className="text-sm text-stone-600 truncate">{profile?.email}</p>
                <span className="bg-primary/20 text-primary border border-primary/30 text-xs normal-case font-bold px-2 py-0.5 tracking-normal mt-1 inline-block">
                  {profile?.role === "business" ? "Business profile" : "Customer profile"}
                </span>
              </div>
            </div>

            {profile?.skill_category && (
              <p className="text-xs font-semibold text-primary">{profile.skill_category}</p>
            )}
            {profile?.location && (
              <p className="text-xs text-stone-600 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {profile.location}
              </p>
            )}

            <div className="pt-3 border-t border-border flex flex-wrap gap-2">
              <Link
                href="/profile/edit"
                className="flex-1 text-center border border-border text-xs font-bold px-3 py-2 hover:border-primary transition-colors flex items-center justify-center gap-1.5"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Profile
              </Link>
              {userId && (
                <Link
                  href={`/profile/${userId}`}
                  className="flex-1 text-center bg-primary/10 text-primary border border-primary/20 text-xs font-bold px-3 py-2 hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center gap-1.5"
                >
                  Public View
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Financials */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
              Payment overview
            </span>
            <div className="space-y-4">
              <div>
                <span className="text-sm text-stone-600 normal-case tracking-normal font-semibold">Order amount on hold</span>
                <p className="text-3xl font-bold text-primary font-sans">₦{financials.locked_escrow.toLocaleString()}</p>
              </div>
              <div className="border-t border-border pt-4">
                <span className="text-sm text-stone-600 normal-case tracking-normal font-semibold">Total Spent</span>
                <p className="text-xl font-bold text-foreground font-sans">₦{financials.total_spent.toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* Active Hires */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">Active Hires</span>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <span className="text-sm font-semibold">Orders</span>
              </div>
              <span className="text-sm font-bold bg-card rounded-2xl border border-border px-2 py-0.5">{activeHiresCount}</span>
            </div>
          </div>
        </div>

        {/* Right: Operations */}
        <div className="lg:col-span-8 space-y-8">

          {/* Active Orders */}
          <div className="space-y-4">
            <h2 className="font-sans text-2xl font-bold flex items-center gap-2">
              <Users className="h-6 w-6 text-primary shrink-0" />
              Current jobs
            </h2>

            {orders.length === 0 ? (
              <div className="bg-card rounded-2xl border border-border p-8 text-center">
                <p className="text-sm text-stone-600">No active contracts yet. Post a project or hire from the marketplace!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div key={order.id} className="bg-card rounded-2xl border border-border hover:bg-stone-50 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all duration-300">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="bg-primary/20 text-primary border border-primary/30 text-sm font-bold normal-case tracking-normal px-2 py-0.5">
                          {order.gig_id ? "Gig Hire" : order.product_id ? "Product" : "Project"}
                        </span>
                        {order.artisan?.school && <span className="text-sm text-stone-600">{order.artisan.school}</span>}
                      </div>
                      <h3 className="font-sans text-lg font-bold">{order.title}</h3>
                      <p className="text-sm text-stone-600">Artisan: <strong>{order.artisan?.full_name || "—"}</strong></p>
                      <div className="flex items-center gap-2 text-sm pt-1">
                        {order.order_status === "completed" ? (
                          <span className="flex items-center gap-1 text-green-500 font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Completed & Paid
                          </span>
                        ) : order.order_status === "delivered" ? (
                          <span className="flex items-center gap-1 text-yellow-500 font-semibold animate-pulse">
                            <Clock className="h-3.5 w-3.5" /> Review Pending: {order.milestone}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-stone-600">
                            <Clock className="h-3.5 w-3.5" /> In Progress: {order.milestone || "Working"}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4 border-t md:border-t-0 border-border pt-4 md:pt-0 shrink-0">
                      <div className="text-left md:text-right">
                        <span className="text-sm text-stone-600 normal-case tracking-normal block">Budget</span>
                        <span className="text-base font-bold font-sans">₦{order.amount.toLocaleString()}</span>
                      </div>
                      {order.order_status === "delivered" && (
                        <button
                          onClick={() => setActiveCollabForReview(order.id)}
                          className="bg-primary text-primary-foreground text-sm font-semibold normal-case tracking-normal px-4 py-2.5 hover:bg-foreground hover:text-background transition-colors cursor-pointer"
                        >
                          Review Work
                        </button>
                      )}
                      {order.order_status === "completed" && userId && (
                        <OrderReviewAction
                          orderId={order.id}
                          orderTitle={order.title}
                          revieweeId={order.artisan_id}
                          revieweeName={order.artisan?.company_name || order.artisan?.full_name || "Provider"}
                          currentUserId={userId}
                          existingReview={myReviewsByOrder[order.id]}
                          onSubmitted={() => fetchReviewsByUser(userId)}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setActiveReceipt({
                            reference: `ORD-${order.id.slice(0, 8).toUpperCase()}`,
                            kind: "Order",
                            title: order.title,
                            providerName: order.artisan?.company_name || order.artisan?.full_name || "Provider",
                            customerName: profile?.company_name || profile?.full_name || "Customer",
                            statusLabel: order.order_status.replace("_", " "),
                            dateLabel: new Date(order.created_at).toLocaleDateString("en-NG", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            }),
                            amountLabel: `₦${order.amount.toLocaleString()}`,
                            details: order.milestone || undefined,
                          })
                        }
                        className="border border-border text-xs font-semibold px-3 py-1.5 hover:border-primary inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" /> Receipt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bookings & Appointments */}
          {userId && (
            <div className="space-y-4">
              <h2 className="font-sans text-2xl font-bold flex items-center gap-2">
                <Calendar className="h-6 w-6 text-primary shrink-0" /> My Bookings
              </h2>
              <BookingsPanel
                mode="customer"
                bookings={bookings}
                onRefresh={() => fetchBookings(userId)}
                onOpenReceipt={setActiveReceipt}
              />
            </div>
          )}

          {/* Sent Enquiries */}
          {sentEnquiries.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-sans text-2xl font-bold flex items-center gap-2">
                <MessageSquare className="h-6 w-6 text-primary shrink-0" /> Enquiries Sent ({sentEnquiries.length})
              </h2>
              <div className="space-y-3">
                {sentEnquiries.map((enq) => (
                  <div key={enq.id} className="bg-card rounded-2xl border border-border p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">
                        To {enq.recipient?.company_name || enq.recipient?.full_name || "Provider"}
                        {enq.listing_title ? ` · ${enq.listing_title}` : ""}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 border border-border bg-background capitalize">
                        {enq.status}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 line-clamp-2">{enq.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Projects / Tenders */}
          <div id="client-projects" className="space-y-4">
            <div className="flex justify-between items-center border-b border-border pb-2">
              <h2 className="font-sans text-2xl font-bold flex items-center gap-2">
                <FolderKanban className="h-6 w-6 text-primary shrink-0" /> My Projects
              </h2>
              <button
                onClick={() => setIsPostingTender(!isPostingTender)}
                className="bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-2 hover:bg-foreground hover:text-background transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Post Project
              </button>
            </div>

            {isPostingTender && (
              <form onSubmit={handlePostTender} className="bg-card rounded-2xl border border-border p-5 space-y-4">
                <h3 className="text-sm normal-case text-stone-600 font-bold">Tell us what you need</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm normal-case text-stone-600 font-bold block">Job title</label>
                    <input aria-label="Job title" type="text" required value={newTenderTitle} onChange={(e) => setNewTenderTitle(e.target.value)}
                      placeholder="e.g. I need a website for my shop"
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm normal-case text-stone-600 font-bold block">Category</label>
                    <select aria-label="Category" value={newTenderCategory} onChange={(e) => setNewTenderCategory(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary">
                      {GIG_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm normal-case text-stone-600 font-bold block">Your budget (₦)</label>
                    <input aria-label="Your budget (₦)" type="text" required value={newTenderBudget} onChange={(e) => setNewTenderBudget(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="e.g. 150000"
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-sm normal-case text-stone-600 font-bold block">Description</label>
                  <textarea aria-label="Description" required value={newTenderDesc} onChange={(e) => setNewTenderDesc(e.target.value)}
                    placeholder="What do you need done? When do you need it? Add any details that will help."
                    className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary h-24 resize-none" />
                </div>
                <button type="submit" disabled={isSavingTender}
                  className="bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-6 py-2 hover:bg-foreground hover:text-background transition-colors cursor-pointer disabled:opacity-50">
                  {isSavingTender ? "Publishing..." : "Publish Project Brief"}
                </button>
              </form>
            )}

            {projects.length === 0 ? (
              <div className="bg-card rounded-2xl border border-border p-8 text-center">
                <p className="text-sm text-stone-600">No projects posted yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {projects.map((proj) => (
                  <div key={proj.id} className="bg-card rounded-2xl border border-border hover:bg-stone-50 p-6 space-y-4 transition-all duration-300">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-sans text-lg font-bold">{proj.title}</h3>
                        <p className="text-sm text-stone-600 mt-1">
                          Status: <strong className="normal-case">{proj.status}</strong> • Budget: ₦{proj.budget.toLocaleString()}
                        </p>
                      </div>
                      {proj.status === "open" && proj.proposals && proj.proposals.length > 0 && (
                        <button
                          onClick={() => setActiveTenderForBids(proj.id)}
                          className="bg-card rounded-2xl border border-border hover:border-primary hover:text-primary text-sm normal-case font-bold px-3 py-1.5 transition-colors cursor-pointer"
                        >
                          View offers ({proj.proposals.length})
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        {userId && <BusinessProducts userId={userId} />}
      </main>


      {/* MODAL: Pitches Review */}
      {activeTenderForBids && selectedTender && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border border-border max-w-2xl w-full p-6 space-y-6 relative max-h-[90vh] overflow-y-auto text-foreground">
            <button onClick={() => setActiveTenderForBids(null)} className="absolute top-4 right-4 text-stone-600 hover:text-primary cursor-pointer">
              <X className="h-5 w-5" />
            </button>
            <div className="space-y-1">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">Offers for your job</span>
              <h3 className="font-sans text-xl font-bold">{selectedTender.title}</h3>
              <p className="text-sm text-stone-600">Budget: ₦{selectedTender.budget.toLocaleString()}</p>
            </div>
            <div className="space-y-4 border-t border-border pt-4">
              {(selectedTender.proposals || []).filter(p => (p as Proposal).status === "pending").map((pitch) => {
                const p = pitch as Proposal & { artisan?: Profile };
                return (
                  <div key={p.id} className="bg-background/40 p-4 border border-border space-y-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="text-sm font-bold">{p.artisan?.full_name || "Artisan"}</h4>
                        <p className="text-sm text-stone-600">{p.artisan?.school || "Campus"}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-sm text-stone-600 normal-case block">Bid</span>
                        <strong className="text-primary font-sans">₦{p.bid_price.toLocaleString()}</strong>
                      </div>
                    </div>
                    <p className="text-sm text-stone-600 leading-normal font-normal">&quot;{p.cover_letter}&quot;</p>
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-sm text-stone-600">Delivery: {p.delivery_days} days</span>
                      <button
                        onClick={() => handleHireArtisan(selectedTender.id, p)}
                        className="bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-1.5 hover:bg-foreground hover:text-background transition-colors cursor-pointer"
                      >
                        Accept this offer
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Escrow Release */}
      {activeCollabForReview && selectedCollab && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border border-border max-w-lg w-full p-6 space-y-6 relative text-foreground">
            <button onClick={() => setActiveCollabForReview(null)} className="absolute top-4 right-4 text-stone-600 hover:text-primary cursor-pointer">
              <X className="h-5 w-5" />
            </button>
            <div className="space-y-1">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">Escrow Approval</span>
              <h3 className="font-sans text-xl font-bold">{selectedCollab.title}</h3>
              <p className="text-sm text-stone-600">Artisan: {(selectedCollab as any).artisan?.full_name}</p>
            </div>
            <div className="bg-primary/5 p-4 border border-primary/20 space-y-2">
              <h4 className="text-sm font-bold text-primary flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> Deliverables Submitted
              </h4>
              <p className="text-sm text-stone-600 leading-normal">
                The artisan has submitted milestone <strong>{selectedCollab.milestone}</strong>. Review and approve to release payment.
              </p>
            </div>
            <div className="border-t border-border pt-6 flex items-center justify-between">
              <div>
                <span className="text-sm text-stone-600 normal-case tracking-normal block">Locked</span>
                <span className="text-xl font-bold font-sans">₦{selectedCollab.amount.toLocaleString()}</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleRequestRevision(selectedCollab.id)}
                  className="border border-border text-sm normal-case tracking-normal font-semibold px-4 py-2 hover:border-red-500 hover:text-red-500 transition-colors cursor-pointer">
                  Request Revisions
                </button>
                <button onClick={() => handleReleaseEscrow(selectedCollab.id)}
                  className="bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-6 py-2 hover:bg-foreground hover:text-background transition-colors cursor-pointer">
                  Release Payout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
}
