"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import CoinLoader from "@/components/coin-loader";
import { useRouter } from "next/navigation";
import {
  Layers,
  Wallet,
  Sparkles,
  Plus,

  Building2,
  Share2,
  Check,
  Edit3,
  ExternalLink,
  MessageSquare,
  Archive,
  Eye,
  EyeOff,
  ImagePlus,
  Briefcase,
  BarChart3,
  Printer,
  MapPin,
  Store,
  Package,
  Home,
  CirclePlus,
  ChevronRight,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { supabase, syncAuthCookie } from "@/components/supabase-client";
import Navbar from "@/components/navbar";
import brandStyles from "@/components/brand.module.css";
import businessStyles from "@/components/business-dashboard.module.css";
import ReviewsSection, { type ReviewWithReviewer } from "@/components/reviews-section";
import OrderReviewAction from "@/components/order-review-modal";
import BookingsPanel from "@/components/bookings-panel";
import ReceiptModal, { type ReceiptData } from "@/components/receipt-modal";
import AiDescriptionGenerator from "@/components/ai-description-generator";
import AiProductPhotoEnhancer from "@/components/ai-product-photo-enhancer";
import { ensureUserProfile, fetchPublicProfilesMap, getStorefrontPath } from "@/lib/auth-helpers";
import { storefrontUrl } from "@/lib/storefront-domain";
import {
  DELIVERY_MODE_LABELS,
  GIG_CATEGORIES,
} from "@/lib/types";
import type {
  Booking,
  DeliveryMode,
  Enquiry,
  Gig,
  ListingAnalytic,
  ListingStatus,
  Order,
  Product,
  ProductDeliveryMode,
  Profile,
  Proposal,
  Review,
  ServicePricingType,
} from "@/lib/types";

interface ArtisanFinancials {
  available_earnings: number;
  locked_escrow: number;
  total_completed_earnings: number;
}

export default function ArtisanDashboard() {
  const router = useRouter();
  const [activeSubTab, setActiveSubTab] = useState<"showcase" | "products" | "bookings" | "enquiries" | "pitches" | "reviews">("showcase");
  const gigPhotoRef = useRef<HTMLInputElement>(null);
  const productPhotoRef = useRef<HTMLInputElement>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  const [gigs, setGigs] = useState<Gig[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [pitches, setPitches] = useState<(Proposal & { project?: { title: string; budget: number; client?: { full_name: string } } })[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [analytics, setAnalytics] = useState<ListingAnalytic[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);
  const [receivedReviews, setReceivedReviews] = useState<ReviewWithReviewer[]>([]);
  const [submittedReviewsByOrder, setSubmittedReviewsByOrder] = useState<Record<string, Review>>({});

  const [financials, setFinancials] = useState<ArtisanFinancials>({
    available_earnings: 0,
    locked_escrow: 0,
    total_completed_earnings: 0,
  });

  const [isUploading, setIsUploading] = useState(false);

  // Goal tracker
  const [goalName, setGoalName] = useState("Grow my business");
  const [goalTarget, setGoalTarget] = useState("150000");
  const [isEditingGoal, setIsEditingGoal] = useState(false);

  // Service form (create or edit)
  const [editingGigId, setEditingGigId] = useState<string | null>(null);
  const [newGigTitle, setNewGigTitle] = useState("");
  const [newGigDesc, setNewGigDesc] = useState("");
  const [newGigPrice, setNewGigPrice] = useState("");
  const [newGigPricingType, setNewGigPricingType] = useState<ServicePricingType>("starting_at");
  const [newGigCategory, setNewGigCategory] = useState<string>(GIG_CATEGORIES[0]);
  const [newGigDeliveryDays, setNewGigDeliveryDays] = useState("3");
  const [newGigDuration, setNewGigDuration] = useState("");
  const [newGigDeliveryMode, setNewGigDeliveryMode] = useState<DeliveryMode>("both");
  const [newGigImageUrl, setNewGigImageUrl] = useState("");
  const [newGigStatus, setNewGigStatus] = useState<ListingStatus>("published");
  const [isAddingGig, setIsAddingGig] = useState(false);
  const [isSavingGig, setIsSavingGig] = useState(false);

  // Product form (create or edit)
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [newProductTitle, setNewProductTitle] = useState("");
  const [newProductDesc, setNewProductDesc] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [newProductStock, setNewProductStock] = useState("1");
  const [newProductCategory, setNewProductCategory] = useState<string>("Fashion & Crafts");
  const [newProductVariants, setNewProductVariants] = useState("");
  const [newProductDeliveryMode, setNewProductDeliveryMode] = useState<ProductDeliveryMode>("both");
  const [newProductImageUrl, setNewProductImageUrl] = useState("");
  const [newProductStatus, setNewProductStatus] = useState<ListingStatus>("published");
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  const fetchGigs = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("gigs")
      .select("*")
      .eq("artisan_id", uid)
      .order("created_at", { ascending: false });
    if (data) setGigs(data as Gig[]);
  }, []);

  const fetchProducts = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("products")
      .select("*")
      .eq("artisan_id", uid)
      .order("created_at", { ascending: false });
    if (data) setProducts(data as Product[]);
  }, []);

  const fetchEnquiries = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("enquiries")
      .select("*")
      .eq("recipient_id", uid)
      .order("created_at", { ascending: false });
    if (data) setEnquiries(data as Enquiry[]);
  }, []);

  const fetchPitches = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("proposals")
      .select("*, project:projects(title, budget, client_id)")
      .eq("artisan_id", uid)
      .order("created_at", { ascending: false });
    if (data) {
      const proposalRows = data as (Proposal & { project?: { title: string; budget: number; client_id: string } | null })[];
      const clientIds = proposalRows.flatMap((proposal) => proposal.project?.client_id ? [proposal.project.client_id] : []);
      const profilesMap = await fetchPublicProfilesMap(clientIds);
      setPitches(
        proposalRows.map((proposal) => ({
          ...proposal,
          project: proposal.project
            ? { ...proposal.project, client: profilesMap[proposal.project.client_id] }
            : undefined,
        }))
      );
    }
  }, []);

  const fetchOrders = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("artisan_id", uid)
      .neq("order_status", "cancelled")
      .order("created_at", { ascending: false });
    if (data) {
      const orderRows = data as Order[];
      const profilesMap = await fetchPublicProfilesMap(orderRows.map((order) => order.client_id));
      setOrders(orderRows.map((order) => ({ ...order, client: profilesMap[order.client_id] })));
    }
  }, []);

  const fetchBookings = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("bookings")
      .select("*")
      .eq("provider_id", uid)
      .order("created_at", { ascending: false });
    if (data) {
      const bookingRows = data as Booking[];
      const profilesMap = await fetchPublicProfilesMap(bookingRows.map((booking) => booking.customer_id));
      setBookings(bookingRows.map((booking) => ({ ...booking, customer: profilesMap[booking.customer_id] })));
    }
  }, []);

  const fetchAnalytics = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("listing_analytics")
      .select("*")
      .eq("owner_id", uid);
    if (data) setAnalytics(data as ListingAnalytic[]);
  }, []);

  const fetchReviews = useCallback(async (uid: string) => {
    const [{ data: received }, { data: authored }] = await Promise.all([
      supabase
        .from("reviews")
        .select("*")
        .eq("reviewee_id", uid)
        .or("is_hidden.is.null,is_hidden.eq.false")
        .order("created_at", { ascending: false }),
      supabase
        .from("reviews")
        .select("*")
        .eq("reviewer_id", uid),
    ]);

    if (received) {
      const raw = received as Review[];
      const profilesMap = await fetchPublicProfilesMap(raw.map((r) => r.reviewer_id));
      setReceivedReviews(raw.map((r) => ({ ...r, reviewer: profilesMap[r.reviewer_id] })));
    }

    if (authored) {
      const map: Record<string, Review> = {};
      for (const r of authored as Review[]) {
        map[r.order_id] = r;
      }
      setSubmittedReviewsByOrder(map);
    }
  }, []);

  const fetchFinancials = useCallback(async (uid: string) => {
    const { data } = await supabase.rpc("get_artisan_financials", { uid });
    if (data) {
      const row = Array.isArray(data) ? data[0] : data;
      if (row) {
        setFinancials({
          available_earnings: row.available_earnings ?? 0,
          locked_escrow: row.locked_escrow ?? 0,
          total_completed_earnings: row.total_completed ?? row.total_completed_earnings ?? 0,
        });
      }
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      setPageLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        syncAuthCookie(false);
        router.replace("/auth/login?redirect=/dashboard/artisan");
        return;
      }

      setUserId(user.id);

      const profile = await ensureUserProfile(user);
      if (profile) setUserProfile(profile);

      await Promise.all([
        fetchGigs(user.id),
        fetchProducts(user.id),
        fetchEnquiries(user.id),
        fetchBookings(user.id),
        fetchAnalytics(user.id),
        fetchPitches(user.id),
        fetchOrders(user.id),
        fetchReviews(user.id),
        fetchFinancials(user.id),
      ]);

      setPageLoading(false);
    };

    void init();
  }, [router, fetchGigs, fetchProducts, fetchEnquiries, fetchBookings, fetchAnalytics, fetchPitches, fetchOrders, fetchReviews, fetchFinancials]);

  const isBusiness = userProfile?.role === "business";
  const storefrontPath = getStorefrontPath(userProfile, userId || undefined);
  const artisanRank = userProfile?.rank || "Bronze";
  const { available_earnings: availableEarnings, locked_escrow: lockedEscrow, total_completed_earnings: totalCompletedEarnings } = financials;
  const compactNumber = (value: number) => new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 }).format(value);
  const compactSales = totalCompletedEarnings >= 1000
    ? new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", notation: "compact", maximumFractionDigits: 1 }).format(totalCompletedEarnings)
    : `₦${totalCompletedEarnings.toLocaleString("en-NG")}`;
  const progressPercent = Math.min(
    Math.round(((availableEarnings + lockedEscrow + totalCompletedEarnings) / Math.max(parseFloat(goalTarget || "1"), 1)) * 100),
    100
  );

  const handleCopyStorefront = async () => {
    const fullUrl = userProfile?.slug && userProfile.storefront_published
      ? storefrontUrl(userProfile.slug)
      : `https://kowon.ng${storefrontPath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const uploadListingImage = async (file: File, folder: string): Promise<string | null> => {
    if (!userId) return null;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert("Please upload a JPG, PNG, or WebP image.");
      return null;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert("Image must be 2MB or smaller.");
      return null;
    }
    const ext = file.name.split(".").pop() || "png";
    const filePath = `${userId}/${folder}-${Date.now()}.${ext}`;
    const bucket = folder.startsWith("product") ? "product-photos" : "avatars";
    const { error } = await supabase.storage.from(bucket).upload(filePath, file, { upsert: true });
    if (error) {
      alert("Image upload failed: " + error.message);
      return null;
    }
    const {
      data: { publicUrl },
    } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return publicUrl;
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    setIsUploading(true);
    try {
      const publicUrl = await uploadListingImage(file, "avatar");
      if (!publicUrl) return;
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", userId);
      if (updateError) {
        alert("Failed to update photo: " + updateError.message);
        return;
      }
      setUserProfile((prev) => (prev ? { ...prev, avatar_url: publicUrl } : null));
    } finally {
      setIsUploading(false);
    }
  };

  const resetGigForm = () => {
    setEditingGigId(null);
    setNewGigTitle("");
    setNewGigDesc("");
    setNewGigPrice("");
    setNewGigPricingType("starting_at");
    setNewGigCategory(GIG_CATEGORIES[0]);
    setNewGigDeliveryDays("3");
    setNewGigDuration("");
    setNewGigDeliveryMode("both");
    setNewGigImageUrl("");
    setNewGigStatus("published");
    setIsAddingGig(false);
  };

  const startEditGig = (gig: Gig) => {
    setEditingGigId(gig.id);
    setNewGigTitle(gig.title);
    setNewGigDesc(gig.description || "");
    setNewGigPrice(String(gig.starting_price ?? 0));
    setNewGigPricingType(gig.pricing_type || "starting_at");
    setNewGigCategory(gig.category);
    setNewGigDeliveryDays(String(gig.delivery_days ?? 3));
    setNewGigDuration(gig.duration_label || "");
    setNewGigDeliveryMode(gig.delivery_mode || "both");
    setNewGigImageUrl(gig.image_url || "");
    setNewGigStatus(gig.status || (gig.is_active ? "published" : "draft"));
    setIsAddingGig(true);
  };

  const handleSaveGig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGigTitle.trim() || !userId) return;
    if (newGigPricingType !== "quote" && !newGigPrice) return;

    setIsSavingGig(true);
    const payload = {
      artisan_id: userId,
      title: newGigTitle.trim(),
      description: newGigDesc.trim(),
      category: newGigCategory,
      starting_price: newGigPricingType === "quote" ? parseFloat(newGigPrice || "0") : parseFloat(newGigPrice),
      pricing_type: newGigPricingType,
      delivery_days: Math.max(parseInt(newGigDeliveryDays || "1", 10), 1),
      duration_label: newGigDuration.trim() || null,
      delivery_mode: newGigDeliveryMode,
      home_service: newGigDeliveryMode === "home_service",
      image_url: newGigImageUrl.trim() || null,
      status: newGigStatus,
      is_active: newGigStatus === "published",
      updated_at: new Date().toISOString(),
    };

    const { error } = editingGigId
      ? await supabase.from("gigs").update(payload).eq("id", editingGigId).eq("artisan_id", userId)
      : await supabase.from("gigs").insert({ ...payload, skills: [] });

    if (error) {
      alert("Failed to save service: " + error.message);
      setIsSavingGig(false);
      return;
    }

    await fetchGigs(userId);
    resetGigForm();
    setIsSavingGig(false);
  };

  const handleGigStatusChange = async (gigId: string, nextStatus: ListingStatus) => {
    if (!userId) return;
    await supabase
      .from("gigs")
      .update({ status: nextStatus, is_active: nextStatus === "published", updated_at: new Date().toISOString() })
      .eq("id", gigId)
      .eq("artisan_id", userId);
    await fetchGigs(userId);
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setNewProductTitle("");
    setNewProductDesc("");
    setNewProductPrice("");
    setNewProductStock("1");
    setNewProductCategory("Fashion & Crafts");
    setNewProductVariants("");
    setNewProductDeliveryMode("both");
    setNewProductImageUrl("");
    setNewProductStatus("published");
    setIsAddingProduct(false);
  };

  const startEditProduct = (prod: Product) => {
    setEditingProductId(prod.id);
    setNewProductTitle(prod.title);
    setNewProductDesc(prod.description || "");
    setNewProductPrice(String(prod.price ?? 0));
    setNewProductStock(String(prod.in_stock ?? 1));
    setNewProductCategory(prod.category);
    setNewProductVariants((prod.variants || []).join(", "));
    setNewProductDeliveryMode(prod.delivery_mode || "both");
    setNewProductImageUrl(prod.image_url || "");
    setNewProductStatus(prod.status || (prod.is_active ? "published" : "draft"));
    setIsAddingProduct(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductTitle.trim() || !newProductPrice || !userId) return;

    setIsSavingProduct(true);
    const variants = newProductVariants
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);

    const payload = {
      artisan_id: userId,
      title: newProductTitle.trim(),
      description: newProductDesc.trim(),
      category: newProductCategory,
      price: parseFloat(newProductPrice),
      in_stock: Math.max(parseInt(newProductStock || "0", 10), 0),
      variants,
      delivery_mode: newProductDeliveryMode,
      image_url: newProductImageUrl.trim() || null,
      status: newProductStatus,
      is_active: newProductStatus === "published",
      updated_at: new Date().toISOString(),
    };

    const { error } = editingProductId
      ? await supabase.from("products").update(payload).eq("id", editingProductId).eq("artisan_id", userId)
      : await supabase.from("products").insert(payload);

    if (error) {
      alert("Failed to save product: " + error.message);
      setIsSavingProduct(false);
      return;
    }

    await fetchProducts(userId);
    resetProductForm();
    setIsSavingProduct(false);
  };

  const handleProductStatusChange = async (productId: string, nextStatus: ListingStatus) => {
    if (!userId) return;
    await supabase
      .from("products")
      .update({ status: nextStatus, is_active: nextStatus === "published", updated_at: new Date().toISOString() })
      .eq("id", productId)
      .eq("artisan_id", userId);
    await fetchProducts(userId);
  };

  const handleEnquiryStatus = async (enquiryId: string, status: "replied" | "closed") => {
    if (!userId) return;
    await supabase.from("enquiries").update({ status }).eq("id", enquiryId).eq("recipient_id", userId);
    await fetchEnquiries(userId);
  };

  const handleMarkDelivered = async (orderId: string) => {
    if (!userId) return;
    const { error } = await supabase.rpc("mark_order_delivered", { p_order_id: orderId });
    if (error) {
      alert("Could not mark order delivered: " + error.message);
      return;
    }
    await fetchOrders(userId);
  };

  const handleCancelSubscription = async () => {
    if (!userId) return;
    await supabase
      .from("profiles")
      .update({ is_subscribed: false, rank: "Bronze" })
      .eq("id", userId);
    setUserProfile((prev) => (prev ? { ...prev, is_subscribed: false, rank: "Bronze" } : null));
  };

  if (pageLoading) {
    return (
      <div className={`${brandStyles.market} ${brandStyles.workspace} min-h-screen bg-background text-foreground flex flex-col font-sans`}>
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <CoinLoader label="Loading your storefront" size={64} />
            <span className="text-sm text-stone-600 normal-case tracking-normal font-bold">Loading your storefront…</span>
          </div>
        </div>
      </div>
    );
  }

  const newEnquiriesCount = enquiries.filter((e) => e.status === "new").length;
  const pendingBookingsCount = bookings.filter((b) => b.status === "pending").length;
  const totalViews = analytics.reduce((sum, row) => sum + Number(row.view_count || 0), 0);
  const totalLeads = enquiries.length + bookings.length + orders.length;
  const conversionRate = totalViews > 0 ? Math.min(Math.round((totalLeads / totalViews) * 100), 100) : 0;
  const displayName = isBusiness
    ? userProfile?.company_name || userProfile?.full_name || "Business Storefront"
    : userProfile?.full_name || "My Storefront";

  return (
    <div className={`${brandStyles.market} ${brandStyles.workspace} min-h-screen bg-background text-foreground flex flex-col font-sans`}>
      <Navbar />

      <main className={`app-container flex-1 w-full px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 ${brandStyles.artisanDashboard} ${isBusiness ? businessStyles.businessPage : ""}`}>
        {isBusiness && <section className={businessStyles.businessHome}>
          <header className={businessStyles.welcome}>
            <div className={businessStyles.welcomeCopy}>
              <span className={businessStyles.eyebrow}>Your Kowon business</span>
              <h1>Good day, {userProfile?.full_name?.split(" ")[0] || "there"} <span aria-hidden="true">👋</span></h1>
              <p>Let’s help more people find {displayName}.</p>
            </div>
            <Link href={storefrontPath} className={businessStyles.profilePreview}>
              <span className={businessStyles.profilePreviewLabel}>View your page <ArrowRight size={15}/></span>
              <span className={businessStyles.profileAvatar}>{userProfile?.avatar_url ? <Image src={userProfile.avatar_url} alt="" fill sizes="46px" unoptimized /> : displayName.substring(0, 1).toUpperCase()}</span>
            </Link>
          </header>

          <section className={businessStyles.metrics} id="business-insights" aria-label="Business activity">
            <div><Eye size={19}/><strong>{compactNumber(totalViews)}</strong><span>Profile views</span></div>
            <div><Package size={19}/><strong>{compactNumber(orders.length)}</strong><span>Orders</span></div>
            <div><Wallet size={19}/><strong>{compactSales}</strong><span>Total sales</span></div>
            <div><MessageSquare size={19}/><strong>{compactNumber(newEnquiriesCount)}</strong><span>New enquiries</span></div>
          </section>

          <section className={businessStyles.nextStep}>
            <div className={businessStyles.nextStepMark}><Sparkles size={24}/></div>
            <div className={businessStyles.nextStepCopy}>
              <span>Grow faster on KÒ WÓN</span>
              <h2>{!userProfile?.storefront_published ? "Finish your storefront" : products.length === 0 ? "Add your first product" : "Keep your catalogue fresh"}</h2>
              <p>{!userProfile?.storefront_published ? "Add your business details and photos, then publish when you’re ready." : products.length === 0 ? "Show what you sell with a photo, price and a short description." : "New photos and clear product details help customers know what you offer."}</p>
            </div>
            <div className={businessStyles.nextStepChart} aria-hidden="true"><span/><span/><span/><span/><i/></div>
            <Link href={!userProfile?.storefront_published ? "/profile/edit" : "#business-catalogue"} onClick={!userProfile?.storefront_published ? undefined : () => { setActiveSubTab("products"); setIsAddingProduct(true); }} className={businessStyles.nextStepButton}>{!userProfile?.storefront_published ? "Set up storefront" : "Add a product"}<ArrowRight size={16}/></Link>
          </section>

          <div className={businessStyles.sectionHeading}><h2>Your business</h2><Link href="/profile/edit">Manage everything <ArrowRight size={16}/></Link></div>
          <section className={businessStyles.businessCard}>
            <div className={businessStyles.businessIdentity}>
              <span className={businessStyles.businessLogo}>{userProfile?.avatar_url ? <Image src={userProfile.avatar_url} alt="" fill sizes="66px" unoptimized /> : <Store size={26}/>}</span>
              <div><h2>{displayName}{userProfile?.business_verified && <span className={businessStyles.verifiedMark} title="Verified business"><CheckCircle2 size={17}/></span>}</h2><p>{userProfile?.skill_category || "Local business"}<span className={businessStyles.businessLocation}><MapPin size={14}/>{userProfile?.location || "Add your area in your profile"}</span></p></div>
              <Link href="/profile/edit" className={businessStyles.editProfile}>Edit profile <ChevronRight size={16}/></Link>
            </div>
            <div className={businessStyles.quickActions}>
              <button type="button" onClick={() => { setActiveSubTab("products"); setIsAddingProduct(true); document.getElementById("business-catalogue")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}><Package size={20}/><span>Add products</span></button>
              <Link href="/profile/edit"><Store size={20}/><span>Update store</span></Link>
              <button type="button" onClick={() => { setActiveSubTab("showcase"); setIsAddingGig(true); document.getElementById("business-catalogue")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}><Briefcase size={20}/><span>Add a service</span></button>
              <Link href="/dashboard/inbox"><MessageSquare size={20}/><span>Messages</span></Link>
            </div>
          </section>

          <section className={businessStyles.contentSection}>
            <div className={businessStyles.sectionHeading}><h2>Your content</h2><button type="button" onClick={() => { setActiveSubTab("products"); document.getElementById("business-catalogue")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>See all <ArrowRight size={16}/></button></div>
            <div className={businessStyles.contentGrid}>
              {[...products.map((item) => ({ type: "product" as const, id: item.id, title: item.title, category: item.category, image: item.image_url, price: `₦${item.price.toLocaleString("en-NG")}`, status: item.status || (item.is_active ? "published" : "draft"), item })), ...gigs.map((item) => ({ type: "service" as const, id: item.id, title: item.title, category: item.category, image: item.image_url, price: item.pricing_type === "quote" ? "Ask for a quote" : `From ₦${item.starting_price.toLocaleString("en-NG")}`, status: item.status || (item.is_active ? "published" : "draft"), item }))].slice(0, 3).map((entry) => <button type="button" key={`${entry.type}-${entry.id}`} className={businessStyles.contentCard} onClick={() => { if (entry.type === "product") { setActiveSubTab("products"); startEditProduct(entry.item); } else { setActiveSubTab("showcase"); startEditGig(entry.item); } document.getElementById("business-catalogue")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>
                <span className={businessStyles.contentPhoto}>{entry.image ? <Image src={entry.image} alt="" fill sizes="(max-width: 760px) 46vw, 28vw" unoptimized /> : <span>{entry.type === "product" ? <Package size={30}/> : <Briefcase size={30}/>}</span>}<small className={entry.status === "published" ? businessStyles.published : businessStyles.draft}>{entry.status === "published" ? "Published" : entry.status === "archived" ? "Archived" : "Draft"}</small></span>
                <span className={businessStyles.contentDetails}><strong>{entry.title}</strong><small>{entry.category} · {entry.price}</small></span><span className={businessStyles.moreDots} aria-hidden="true">···</span>
              </button>)}
              {products.length + gigs.length === 0 && <div className={businessStyles.emptyContent}><Package size={25}/><div><strong>Your storefront is ready for its first listing</strong><p>Add a product or service and it will appear here.</p></div><button type="button" onClick={() => { setActiveSubTab("products"); setIsAddingProduct(true); document.getElementById("business-catalogue")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Add a product <ArrowRight size={15}/></button></div>}
            </div>
          </section>

          <section className={businessStyles.recentActivity}>
            <div className={businessStyles.sectionHeading}><h2>Recent activity</h2><Link href="/dashboard/inbox">See all <ArrowRight size={16}/></Link></div>
            {orders[0] ? <div className={businessStyles.activityItem}><span className={businessStyles.activityIcon}><Package size={20}/></span><div><strong>{orders[0].title}</strong><p>{orders[0].order_status.replaceAll("_", " ")} · ₦{orders[0].amount.toLocaleString("en-NG")}</p></div><time dateTime={orders[0].created_at}>{new Date(orders[0].created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}</time></div> : newEnquiriesCount > 0 ? <div className={businessStyles.activityItem}><span className={businessStyles.activityIcon}><MessageSquare size={20}/></span><div><strong>{newEnquiriesCount} new customer {newEnquiriesCount === 1 ? "message" : "messages"}</strong><p>Reply to questions about your products and services.</p></div><Link href="/dashboard/inbox">Reply <ArrowRight size={15}/></Link></div> : <div className={businessStyles.quietActivity}><span>When a customer contacts you or places an order, you’ll see it here.</span><Link href="/discover">See what customers can discover <ArrowRight size={15}/></Link></div>}
          </section>
        </section>}

        {!isBusiness && <section className={`lg:col-span-12 ${brandStyles.artisanHero}`}>
          <div className={brandStyles.artisanHeroCopy}>
            <span className="eyebrow">{isBusiness ? "Your business on Kowon" : "Your work on Kowon"}</span>
            <h1>{displayName}</h1>
            <p>Your place to show what you make, meet customers, and keep work moving.</p>
            <div className={brandStyles.artisanHeroActions}>
              <Link href={storefrontPath} className="button-primary">View public storefront <ExternalLink className="h-4 w-4" /></Link>
              <button type="button" onClick={handleCopyStorefront} className="button-secondary">
                {copiedLink ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                {copiedLink ? "Link copied" : "Share your page"}
              </button>
            </div>
          </div>
          <div className={brandStyles.artisanHeroPortrait}>
            {userProfile?.avatar_url ? <img src={userProfile.avatar_url} alt="" /> : <span>{displayName.substring(0, 2).toUpperCase()}</span>}
            <small>{userProfile?.skill_category || (isBusiness ? "Local business" : "Independent talent")}</small>
          </div>
        </section>}

        {/* Left Columns */}
        {!isBusiness && <div className="lg:col-span-4 space-y-6">
          {/* Profile Overview */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <div className="flex items-center gap-4">
              <label className="cursor-pointer block relative h-14 w-14 rounded-full overflow-hidden border border-border hover:border-primary transition-all duration-300 shrink-0">
                {isUploading ? (
                  <div className="h-full w-full bg-neutral-100 flex items-center justify-center">
                    <span className="inline-block h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : userProfile?.avatar_url ? (
                  <img src={userProfile.avatar_url} alt={displayName} className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                    {displayName.substring(0, 2).toUpperCase()}
                  </div>
                )}
                <input aria-label="Upload a photo" type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" disabled={isUploading} />
              </label>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-foreground truncate">{displayName}</h3>
                <p className="text-xs text-stone-600 truncate">
                  {userProfile?.skill_category || userProfile?.school || "Independent Provider"}
                </p>
                <span className="bg-primary/20 text-primary border border-primary/30 text-xs font-bold px-2 py-0.5 mt-1 inline-flex items-center gap-1">
                  {isBusiness && <Building2 className="h-3 w-3" />}
                  {isBusiness ? "Business Owner" : "Independent Talent"}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-border flex flex-wrap gap-2">
              <Link
                href="/profile/edit"
                className="flex-1 text-center border border-border text-xs font-bold px-3 py-2 hover:border-primary transition-colors flex items-center justify-center gap-1.5"
              >
                Edit profile
                <Edit3 className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/dashboard/inbox"
                className="flex-1 text-center bg-primary/10 text-primary border border-primary/20 text-xs font-bold px-3 py-2 hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Messages
              </Link>
            </div>
          </div>

          {/* Financial Status */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
              Financial Status
            </span>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-sm text-stone-600 font-semibold">Available</span>
                <p className="text-xl font-bold text-foreground font-sans">₦{availableEarnings.toLocaleString()}</p>
              </div>
              <div className="space-y-1">
                <span className="text-sm text-stone-600 font-semibold">Order amount on hold</span>
                <p className="text-xl font-bold text-primary font-sans">₦{lockedEscrow.toLocaleString()}</p>
              </div>
            </div>

            <div className="border-t border-border pt-4 flex justify-between items-center">
              <div>
                <span className="text-sm text-stone-600">Total Completed</span>
                <p className="text-sm font-semibold">₦{totalCompletedEarnings.toLocaleString()}</p>
              </div>
              <span className="bg-primary/10 text-primary text-xs font-bold px-3 py-1.5 flex items-center gap-1">
                <Wallet className="h-3.5 w-3.5" />
                Orders
              </span>
            </div>
          </div>

          {/* Goal Tracker */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold">
                Revenue Goal Tracker
              </span>
              <button
                onClick={() => setIsEditingGoal(!isEditingGoal)}
                className="text-sm text-primary font-bold hover:underline cursor-pointer"
              >
                {isEditingGoal ? "Close" : "Edit"}
              </button>
            </div>

            {isEditingGoal ? (
              <div className="space-y-3 p-3 bg-background border border-border">
                <div className="space-y-1">
                  <label className="text-sm text-stone-600 font-semibold">What are you targeting?</label>
                  <input
                    aria-label="Goal name"
                    type="text"
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    className="w-full bg-background border border-border text-sm p-2 outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm text-stone-600 font-semibold">Target amount (₦)</label>
                  <input
                    aria-label="Target amount"
                    type="text"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value.replace(/[^0-9]/g, ""))}
                    className="w-full bg-background border border-border text-sm p-2 outline-none focus:border-primary"
                  />
                </div>
                <button
                  onClick={() => setIsEditingGoal(false)}
                  className="bg-primary text-primary-foreground w-full py-1.5 text-sm font-semibold"
                >
                  Save Goal
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5 font-sans">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Targeting: {goalName}
                  </h4>
                  <p className="text-sm text-stone-600 mt-1">
                    Goal Target: ₦{parseFloat(goalTarget || "0").toLocaleString()}
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center text-sm text-stone-600">
                    <span>Progress Tracker</span>
                    <span className="font-semibold text-primary">{progressPercent}%</span>
                  </div>
                  <div className="h-2 w-full bg-stone-100 overflow-hidden">
                    <div className="h-full bg-primary transition-all duration-1000 ease-out" style={{ width: `${progressPercent}%` }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Profile Status */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold">
                Profile Status
              </span>
              <span className="bg-orange-500/10 text-orange-600 border-orange-500/20 text-xs font-bold px-2 py-0.5 border">
                {artisanRank}
              </span>
            </div>
            <div className="text-sm space-y-1 text-stone-600">
              <div className="flex justify-between">
                <span>Completed Orders</span>
                <span className="font-semibold text-foreground">{userProfile?.completed_jobs ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Rating Average</span>
                <span className="font-semibold text-foreground">{userProfile?.avg_rating?.toFixed(1) ?? "0.0"}</span>
              </div>
            </div>
            {artisanRank === "Gold Pro" && (
              <button
                type="button"
                onClick={handleCancelSubscription}
                className="w-full border border-border hover:border-red-500 hover:text-red-500 text-sm font-semibold py-2 transition-colors"
              >
                Cancel Subscription
              </button>
            )}
          </div>

          {/* Business Analytics */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold flex items-center gap-1.5">
                <BarChart3 className="h-4 w-4 text-primary" />
                Storefront Insights
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-background border border-border p-3">
                <span className="text-xs text-stone-500 block">Profile & Listing Views</span>
                <strong className="text-lg font-bold">{totalViews.toLocaleString()}</strong>
              </div>
              <div className="bg-background border border-border p-3">
                <span className="text-xs text-stone-500 block">Enquiries & Bookings</span>
                <strong className="text-lg font-bold">{enquiries.length + bookings.length}</strong>
              </div>
              <div className="bg-background border border-border p-3 col-span-2 flex items-center justify-between">
                <span className="text-xs text-stone-500">Lead Conversion</span>
                <strong className="text-sm font-bold text-primary">{conversionRate}%</strong>
              </div>
            </div>
          </div>
        </div>}

        {/* Right Columns */}
        <div className={`${isBusiness ? "lg:col-span-12" : "lg:col-span-8"} space-y-8`}>
          {/* Active Orders */}
          <div className="space-y-4">
            <h2 className="font-sans text-2xl font-bold flex items-center gap-2">
              <Layers className="h-6 w-6 text-primary shrink-0" />
              Orders
            </h2>

            {orders.length === 0 ? (
              <div className="bg-card rounded-2xl border border-border p-6">
                <p className="text-sm text-stone-600 text-center">No orders yet.</p>
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="bg-card rounded-2xl border border-border p-6 space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{order.title}</h3>
                      <p className="text-sm text-stone-600 mt-0.5">
                        Customer: {order.client?.company_name || order.client?.full_name || "—"} • Budget: ₦{order.amount.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-xs font-bold px-2.5 py-1 border ${
                        order.order_status === "completed"
                          ? "bg-green-500/10 text-green-700 border-green-500/20"
                          : "bg-primary/10 text-primary border-primary/20"
                      }`}>
                        {order.order_status === "in_progress"
                          ? "In Progress"
                          : order.order_status === "delivered"
                            ? "Review Pending"
                            : order.order_status === "revision"
                              ? "Revision Requested"
                              : order.order_status}
                      </span>
                      {(order.order_status === "in_progress" || order.order_status === "revision") && (
                        <button
                          type="button"
                          onClick={() => handleMarkDelivered(order.id)}
                          className="bg-primary text-primary-foreground text-xs font-bold px-3 py-1.5 hover:bg-foreground hover:text-background transition-colors cursor-pointer"
                        >
                          Mark Delivered
                        </button>
                      )}
                      {order.order_status === "completed" && userId && (
                        <OrderReviewAction
                          orderId={order.id}
                          orderTitle={order.title}
                          revieweeId={order.client_id}
                          revieweeName={order.client?.company_name || order.client?.full_name || "Customer"}
                          currentUserId={userId}
                          existingReview={submittedReviewsByOrder[order.id]}
                          onSubmitted={() => fetchReviews(userId)}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setActiveReceipt({
                            reference: `ORD-${order.id.slice(0, 8).toUpperCase()}`,
                            kind: "Order",
                            title: order.title,
                            providerName: displayName,
                            customerName: order.client?.company_name || order.client?.full_name || "Customer",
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
                </div>
              ))
            )}
          </div>

          {/* Catalogue, Enquiries & Offers */}
          <div id={isBusiness ? "business-catalogue" : undefined} className={`space-y-6 ${isBusiness ? businessStyles.catalogue : ""}`}>
            <div className="flex flex-wrap justify-between items-center gap-3 border-b border-border pb-2">
              <div className="flex flex-wrap gap-5 text-sm font-semibold">
                <button
                  onClick={() => setActiveSubTab("showcase")}
                  className={`pb-2.5 transition-all cursor-pointer ${activeSubTab === "showcase" ? "border-b-2 border-primary text-foreground" : "text-stone-600 hover:text-foreground"}`}
                >
                  Services ({gigs.length})
                </button>
                <button
                  onClick={() => setActiveSubTab("products")}
                  className={`pb-2.5 transition-all cursor-pointer ${activeSubTab === "products" ? "border-b-2 border-primary text-foreground" : "text-stone-600 hover:text-foreground"}`}
                >
                  Products ({products.length})
                </button>
                <button
                  onClick={() => setActiveSubTab("bookings")}
                  className={`pb-2.5 transition-all cursor-pointer flex items-center gap-1.5 ${activeSubTab === "bookings" ? "border-b-2 border-primary text-foreground" : "text-stone-600 hover:text-foreground"}`}
                >
                  Bookings ({bookings.length})
                  {pendingBookingsCount > 0 && (
                    <span className="bg-primary text-primary-foreground text-[11px] font-bold px-1.5 py-0.5 rounded-full">
                      {pendingBookingsCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveSubTab("enquiries")}
                  className={`pb-2.5 transition-all cursor-pointer flex items-center gap-1.5 ${activeSubTab === "enquiries" ? "border-b-2 border-primary text-foreground" : "text-stone-600 hover:text-foreground"}`}
                >
                  Enquiries ({enquiries.length})
                  {newEnquiriesCount > 0 && (
                    <span className="bg-primary text-primary-foreground text-[11px] font-bold px-1.5 py-0.5 rounded-full">
                      {newEnquiriesCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveSubTab("pitches")}
                  className={`pb-2.5 transition-all cursor-pointer ${activeSubTab === "pitches" ? "border-b-2 border-primary text-foreground" : "text-stone-600 hover:text-foreground"}`}
                >
                  Job offers ({pitches.length})
                </button>
                <button
                  onClick={() => setActiveSubTab("reviews")}
                  className={`pb-2.5 transition-all cursor-pointer ${activeSubTab === "reviews" ? "border-b-2 border-primary text-foreground" : "text-stone-600 hover:text-foreground"}`}
                >
                  Reviews ({receivedReviews.length})
                </button>
              </div>

              {activeSubTab === "showcase" && (
                <button
                  onClick={() => {
                    if (isAddingGig) resetGigForm();
                    else setIsAddingGig(true);
                  }}
                  className="bg-primary text-primary-foreground text-sm font-bold px-3 py-1.5 hover:bg-foreground hover:text-background transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {isAddingGig ? "Cancel" : "Add service"}
                </button>
              )}

              {activeSubTab === "products" && (
                <button
                  onClick={() => {
                    if (isAddingProduct) resetProductForm();
                    else setIsAddingProduct(true);
                  }}
                  className="bg-primary text-primary-foreground text-sm font-bold px-3 py-1.5 hover:bg-foreground hover:text-background transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {isAddingProduct ? "Cancel" : "Add product"}
                </button>
              )}
            </div>

            {/* Add / Edit Service Form */}
            {activeSubTab === "showcase" && isAddingGig && (
              <form onSubmit={handleSaveGig} className="bg-card rounded-2xl border border-border p-5 space-y-4">
                <h3 className="text-sm font-bold text-stone-700">
                  {editingGigId ? "Edit Service" : "Add a Service"}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Service Title *</label>
                    <input
                      aria-label="Service Title"
                      type="text"
                      required
                      placeholder="e.g. Custom Ankara Suit Tailoring"
                      value={newGigTitle}
                      onChange={(e) => setNewGigTitle(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Category *</label>
                    <select
                      aria-label="Service Category"
                      value={newGigCategory}
                      onChange={(e) => setNewGigCategory(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    >
                      {GIG_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-600 block">Description</label>
                  <textarea
                    aria-label="Service Description"
                    rows={3}
                    value={newGigDesc}
                    onChange={(e) => setNewGigDesc(e.target.value)}
                    placeholder="What is included, requirements, and what the customer gets."
                    className="w-full bg-background border border-border text-sm p-2.5 resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Pricing Type</label>
                    <select
                      aria-label="Pricing Type"
                      value={newGigPricingType}
                      onChange={(e) => setNewGigPricingType(e.target.value as ServicePricingType)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    >
                      <option value="starting_at">Starting from</option>
                      <option value="fixed">Fixed price</option>
                      <option value="quote">Request quote</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">
                      {newGigPricingType === "quote" ? "Estimate (optional ₦)" : "Price (₦) *"}
                    </label>
                    <input
                      aria-label="Service Price"
                      type="text"
                      required={newGigPricingType !== "quote"}
                      placeholder="e.g. 25000"
                      value={newGigPrice}
                      onChange={(e) => setNewGigPrice(e.target.value.replace(/[^0-9]/g, ""))}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Delivery Days</label>
                    <input
                      aria-label="Delivery Days"
                      type="text"
                      value={newGigDeliveryDays}
                      onChange={(e) => setNewGigDeliveryDays(e.target.value.replace(/[^0-9]/g, ""))}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Session Duration</label>
                    <input
                      aria-label="Session Duration"
                      type="text"
                      placeholder="e.g. 90 mins"
                      value={newGigDuration}
                      onChange={(e) => setNewGigDuration(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Fulfilment Mode</label>
                    <select
                      aria-label="Fulfilment Mode"
                      value={newGigDeliveryMode}
                      onChange={(e) => setNewGigDeliveryMode(e.target.value as DeliveryMode)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    >
                      {(Object.keys(DELIVERY_MODE_LABELS) as DeliveryMode[]).map((m) => (
                        <option key={m} value={m}>{DELIVERY_MODE_LABELS[m]}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Listing Photo</label>
                    <div className="flex gap-2">
                      <input
                        aria-label="Service Photo URL"
                        type="text"
                        placeholder="Upload or paste URL"
                        value={newGigImageUrl}
                        onChange={(e) => setNewGigImageUrl(e.target.value)}
                        className="flex-1 bg-background border border-border text-sm p-2.5"
                      />
                      <button
                        type="button"
                        onClick={() => gigPhotoRef.current?.click()}
                        className="border border-border px-3 text-xs font-semibold hover:border-primary"
                      >
                        <ImagePlus className="h-4 w-4" />
                      </button>
                      <input
                        ref={gigPhotoRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await uploadListingImage(file, "gig");
                          if (url) setNewGigImageUrl(url);
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Status</label>
                    <select
                      aria-label="Listing Status"
                      value={newGigStatus}
                      onChange={(e) => setNewGigStatus(e.target.value as ListingStatus)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    >
                      <option value="published">Published (Live)</option>
                      <option value="draft">Draft (Hidden)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingGig}
                  className="bg-primary text-primary-foreground text-sm font-bold px-6 py-2.5 hover:bg-foreground hover:text-background transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isSavingGig && <CoinLoader size={14} label="Working" />}
                  {editingGigId ? "Update service" : "Save service"}
                </button>
              </form>
            )}

            {/* Add / Edit Product Form */}
            {activeSubTab === "products" && isAddingProduct && (
              <form onSubmit={handleSaveProduct} className="bg-card rounded-2xl border border-border p-5 space-y-4">
                <h3 className="text-sm font-bold text-stone-700">
                  {editingProductId ? "Edit Product" : "Add a Product"}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Product Name *</label>
                    <input
                      aria-label="Product Name"
                      type="text"
                      required
                      placeholder="e.g. Handmade Leather Tote Bag"
                      value={newProductTitle}
                      onChange={(e) => setNewProductTitle(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Category *</label>
                    <select
                      aria-label="Product Category"
                      value={newProductCategory}
                      onChange={(e) => setNewProductCategory(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    >
                      {GIG_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-600 block">Description</label>
                  <AiDescriptionGenerator
                    title={newProductTitle}
                    category={newProductCategory}
                    variants={newProductVariants}
                    deliveryMode={newProductDeliveryMode}
                    imageSource={newProductImageUrl || null}
                    currentDescription={newProductDesc}
                    onApplyDescription={setNewProductDesc}
                  />
                  <textarea
                    aria-label="Product Description"
                    rows={3}
                    value={newProductDesc}
                    onChange={(e) => setNewProductDesc(e.target.value)}
                    placeholder="Materials, sizing, condition, or delivery details."
                    className="w-full bg-background border border-border text-sm p-2.5 resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Price (₦) *</label>
                    <input
                      aria-label="Product Price"
                      type="text"
                      required
                      placeholder="e.g. 15000"
                      value={newProductPrice}
                      onChange={(e) => setNewProductPrice(e.target.value.replace(/[^0-9]/g, ""))}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Stock Available</label>
                    <input
                      aria-label="Stock Available"
                      type="text"
                      required
                      value={newProductStock}
                      onChange={(e) => setNewProductStock(e.target.value.replace(/[^0-9]/g, ""))}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Variants (comma separated)</label>
                    <input
                      aria-label="Product Variants"
                      type="text"
                      placeholder="e.g. Small, Medium, Large"
                      value={newProductVariants}
                      onChange={(e) => setNewProductVariants(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Fulfilment</label>
                    <select
                      aria-label="Product Delivery Mode"
                      value={newProductDeliveryMode}
                      onChange={(e) => setNewProductDeliveryMode(e.target.value as ProductDeliveryMode)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    >
                      <option value="both">Pickup & Delivery</option>
                      <option value="delivery">Delivery only</option>
                      <option value="pickup">Pickup only</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Product Photo</label>
                    <div className="flex gap-2">
                      <input
                        aria-label="Product Photo URL"
                        type="text"
                        placeholder="Upload or paste URL"
                        value={newProductImageUrl}
                        onChange={(e) => setNewProductImageUrl(e.target.value)}
                        className="flex-1 bg-background border border-border text-sm p-2.5"
                      />
                      <button
                        type="button"
                        onClick={() => productPhotoRef.current?.click()}
                        className="border border-border px-3 text-xs font-semibold hover:border-primary"
                      >
                        <ImagePlus className="h-4 w-4" />
                      </button>
                      <input
                        ref={productPhotoRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await uploadListingImage(file, "product");
                          if (url) setNewProductImageUrl(url);
                        }}
                      />
                    </div>
                    {newProductImageUrl && (
                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        <img
                          src={newProductImageUrl}
                          alt="Product preview"
                          className="h-14 w-14 object-cover border border-border"
                        />
                        <AiProductPhotoEnhancer
                          imageSource={newProductImageUrl}
                          onApply={async ({ file }) => {
                            const url = await uploadListingImage(file, "product-enhanced");
                            if (url) setNewProductImageUrl(url);
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-600 block">Status</label>
                    <select
                      aria-label="Product Status"
                      value={newProductStatus}
                      onChange={(e) => setNewProductStatus(e.target.value as ListingStatus)}
                      className="w-full bg-background border border-border text-sm p-2.5"
                    >
                      <option value="published">Published (Live)</option>
                      <option value="draft">Draft (Hidden)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="bg-primary text-primary-foreground text-sm font-bold px-6 py-2.5 hover:bg-foreground hover:text-background transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isSavingProduct && <CoinLoader size={14} label="Working" />}
                  {editingProductId ? "Update product" : "Save product"}
                </button>
              </form>
            )}

            {/* Services List */}
            {activeSubTab === "showcase" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gigs.length === 0 ? (
                  <div className="col-span-full bg-card rounded-2xl border border-border p-8 text-center">
                    <p className="text-sm text-stone-600">You haven’t added any services yet.</p>
                  </div>
                ) : (
                  gigs.map((gig) => {
                    const status = gig.status || (gig.is_active ? "published" : "draft");
                    return (
                      <div key={gig.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex justify-between items-start gap-2">
                            <span className="text-xs text-stone-600 font-semibold">{gig.category}</span>
                            <span className={`text-[11px] font-bold px-2 py-0.5 border ${
                              status === "published"
                                ? "bg-green-500/10 text-green-700 border-green-500/20"
                                : status === "archived"
                                  ? "bg-stone-200 text-stone-600 border-stone-300"
                                  : "bg-amber-500/10 text-amber-700 border-amber-500/20"
                            }`}>
                              {status}
                            </span>
                          </div>
                          <h4 className="font-sans text-sm font-bold text-foreground mt-2">{gig.title}</h4>
                          <p className="text-sm font-bold text-primary mt-1">
                            {gig.pricing_type === "quote"
                              ? "Request quote"
                              : `₦${gig.starting_price.toLocaleString()}`}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                          <div className="flex items-center gap-2">
                            <button type="button" onClick={() => startEditGig(gig)} className="text-stone-700 hover:text-primary font-semibold flex items-center gap-1">
                              <Edit3 className="h-3.5 w-3.5" /> Edit
                            </button>
                            {status === "published" ? (
                              <button type="button" onClick={() => handleGigStatusChange(gig.id, "draft")} className="text-stone-700 hover:text-primary font-semibold flex items-center gap-1">
                                <EyeOff className="h-3.5 w-3.5" /> Unpublish
                              </button>
                            ) : (
                              <button type="button" onClick={() => handleGigStatusChange(gig.id, "published")} className="text-green-700 hover:underline font-semibold flex items-center gap-1">
                                <Eye className="h-3.5 w-3.5" /> Publish
                              </button>
                            )}
                            {status !== "archived" && (
                              <button type="button" onClick={() => handleGigStatusChange(gig.id, "archived")} className="text-stone-500 hover:text-red-600 font-semibold flex items-center gap-1">
                                <Archive className="h-3.5 w-3.5" /> Archive
                              </button>
                            )}
                          </div>
                          <Link href={`/gig/${gig.id}`} className="text-primary underline font-semibold">View</Link>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Products List */}
            {activeSubTab === "products" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products.length === 0 ? (
                  <div className="col-span-full bg-card rounded-2xl border border-border p-8 text-center">
                    <p className="text-sm text-stone-600">You haven’t added any products yet.</p>
                  </div>
                ) : (
                  products.map((prod) => {
                    const status = prod.status || (prod.is_active ? "published" : "draft");
                    return (
                      <div key={prod.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex justify-between items-start gap-2">
                            <span className="text-xs text-stone-600 font-semibold">{prod.category}</span>
                            <span className={`text-[11px] font-bold px-2 py-0.5 border ${
                              status === "published"
                                ? "bg-green-500/10 text-green-700 border-green-500/20"
                                : status === "archived"
                                  ? "bg-stone-200 text-stone-600 border-stone-300"
                                  : "bg-amber-500/10 text-amber-700 border-amber-500/20"
                            }`}>
                              {status}
                            </span>
                          </div>
                          <h4 className="font-sans text-sm font-bold text-foreground mt-2">{prod.title}</h4>
                          <div className="flex items-center justify-between mt-1 text-xs text-stone-600">
                            <span className="text-sm font-bold text-primary">₦{prod.price.toLocaleString()}</span>
                            <span>{prod.in_stock} in stock</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                          <div className="flex items-center gap-2">
                            <button type="button" onClick={() => startEditProduct(prod)} className="text-stone-700 hover:text-primary font-semibold flex items-center gap-1">
                              <Edit3 className="h-3.5 w-3.5" /> Edit
                            </button>
                            {status === "published" ? (
                              <button type="button" onClick={() => handleProductStatusChange(prod.id, "draft")} className="text-stone-700 hover:text-primary font-semibold flex items-center gap-1">
                                <EyeOff className="h-3.5 w-3.5" /> Unpublish
                              </button>
                            ) : (
                              <button type="button" onClick={() => handleProductStatusChange(prod.id, "published")} className="text-green-700 hover:underline font-semibold flex items-center gap-1">
                                <Eye className="h-3.5 w-3.5" /> Publish
                              </button>
                            )}
                            {status !== "archived" && (
                              <button type="button" onClick={() => handleProductStatusChange(prod.id, "archived")} className="text-stone-500 hover:text-red-600 font-semibold flex items-center gap-1">
                                <Archive className="h-3.5 w-3.5" /> Archive
                              </button>
                            )}
                          </div>
                          <Link href={`/product/${prod.id}`} className="text-primary underline font-semibold">View</Link>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Bookings & Appointments */}
            {activeSubTab === "bookings" && userId && (
              <BookingsPanel
                mode="provider"
                bookings={bookings}
                onRefresh={() => fetchBookings(userId)}
                onOpenReceipt={setActiveReceipt}
              />
            )}

            {/* Customer Enquiries */}
            {activeSubTab === "enquiries" && (
              <div className="space-y-4">
                {enquiries.length === 0 ? (
                  <div className="bg-card rounded-2xl border border-border p-8 text-center">
                    <MessageSquare className="h-7 w-7 text-stone-400 mx-auto mb-2" />
                    <p className="text-sm text-stone-600">No direct enquiries yet. Share your storefront link to start receiving customer requests.</p>
                  </div>
                ) : (
                  enquiries.map((enq) => (
                    <div key={enq.id} className="bg-card rounded-2xl border border-border p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold">{enq.sender_name}</h4>
                          <p className="text-xs text-stone-600">
                            {[enq.sender_email, enq.sender_phone].filter(Boolean).join(" · ")}
                            {enq.listing_title ? ` · Re: ${enq.listing_title}` : ""}
                          </p>
                        </div>
                        <span className={`text-xs font-bold px-2 py-0.5 border ${
                          enq.status === "new"
                            ? "bg-primary/15 text-primary border-primary/30"
                            : "bg-stone-100 text-stone-600 border-border"
                        }`}>
                          {enq.status}
                        </span>
                      </div>
                      <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">{enq.message}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-stone-500">
                        <span>{new Date(enq.created_at).toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric" })}</span>
                        <div className="flex gap-3">
                          {enq.status !== "replied" && (
                            <button type="button" onClick={() => handleEnquiryStatus(enq.id, "replied")} className="text-primary font-bold hover:underline">
                              Mark Replied
                            </button>
                          )}
                          {enq.status !== "closed" && (
                            <button type="button" onClick={() => handleEnquiryStatus(enq.id, "closed")} className="text-stone-600 font-semibold hover:underline">
                              Close
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Job Offers */}
            {activeSubTab === "pitches" && (
              <div className="space-y-4">
                {pitches.length === 0 ? (
                  <div className="bg-card rounded-2xl border border-border p-8 text-center">
                    <p className="text-sm text-stone-600">You haven’t sent any offers yet. Find a job and tell the client how you can help.</p>
                  </div>
                ) : (
                  pitches.map((pitch) => (
                    <div key={pitch.id} className="bg-card rounded-2xl border border-border p-5 flex justify-between items-center">
                      <div>
                        <h4 className="font-sans text-sm font-semibold text-foreground">{pitch.project?.title || "Untitled Project"}</h4>
                        <p className="text-sm text-stone-600 mt-1 font-sans">
                          Client: {pitch.project?.client?.full_name || "—"} • Your price: ₦{pitch.bid_price.toLocaleString()}
                        </p>
                      </div>
                      <span className="text-xs font-bold px-2 py-0.5 border bg-primary/10 text-primary border-primary/20">
                        {pitch.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Received Reviews */}
            {activeSubTab === "reviews" && (
              <ReviewsSection
                title="Reviews About You"
                reviews={receivedReviews}
                emptyText="No customer reviews yet. Completed orders let customers rate your work."
              />
            )}
          </div>
        </div>
      </main>
      {isBusiness && <nav className={businessStyles.mobileNav} aria-label="Business dashboard navigation">
        <Link href="/dashboard/artisan" aria-current="page"><Home size={20}/><span>Home</span></Link>
        <a href="#business-insights"><BarChart3 size={20}/><span>Insights</span></a>
        <button type="button" className={businessStyles.mobileNavAdd} aria-label="Add product" onClick={() => { setActiveSubTab("products"); setIsAddingProduct(true); document.getElementById("business-catalogue")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}><CirclePlus size={30}/></button>
        <a href="#business-catalogue" onClick={() => setActiveSubTab("products")}><Package size={20}/><span>Content</span></a>
        <Link href="/dashboard/inbox"><MessageSquare size={20}/><span>Messages</span></Link>
      </nav>}
      <ReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
}
