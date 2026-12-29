"use client";

import CoinLoader from "@/components/coin-loader";
import React, { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase, syncAuthCookie } from "@/components/supabase-client";
import Navbar from "@/components/navbar";
import ResponsiveImage from "@/components/responsive-image";
import { preparePhotoForUpload } from "@/lib/image-optimization";
import AiBusinessDescription from "@/components/ai-business-description";
import brandStyles from "@/components/brand.module.css";
import setupStyles from "./profile-edit.module.css";
import {
  ensureUserProfile,
  getDashboardPath,
  getStorefrontPath,
  isProviderRole,
  slugifyHandle,
} from "@/lib/auth-helpers";
import {
  BUSINESS_CATEGORIES,
  DELIVERY_MODE_LABELS,
  NIGERIAN_UNIVERSITIES,
  SKILL_CATEGORIES,
} from "@/lib/types";
import type { DeliveryMode, Profile, UserRole, VerificationRequest } from "@/lib/types";
import { isStorefrontHandleAvailableFormat, storefrontSuggestions, storefrontUrl } from "@/lib/storefront-domain";
import {
  Camera,
  X,
  Save,
  CheckCircle2,
  AlertCircle,
  User,
  MapPin,
  GraduationCap,
  Phone,
  Link as LinkIcon,
  FileText,
  Sparkles,

  Building2,
  Briefcase,
  ExternalLink,
  ArrowRight,
  Clock,
  ShieldCheck,
  Share2,
  Check,
  ImagePlus,
  Trash2,
  Wrench,
  Truck,
} from "lucide-react";

const BIO_MAX = 500;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];

function computeCompletion(p: Partial<Profile> & { role?: UserRole }): number {
  if (p.role === "customer" || p.role === "client") {
    const customerFields: { key: keyof Profile; weight: number }[] = [
      { key: "full_name", weight: 40 },
      { key: "avatar_url", weight: 20 },
      { key: "location", weight: 20 },
      { key: "phone", weight: 20 },
    ];
    return customerFields.reduce((acc, f) => {
      const val = p[f.key];
      return acc + (typeof val === "string" && val.trim().length > 0 ? f.weight : 0);
    }, 0);
  }

  const isBusiness = p.role === "business";
  const fields: { key: keyof Profile; weight: number }[] = isBusiness
    ? [
        { key: "company_name", weight: 15 },
        { key: "full_name", weight: 10 },
        { key: "slug", weight: 10 },
        { key: "avatar_url", weight: 15 },
        { key: "bio", weight: 15 },
        { key: "skill_category", weight: 10 },
        { key: "location", weight: 10 },
        { key: "operating_hours", weight: 5 },
        { key: "phone", weight: 5 },
        { key: "skills", weight: 5 },
      ]
    : [
        { key: "full_name", weight: 15 },
        { key: "slug", weight: 10 },
        { key: "avatar_url", weight: 15 },
        { key: "bio", weight: 15 },
        { key: "skill_category", weight: 15 },
        { key: "skills", weight: 10 },
        { key: "location", weight: 10 },
        { key: "phone", weight: 5 },
        { key: "portfolio_url", weight: 5 },
      ];

  let score = 0;
  for (const f of fields) {
    const val = p[f.key];
    if (val && (typeof val === "string" ? val.trim().length > 0 : Array.isArray(val) && val.length > 0)) {
      score += f.weight;
    }
  }
  return Math.min(score, 100);
}

function ProfileEditContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isOnboarding = searchParams.get("onboarding") === "1";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const verifyDocInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole>("business");
  const [slug, setSlug] = useState("");
  const [savedSlug, setSavedSlug] = useState("");
  const [slugStatus, setSlugStatus] = useState("");
  const [storefrontTheme, setStorefrontTheme] = useState<"clay" | "indigo" | "forest">("clay");
  const [storefrontPublished, setStorefrontPublished] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!userId || !slug || !isStorefrontHandleAvailableFormat(slug)) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setSlugStatus("Checking address…");
      const { data, error } = await supabase.rpc("storefront_handle_available", { candidate: slug });
      if (active) setSlugStatus(error ? "Availability check unavailable" : data ? "Address available" : "Address taken");
    }, 350);
    return () => { active = false; window.clearTimeout(timer); };
  }, [slug, userId]);
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [location, setLocation] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [operatingHours, setOperatingHours] = useState("");
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>("both");
  const [school, setSchool] = useState("");
  const [skillCategory, setSkillCategory] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [discoveryImageUrl, setDiscoveryImageUrl] = useState<string | null>(null);

  // Verification request
  const [verificationType, setVerificationType] = useState<"identity" | "business">("identity");
  const [verificationDocUrl, setVerificationDocUrl] = useState("");
  const [verificationNotes, setVerificationNotes] = useState("");
  const [latestVerification, setLatestVerification] = useState<VerificationRequest | null>(null);
  const [submittingVerification, setSubmittingVerification] = useState(false);

  // Account deletion
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        syncAuthCookie(false);
        router.replace("/auth/login?redirect=/profile/edit");
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email ?? null);

      const profile = await ensureUserProfile(user);
      const meta = user.user_metadata || {};

      if (profile) {
        const normalized =
          profile.role === "student"
            ? "talent"
            : profile.role === "client"
              ? "customer"
              : profile.role;
        setRole(normalized);
        setSlug(profile.slug || "");
        setSavedSlug(profile.slug || "");
        setStorefrontTheme(profile.storefront_theme || "clay");
        setStorefrontPublished(Boolean(profile.storefront_published));
        setFullName(profile.full_name || meta.full_name || "");
        setCompanyName(profile.company_name || meta.company_name || "");
        setBio(profile.bio || "");
        setSkills(profile.skills || []);
        setPortfolioUrl(profile.portfolio_url || "");
        setPhone(profile.phone || "");
        setWhatsappNumber(profile.whatsapp_number || profile.phone || "");
        setWhatsappEnabled(Boolean(profile.whatsapp_enabled));
        setLocation(profile.location || "");
        setServiceArea(profile.service_area || "");
        setOperatingHours(profile.operating_hours || "");
        setDeliveryMode((profile.delivery_mode as DeliveryMode) || "both");
        setSchool(profile.school || meta.school || "");
        setSkillCategory(profile.skill_category || meta.skill || "");
        setAvatarUrl(profile.avatar_url || null);
        setGalleryUrls(profile.gallery_urls || []);
        setDiscoveryImageUrl(profile.discovery_image_url || null);
        setVerificationType(normalized === "business" ? "business" : "identity");
      }

      const { data: vReq } = await supabase
        .from("verification_requests")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (vReq) setLatestVerification(vReq as VerificationRequest);

      setLoading(false);
    };

    void load();
  }, [router]);

  const validateImageFile = (file: File): string | null => {
    if (!ALLOWED_MIME.includes(file.type)) {
      return "Please upload a JPG, PNG, or WebP image.";
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return "Image must be smaller than 15 MB.";
    }
    return null;
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      setFeedback({ type: "error", message: validationErr });
      return;
    }

    setUploading(true);
    setFeedback(null);

    try {
      const optimizedFile = await preparePhotoForUpload(file, { maxDimension: 640 });
      const filePath = `${userId}/avatar-${Date.now()}.webp`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, optimizedFile, { contentType: optimizedFile.type, upsert: true });

      if (uploadError) {
        setFeedback({ type: "error", message: `Failed to upload image: ${uploadError.message}` });
        setUploading(false);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(filePath);

      setAvatarUrl(publicUrl);

      await supabase
        .from("profiles")
        .upsert(
          {
            id: userId,
            email: userEmail,
            role,
            full_name: fullName.trim(),
            avatar_url: publicUrl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

      setFeedback({ type: "success", message: role === "business" ? "Business logo updated." : "Photo updated." });
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : "Failed to upload image." });
    } finally {
      setUploading(false);
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    if (galleryUrls.length >= 6) {
      setFeedback({ type: "error", message: "You can upload up to 6 work sample photos." });
      return;
    }
    const validationErr = validateImageFile(file);
    if (validationErr) {
      setFeedback({ type: "error", message: validationErr });
      return;
    }

    setUploadingGallery(true);
    setFeedback(null);

    try {
      const optimizedFile = await preparePhotoForUpload(file);
      const filePath = `${userId}/gallery-${Date.now()}.webp`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, optimizedFile, { contentType: optimizedFile.type, upsert: true });

      if (uploadError) {
        setFeedback({ type: "error", message: `Upload failed: ${uploadError.message}` });
        setUploadingGallery(false);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(filePath);

      const nextGallery = [...galleryUrls, publicUrl];
      setGalleryUrls(nextGallery);
      await supabase
        .from("profiles")
        .update({ gallery_urls: nextGallery, updated_at: new Date().toISOString() })
        .eq("id", userId);
      setFeedback({ type: "success", message: "Work sample photo added." });
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : "Could not upload gallery photo." });
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleRemoveGalleryPhoto = async (index: number) => {
    const next = galleryUrls.filter((_, i) => i !== index);
    setGalleryUrls(next);
    if (userId) {
      await supabase.from("profiles").update({ gallery_urls: next }).eq("id", userId);
    }
  };

  const handleVerifyDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: "error", message: "Verification document must be 5MB or smaller." });
      return;
    }
    const ext = file.name.split(".").pop() || "pdf";
    const filePath = `${userId}/verify-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(filePath, file, { upsert: true });
    if (error) {
      setFeedback({ type: "error", message: `Document upload failed: ${error.message}` });
      return;
    }
    const {
      data: { publicUrl },
    } = supabase.storage.from("avatars").getPublicUrl(filePath);
    setVerificationDocUrl(publicUrl);
  };

  const handleSubmitVerification = async () => {
    if (!userId || !verificationDocUrl.trim()) {
      setFeedback({ type: "error", message: "Upload or paste a verification document link first." });
      return;
    }
    setSubmittingVerification(true);
    const { data, error } = await supabase
      .from("verification_requests")
      .insert({
        user_id: userId,
        verification_type: verificationType,
        document_url: verificationDocUrl.trim(),
        notes: verificationNotes.trim() || null,
      })
      .select("*")
      .single();

    if (error) {
      setFeedback({ type: "error", message: `Could not submit verification: ${error.message}` });
    } else {
      setLatestVerification(data as VerificationRequest);
      setVerificationDocUrl("");
      setVerificationNotes("");
      setFeedback({ type: "success", message: "Verification request submitted for review." });
    }
    setSubmittingVerification(false);
  };

  const handleAddSkill = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const trimmed = skillInput.trim();
      if (trimmed && !skills.includes(trimmed)) {
        setSkills((prev) => [...prev, trimmed]);
      }
      setSkillInput("");
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setSkills((prev) => prev.filter((s) => s !== skill));
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!userId) return;

    if (role === "business" && !companyName.trim()) {
      setFeedback({ type: "error", message: "Please enter your business or brand name." });
      return;
    }

    if (!fullName.trim()) {
      setFeedback({ type: "error", message: "Please enter your full name." });
      return;
    }

    if (isProviderRole(role) && storefrontPublished && (!bio.trim() || !location.trim())) {
      setFeedback({ type: "error", message: "Add an introduction and your town or area before publishing." });
      return;
    }

    setSaving(true);
    setFeedback(null);

    const cleanCompany = role === "business" ? companyName.trim() : null;
    const cleanSchool = role === "talent" || role === "student" ? school || null : null;
    const cleanSlug = slugifyHandle(slug || (cleanCompany || fullName));
    if (isProviderRole(role) && !isStorefrontHandleAvailableFormat(cleanSlug)) {
      setFeedback({ type: "error", message: "Choose a different storefront name. Use letters, numbers, or hyphens." });
      setSaving(false);
      return;
    }
    if (cleanSlug) {
      const { data: available, error: slugError } = await supabase.rpc("storefront_handle_available", { candidate: cleanSlug });
      if (slugError || !available) {
        setFeedback({ type: "error", message: slugError ? "Could not check your custom link. Please try again." : "That custom link is taken. Try another name." });
        setSaving(false);
        return;
      }
    }

    const profilePayload = {
      id: userId,
      email: userEmail,
      role,
      slug: cleanSlug || null,
      storefront_theme: storefrontTheme,
      storefront_published: isProviderRole(role) && storefrontPublished,
      full_name: fullName.trim(),
      company_name: cleanCompany,
      bio: bio.trim() || null,
      skills,
      portfolio_url: portfolioUrl.trim() || null,
      phone: phone.trim() || null,
      whatsapp_number: whatsappNumber.trim() || null,
      whatsapp_enabled: whatsappEnabled,
      location: location.trim() || null,
      service_area: serviceArea.trim() || null,
      operating_hours: operatingHours.trim() || null,
      delivery_mode: deliveryMode,
      school: cleanSchool,
      skill_category: skillCategory || null,
      avatar_url: avatarUrl,
      gallery_urls: galleryUrls,
      updated_at: new Date().toISOString(),
    };
    const { error: firstSaveError } = await supabase
      .from("profiles")
      .upsert({ ...profilePayload, discovery_image_url: discoveryImageUrl }, { onConflict: "id" });

    // Keep the rest of the profile save working when a deployment is missing
    // the migration that adds discovery_image_url. The migration below remains
    // the durable fix, but a stale PostgREST schema cache should not block a save.
    let error = firstSaveError;
    let discoveryCoverSkipped = false;
    const missingDiscoveryCoverColumn = Boolean(
      firstSaveError &&
      firstSaveError.message.includes("discovery_image_url") &&
      /schema cache|column/i.test(firstSaveError.message)
    );
    if (missingDiscoveryCoverColumn) {
      const retry = await supabase.from("profiles").upsert(profilePayload, { onConflict: "id" });
      error = retry.error;
      discoveryCoverSkipped = !retry.error;
    }

    if (error) {
      setFeedback({ type: "error", message: error.code === "23505" ? "That storefront address was just taken. Choose another name." : `Failed to save profile: ${error.message}` });
      setSaving(false);
      return;
    }

    setSlug(cleanSlug);
    setSavedSlug(cleanSlug);

    await supabase.auth.updateUser({
      data: {
        role,
        full_name: fullName.trim(),
        company_name: cleanCompany,
        school: cleanSchool,
        skill: skillCategory || null,
        avatar_url: avatarUrl,
      },
    });

    setFeedback({
      type: discoveryCoverSkipped ? "error" : "success",
      message: discoveryCoverSkipped
        ? "Your profile was saved, but its Discover cover image could not be saved yet. The database update is still needed."
        : role === "business" ? "Business storefront saved successfully." : "Profile saved successfully.",
    });
    setSaving(false);
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setFeedback({ type: "error", message: "Location is unavailable on this device. Enter your town and country instead." });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}&zoom=10&addressdetails=1`);
        const result = await response.json();
        const area = result.address?.city || result.address?.town || result.address?.village || result.address?.county;
        const country = result.address?.country;
        if (!area || !country) throw new Error("No area found");
        setLocation(`${area}, ${country}`);
      } catch {
        setFeedback({ type: "error", message: "Could not find your area. Enter your town and country instead." });
      } finally { setLocating(false); }
    }, () => { setLocating(false); setFeedback({ type: "error", message: "Location permission was unavailable. Enter your town and country instead." }); }, { timeout: 10000 });
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== "DELETE") return;
    setDeletingAccount(true);
    const { error } = await supabase.rpc("delete_own_account");
    if (error) {
      setFeedback({ type: "error", message: `Could not delete account: ${error.message}` });
      setDeletingAccount(false);
      return;
    }
    await supabase.auth.signOut();
    syncAuthCookie(false);
    router.replace("/");
    router.refresh();
  };

  const isBusiness = role === "business";
  const isTalent = role === "talent" || role === "student";
  const isProvider = isProviderRole(role);
  const currentSlugStatus = !userId || !slug ? "" : !isStorefrontHandleAvailableFormat(slug) ? "Choose a different name" : slugStatus;
  const publicPath = getStorefrontPath({ id: userId || "", slug: slug || null });
  const shareableStorefront = isProvider && savedSlug && storefrontPublished ? storefrontUrl(savedSlug) : null;

  const handleCopyLink = async () => {
    const fullUrl =
      shareableStorefront || (typeof window !== "undefined" ? `${window.location.origin}${publicPath}` : `https://kowon.ng${publicPath}`);
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const completion = computeCompletion({
    role,
    slug,
    full_name: fullName,
    company_name: companyName,
    avatar_url: avatarUrl,
    bio,
    school,
    skill_category: skillCategory,
    skills,
    phone,
    location,
    operating_hours: operatingHours,
    portfolio_url: portfolioUrl,
  });

  if (loading) {
    return (
      <div className={`${brandStyles.market} ${brandStyles.workspace} ${setupStyles.setupPage} min-h-screen bg-background text-foreground`}>
        <Navbar />
        <div className="flex items-center justify-center h-[60vh]">
          <CoinLoader />
        </div>
      </div>
    );
  }

  return (
    <div className={`${brandStyles.market} ${brandStyles.workspace} ${setupStyles.setupPage} min-h-screen bg-background text-foreground`}>
      <Navbar />

      <main className={`app-container w-full px-4 sm:px-6 lg:px-8 py-12 ${setupStyles.setupMain}`}>
        <form onSubmit={handleSave} className={`max-w-2xl mx-auto space-y-8 ${setupStyles.setupForm}`}>
          {/* Header */}
          <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${setupStyles.setupHeading}`}>
            <div>
              <h1 className="font-sans text-2xl font-bold">
                {isBusiness
                  ? isOnboarding
                    ? "Create Your Business Storefront"
                    : "Business Storefront"
                  : isTalent
                    ? "Talent Profile & Storefront"
                    : "Your Profile"}
              </h1>
              <p className="text-sm text-stone-600 mt-1">
                {isProvider
                  ? "Add your contact details, availability, delivery mode, and work samples."
                  : "Keep your contact info up to date when booking or posting jobs."}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {userId && (
                <Link
                  href={publicPath}
                  className="border border-border text-sm font-semibold px-3.5 py-2 hover:border-primary transition-colors flex items-center gap-1.5"
                >
                  Preview Storefront
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
              <Link
                href={getDashboardPath(role)}
                className="text-sm font-semibold text-primary hover:underline flex items-center gap-1"
              >
                Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {isBusiness && <ol className={setupStyles.setupSteps} aria-label="Storefront setup steps">
            <li><span>1</span><div><strong>Your business</strong><small>Name, category and area</small></div></li>
            <li><span>2</span><div><strong>Photos & products</strong><small>Add products from your business home</small></div></li>
            <li><span>3</span><div><strong>Publish & share</strong><small>Choose when your page goes live</small></div></li>
          </ol>}

          {/* Account Type Switcher */}
          {role !== "admin" && (
            <div className="bg-card rounded-2xl border border-border p-6 space-y-3">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                Account Role
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  aria-pressed={role === "business"}
                  onClick={() => setRole("business")}
                  className={`p-3.5 border text-left transition-colors flex items-start gap-2.5 cursor-pointer ${
                    role === "business" ? "border-primary bg-primary/5" : "border-border hover:border-stone-400"
                  }`}
                >
                  <Building2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <span className="text-sm font-bold block">Business</span>
                    <span className="text-xs text-stone-600">Storefront & catalogue</span>
                  </div>
                </button>
                <button
                  type="button"
                  aria-pressed={isTalent}
                  onClick={() => setRole("talent")}
                  className={`p-3.5 border text-left transition-colors flex items-start gap-2.5 cursor-pointer ${
                    isTalent ? "border-primary bg-primary/5" : "border-border hover:border-stone-400"
                  }`}
                >
                  <Wrench className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <span className="text-sm font-bold block">Talent</span>
                    <span className="text-xs text-stone-600">Skills & services</span>
                  </div>
                </button>
                <button
                  type="button"
                  aria-pressed={role === "customer" || role === "client"}
                  onClick={() => setRole("customer")}
                  className={`p-3.5 border text-left transition-colors flex items-start gap-2.5 cursor-pointer ${
                    role === "customer" || role === "client" ? "border-primary bg-primary/5" : "border-border hover:border-stone-400"
                  }`}
                >
                  <User className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <span className="text-sm font-bold block">Customer</span>
                    <span className="text-xs text-stone-600">Hire & buy</span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Profile Completion */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold">
                {isBusiness ? "Storefront Completion" : "Profile Completion"}
              </span>
              <span className="text-sm font-bold text-primary">{completion}%</span>
            </div>
            <div className="w-full h-1.5 bg-stone-100 overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-500 ease-out"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>

          {/* Feedback Banner */}
          {feedback && (
            <div
              role="status"
              className={`p-4 flex items-center justify-between gap-3 text-sm ${
                feedback.type === "success"
                  ? "bg-green-500/10 text-green-700 border border-green-500/20"
                  : "bg-red-500/10 text-red-600 border border-red-500/20"
              }`}
            >
              <div className="flex items-center gap-3">
                {feedback.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                {feedback.message}
              </div>
              {feedback.type === "success" && userId && (
                <Link href={publicPath} className="font-bold underline shrink-0">
                  View storefront
                </Link>
              )}
            </div>
          )}

          {/* Shareable Link */}
          {isProvider && (
            <div className="bg-card rounded-2xl border border-border p-6 space-y-3">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                Shareable Storefront Link
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex items-center flex-1 bg-background border border-border px-3">
                  <span className="text-xs text-stone-500 shrink-0">https://</span>
                  <input
                    aria-label="Storefront URL handle"
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(slugifyHandle(e.target.value))}
                    placeholder="your-business-name"
                    className="w-full bg-transparent border-none outline-none text-sm py-2.5 pl-1"
                  />
                  <span className="text-xs text-stone-500 shrink-0">.kowon.ng</span>
                </div>
                {currentSlugStatus && <p className="text-sm text-stone-600 mt-1" role="status">{currentSlugStatus}</p>}
                {currentSlugStatus === "Address taken" && <p className="text-sm text-stone-600">Try: {storefrontSuggestions(slug).map((idea) => <button type="button" key={idea} onClick={() => { setSlug(idea); setSlugStatus(""); }} className="underline text-primary mr-2">{idea}</button>)}</p>}
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="border border-border px-4 py-2 text-sm font-semibold hover:border-primary transition-colors flex items-center justify-center gap-1.5"
                >
                  {copiedLink ? <Check className="h-4 w-4 text-green-600" /> : <Share2 className="h-4 w-4" />}
                  {copiedLink ? "Copied" : "Copy link"}
                </button>
              </div>
              {savedSlug && slug !== savedSlug && <p className="text-sm text-amber-800">Your new address takes effect when you save. Existing links to {storefrontUrl(savedSlug)} may stop working, so share the new link afterwards.</p>}
              <div className="border-t border-border pt-4 space-y-3">
                <p className="text-sm font-bold">Choose your storefront colours</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Storefront colours">
                  {([['clay', 'Warm clay', '#a63e26'], ['indigo', 'Indigo', '#454d89'], ['forest', 'Forest', '#44765c']] as const).map(([value, label, colour]) => <button type="button" key={value} aria-pressed={storefrontTheme === value} onClick={() => setStorefrontTheme(value)} className={`px-4 py-2 border text-sm inline-flex items-center gap-2 ${storefrontTheme === value ? 'border-primary bg-primary/10 font-bold' : 'border-border'}`}><span className="w-5 h-5 rounded-full border border-black/10" style={{ background: colour }} />{label}</button>)}
                </div>
                <div className="space-y-3 border-t border-border pt-4">
                  <p className="text-sm font-bold">How you appear in Discover</p>
                  <p className="text-xs text-stone-600">Choose a work photo for your card. Your logo or profile photo appears over it.</p>
                  <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Discover cover photo">
                    <button type="button" role="radio" aria-checked={!discoveryImageUrl} onClick={() => setDiscoveryImageUrl(null)} className="border border-border rounded-lg p-2 text-xs min-w-24">Automatic</button>
                    {galleryUrls.map((url, index) => <button type="button" role="radio" aria-checked={discoveryImageUrl === url} onClick={() => setDiscoveryImageUrl(url)} key={url} className="border border-border rounded-lg p-1"><ResponsiveImage src={url} alt={`Work photo ${index + 1}`} width={160} height={160} sizes="80px" className="h-20 w-20 object-cover rounded" /></button>)}
                  </div>
                  <div className="relative max-w-64 overflow-hidden rounded-xl border border-border bg-stone-100">
                    {(discoveryImageUrl || galleryUrls[0] || avatarUrl) ? <ResponsiveImage src={discoveryImageUrl || galleryUrls[0] || avatarUrl || ""} alt="Discover card preview" width={512} height={320} sizes="256px" className="h-40 w-full object-cover" /> : <div className="h-40 flex items-center justify-center text-sm">Your work photo</div>}
                    {avatarUrl && <ResponsiveImage src={avatarUrl} alt="" width={88} height={88} sizes="44px" className="absolute bottom-3 left-3 h-11 w-11 rounded-full border-2 border-white object-cover" />}
                  </div>
                  <p className="text-sm font-semibold">{companyName || fullName || "Your name"}</p>
                </div>
                <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={storefrontPublished} onChange={(event) => setStorefrontPublished(event.target.checked)} /> Publish my storefront for everyone to see</label>
                <p className="text-sm text-stone-600">Save your changes to update your public page. Your products and photos appear there automatically.</p>
              </div>
            </div>
          )}

          {/* Avatar / Logo Section */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block mb-4">
              {isBusiness ? "Business Logo or Storefront Photo" : "Profile Photo"}
            </span>
            <div className="flex items-center gap-6">
              <button
                type="button"
                aria-label="Change photo"
                onClick={() => fileInputRef.current?.click()}
                className="relative h-24 w-24 rounded-full bg-stone-100 border-2 border-dashed border-border hover:border-primary flex items-center justify-center overflow-hidden group cursor-pointer transition-colors"
              >
                {avatarUrl ? (
                  <ResponsiveImage src={avatarUrl} alt="Profile" width={192} height={192} sizes="96px" className="h-full w-full object-cover" />
                ) : isBusiness ? (
                  <Building2 className="h-8 w-8 text-stone-600" />
                ) : (
                  <User className="h-8 w-8 text-stone-600" />
                )}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  {uploading ? <CoinLoader size={20} label="Working" /> : <Camera className="h-5 w-5 text-white" />}
                </div>
              </button>
              <input
                aria-label="Upload a photo"
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleAvatarUpload}
              />
              <div>
                <p className="text-sm font-semibold">Click to upload</p>
                <p className="text-sm text-stone-600 mt-0.5">JPG, PNG or WebP. Max 2MB.</p>
              </div>
            </div>
          </div>

          {/* Basic / Business Information */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-5">
            <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
              {isBusiness ? "Business Details" : "Basic Information"}
            </span>

            {isBusiness && (
              <div>
                <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                  <Building2 className="h-3 w-3" />
                  Business / Brand Name *
                </label>
                <input
                  aria-label="Business or Brand Name"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                  placeholder="e.g. Ada Stitches & Tailoring"
                />
              </div>
            )}

            <div>
              <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                <User className="h-3 w-3" />
                {isBusiness ? "Owner / Contact Person Name *" : "Full Name *"}
              </label>
              <input
                aria-label="Full Name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                placeholder="Your full name"
              />
            </div>

            {isProvider && (
              <div>
                <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                  <FileText className="h-3 w-3" />
                  {isBusiness ? "About Your Business" : "About & Experience"}
                </label>
                <textarea
                  aria-label="Bio"
                  value={bio}
                  onChange={(e) => {
                    if (e.target.value.length <= BIO_MAX) setBio(e.target.value);
                  }}
                  rows={4}
                  className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary resize-none"
                  placeholder="Describe what you do, who you serve, and what customers can expect."
                />
                {isBusiness && <AiBusinessDescription name={companyName} category={skillCategory} location={location} description={bio} onApply={setBio} />}
                <div className="flex justify-end mt-1">
                  <span className={`text-xs ${bio.length >= BIO_MAX ? "text-red-500" : "text-stone-600"}`}>
                    {bio.length}/{BIO_MAX}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                  <Phone className="h-3 w-3" />
                  Phone
                </label>
                <input
                  aria-label="Phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                  placeholder="+234 800 000 0000"
                />
              </div>

              <div>
                <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                  <MapPin className="h-3 w-3" />
                  City / Neighbourhood
                </label>
                <input
                  aria-label="Location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                  placeholder="e.g. Yaba, Lagos"
                />
                <p className="text-sm text-stone-600 mt-1">Add your town and country so people can find you. Avoid your exact home address.</p>
                <button type="button" onClick={useCurrentLocation} disabled={locating} className="text-sm font-semibold text-primary mt-2 underline disabled:opacity-50">{locating ? "Finding your area…" : "Use my current area"}</button>
              </div>
            </div>

            {isProvider && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                      <MapPin className="h-3 w-3" />
                      Service Area
                    </label>
                    <input
                      aria-label="Service Area"
                      type="text"
                      value={serviceArea}
                      onChange={(e) => setServiceArea(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                      placeholder="e.g. Lagos Mainland & Island"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                      <Clock className="h-3 w-3" />
                      Operating Hours
                    </label>
                    <input
                      aria-label="Operating Hours"
                      type="text"
                      value={operatingHours}
                      onChange={(e) => setOperatingHours(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                      placeholder="e.g. Mon–Sat, 9am–6pm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                      <Truck className="h-3 w-3" />
                      Delivery / Service Mode
                    </label>
                    <select
                      aria-label="Delivery Mode"
                      value={deliveryMode}
                      onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)}
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                    >
                      {(Object.keys(DELIVERY_MODE_LABELS) as DeliveryMode[]).map((mode) => (
                        <option key={mode} value={mode}>
                          {DELIVERY_MODE_LABELS[mode]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                      <LinkIcon className="h-3 w-3" />
                      Website / Portfolio URL
                    </label>
                    <input
                      aria-label="Website or Portfolio URL"
                      type="url"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                      placeholder="https://yourwebsite.com"
                    />
                  </div>
                </div>

                {/* WhatsApp Handoff with Consent */}
                <div className="border border-border bg-background/60 p-4 rounded-xl space-y-3">
                  <div>
                    <label className="text-sm text-stone-600 font-bold block mb-1">
                      WhatsApp Contact Number
                    </label>
                    <input
                      aria-label="WhatsApp Number"
                      type="tel"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                      placeholder="+234 800 000 0000"
                    />
                  </div>
                  <label className="flex items-start gap-2.5 text-sm text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={whatsappEnabled}
                      onChange={(e) => setWhatsappEnabled(e.target.checked)}
                      className="mt-1"
                    />
                    <span>
                      Show a <strong>Contact on WhatsApp</strong> button on my storefront and listings.
                    </span>
                  </label>
                </div>
              </>
            )}
          </div>

          {/* Category / Optional School */}
          {isProvider && (
            <div className="bg-card rounded-2xl border border-border p-6 space-y-5">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                {isBusiness ? "Industry & Category" : "Category & Optional Education"}
              </span>

              <div>
                <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                  {isBusiness ? <Briefcase className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                  {isBusiness ? "Business Industry" : "Primary Skill Category"}
                </label>
                <select
                  aria-label="Category"
                  value={skillCategory}
                  onChange={(e) => setSkillCategory(e.target.value)}
                  className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                >
                  <option value="">Select a category</option>
                  {(isBusiness ? BUSINESS_CATEGORIES : SKILL_CATEGORIES).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {isTalent && (
                <div>
                  <label className="text-sm text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                    <GraduationCap className="h-3 w-3" />
                    School / University <span className="font-normal text-stone-500">(optional — no degree required)</span>
                  </label>
                  <select
                    aria-label="School"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                  >
                    <option value="">Not affiliated / Skip</option>
                    {NIGERIAN_UNIVERSITIES.map((uni) => (
                      <option key={uni} value={uni}>
                        {uni}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Skills / Specialties */}
          {isProvider && (
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                {isBusiness ? "Specialties & Services Offered" : "Skills"}
              </span>

              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="bg-primary/20 text-primary border border-primary/30 text-sm normal-case font-bold px-2.5 py-0.5 flex items-center gap-1.5"
                  >
                    {skill}
                    <button
                      type="button"
                      aria-label={`Remove ${skill}`}
                      onClick={() => handleRemoveSkill(skill)}
                      className="hover:text-red-500 transition-colors cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="relative">
                <input
                  aria-label="Add a skill or specialty"
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleAddSkill}
                  className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary pr-20"
                  placeholder="e.g. bridal tailoring, small chops, AC repair"
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-sm font-semibold text-primary px-2 min-h-11"
                  onClick={() => {
                    const value = skillInput.trim();
                    if (value && !skills.includes(value)) setSkills([...skills, value]);
                    setSkillInput("");
                  }}
                >
                  Add
                </button>
              </div>
            </div>
          )}

          {/* Work Samples Gallery */}
          {isProvider && (
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                    Work Samples & Storefront Photos
                  </span>
                  <p className="text-xs text-stone-500 mt-0.5">Show up to 6 photos of your work or shop. Photos are resized for quicker loading.</p>
                </div>
                <button
                  type="button"
                  disabled={uploadingGallery || galleryUrls.length >= 6}
                  onClick={() => galleryInputRef.current?.click()}
                  className="border border-border text-xs font-bold px-3 py-2 hover:border-primary transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {uploadingGallery ? <CoinLoader size={14} label="Working" /> : <ImagePlus className="h-3.5 w-3.5" />}
                  Add Photo
                </button>
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleGalleryUpload}
                />
              </div>

              {galleryUrls.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {galleryUrls.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative aspect-square border border-border rounded-xl overflow-hidden group">
                      <ResponsiveImage src={url} alt={`Sample ${idx + 1}`} width={640} height={640} sizes="(max-width: 640px) 50vw, 33vw" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        aria-label="Remove sample photo"
                        onClick={() => handleRemoveGalleryPhoto(idx)}
                        className="absolute top-2 right-2 bg-black/70 text-white p-1.5 rounded-full opacity-90 hover:bg-red-600 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Save Button */}
          <div className={`flex items-center justify-between pt-2 ${setupStyles.setupSave}`}>
            <button
              type="button"
              onClick={() => router.push(getDashboardPath(role))}
              className="text-sm text-stone-600 hover:text-foreground transition-colors cursor-pointer"
            >
              Back to Dashboard
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-6 py-2.5 hover:bg-foreground hover:text-background transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-2"
            >
              {saving ? <CoinLoader size={14} label="Working" /> : <Save className="h-3.5 w-3.5" />}
              {saving ? "Saving..." : isProvider && storefrontPublished ? "Save & publish storefront" : "Save changes"}
            </button>
          </div>

          {/* Optional Trust & Verification */}
          {isProvider && (
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-sm font-bold block">Optional Identity & Business Verification</span>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Build extra trust with customers. CAC registration is <strong>not compulsory</strong> for independent artisans or informal businesses.
                  </p>
                </div>
              </div>

              {latestVerification && (
                <div className="border border-border bg-background/60 p-3 text-xs flex items-center justify-between">
                  <span>
                    Latest request ({latestVerification.verification_type}): <strong>{latestVerification.status}</strong>
                  </span>
                  <span className="text-stone-500">
                    {new Date(latestVerification.created_at).toLocaleDateString()}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  aria-label="Verification type"
                  value={verificationType}
                  onChange={(e) => setVerificationType(e.target.value as "identity" | "business")}
                  className="bg-background border border-border text-sm p-2.5"
                >
                  <option value="identity">Identity Verification (ID / Portfolio)</option>
                  <option value="business">Business Verification (CAC / Proof of Business)</option>
                </select>
                <div className="flex gap-2">
                  <input
                    aria-label="Verification document URL"
                    type="text"
                    value={verificationDocUrl}
                    onChange={(e) => setVerificationDocUrl(e.target.value)}
                    placeholder="Upload file or paste link"
                    className="flex-1 bg-background border border-border text-sm p-2.5"
                  />
                  <button
                    type="button"
                    onClick={() => verifyDocInputRef.current?.click()}
                    className="border border-border px-3 text-xs font-semibold hover:border-primary"
                  >
                    Upload
                  </button>
                  <input
                    ref={verifyDocInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={handleVerifyDocUpload}
                  />
                </div>
              </div>

              <input
                aria-label="Verification notes"
                type="text"
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                placeholder="Optional note (e.g. portfolio link or business registration number)"
                className="w-full bg-background border border-border text-sm p-2.5"
              />

              <button
                type="button"
                disabled={submittingVerification || !verificationDocUrl.trim()}
                onClick={handleSubmitVerification}
                className="border border-primary text-primary text-xs font-bold px-4 py-2 hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
              >
                {submittingVerification ? "Submitting..." : "Submit for Verification"}
              </button>
            </div>
          )}

          {/* Account Deletion */}
          <div className="bg-card rounded-2xl border border-red-500/20 p-6 space-y-3">
            <span className="text-sm font-bold text-red-700 flex items-center gap-1.5">
              <Trash2 className="h-4 w-4" />
              Delete Account
            </span>
            <p className="text-xs text-stone-600">
              Permanently remove your account, storefront, and listings. Type <strong>DELETE</strong> below to enable deletion.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                aria-label="Type DELETE to confirm account deletion"
                type="text"
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder="Type DELETE"
                className="flex-1 bg-background border border-border text-sm p-2.5"
              />
              <button
                type="button"
                disabled={deleteConfirm !== "DELETE" || deletingAccount}
                onClick={handleDeleteAccount}
                className="bg-red-600 text-white text-xs font-bold px-4 py-2.5 hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deletingAccount ? "Deleting..." : "Delete My Account"}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}

export default function ProfileEditPage() {
  return (
    <Suspense
      fallback={
        <div className={`${brandStyles.market} ${brandStyles.workspace} min-h-screen bg-background text-foreground`}>
          <Navbar />
          <div className="flex items-center justify-center h-[60vh]">
            <CoinLoader />
          </div>
        </div>
      }
    >
      <ProfileEditContent />
    </Suspense>
  );
}
