"use client";

import React, { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase, syncAuthCookie } from "@/components/supabase-client";
import Navbar from "@/components/navbar";
import { ensureUserProfile, getDashboardPath } from "@/lib/auth-helpers";
import { BUSINESS_CATEGORIES, NIGERIAN_UNIVERSITIES, SKILL_CATEGORIES } from "@/lib/types";
import type { Profile } from "@/lib/types";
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
  Loader2,
  Building2,
  Briefcase,
  ExternalLink,
  ArrowRight,
} from "lucide-react";

const BIO_MAX = 500;

function computeCompletion(p: Partial<Profile> & { role?: "student" | "client" }): number {
  const isBusiness = p.role === "client";
  const fields: { key: keyof Profile; weight: number }[] = isBusiness
    ? [
        { key: "company_name", weight: 20 },
        { key: "full_name", weight: 10 },
        { key: "avatar_url", weight: 15 },
        { key: "bio", weight: 15 },
        { key: "skill_category", weight: 10 },
        { key: "location", weight: 10 },
        { key: "phone", weight: 5 },
        { key: "portfolio_url", weight: 10 },
        { key: "skills", weight: 5 },
      ]
    : [
        { key: "full_name", weight: 15 },
        { key: "avatar_url", weight: 15 },
        { key: "bio", weight: 15 },
        { key: "school", weight: 10 },
        { key: "skill_category", weight: 10 },
        { key: "skills", weight: 10 },
        { key: "phone", weight: 5 },
        { key: "location", weight: 10 },
        { key: "portfolio_url", weight: 10 },
      ];

  let score = 0;
  for (const f of fields) {
    const val = p[f.key];
    if (val && (typeof val === "string" ? val.trim().length > 0 : Array.isArray(val) && val.length > 0)) {
      score += f.weight;
    }
  }
  return score;
}

function ProfileEditContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isOnboarding = searchParams.get("onboarding") === "1";
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [role, setRole] = useState<"student" | "client">("student");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [school, setSchool] = useState("");
  const [skillCategory, setSkillCategory] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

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
        setRole(profile.role === "client" ? "client" : "student");
        setFullName(profile.full_name || meta.full_name || "");
        setCompanyName(profile.company_name || meta.company_name || "");
        setBio(profile.bio || "");
        setSkills(profile.skills || []);
        setPortfolioUrl(profile.portfolio_url || "");
        setPhone(profile.phone || "");
        setLocation(profile.location || "");
        setSchool(profile.school || meta.school || "");
        setSkillCategory(profile.skill_category || meta.skill || "");
        setAvatarUrl(profile.avatar_url || null);
      } else {
        setRole(meta.role === "client" ? "client" : "student");
        setFullName(meta.full_name || "");
        setCompanyName(meta.company_name || "");
        setSchool(meta.school || "");
        setSkillCategory(meta.skill || "");
      }

      setLoading(false);
    };

    load();
  }, [router]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;

    setUploading(true);
    setFeedback(null);

    try {
      const ext = file.name.split(".").pop() || "png";
      const filePath = `${userId}/avatar.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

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

      setFeedback({ type: "success", message: role === "client" ? "Business logo updated." : "Avatar updated." });
    } catch {
      setFeedback({ type: "error", message: "Failed to upload image." });
    } finally {
      setUploading(false);
    }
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

    if (role === "client" && !companyName.trim()) {
      setFeedback({ type: "error", message: "Please enter your business or organisation name." });
      return;
    }

    if (role === "client" && !location.trim()) {
      setFeedback({ type: "error", message: "Please add your town or area and country." });
      return;
    }

    if (!fullName.trim()) {
      setFeedback({ type: "error", message: "Please enter your full name." });
      return;
    }

    setSaving(true);
    setFeedback(null);

    const cleanCompany = role === "client" ? companyName.trim() : null;
    const cleanSchool = role === "student" ? school || null : null;

    const { error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: userId,
          email: userEmail,
          role,
          full_name: fullName.trim(),
          company_name: cleanCompany,
          bio: bio.trim() || null,
          skills,
          portfolio_url: portfolioUrl.trim() || null,
          phone: phone.trim() || null,
          location: location.trim() || null,
          school: cleanSchool,
          skill_category: skillCategory || null,
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (error) {
      setFeedback({ type: "error", message: `Failed to save profile: ${error.message}` });
      setSaving(false);
      return;
    }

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
      type: "success",
      message: role === "client" ? "Business profile saved successfully." : "Profile saved successfully.",
    });
    setSaving(false);
  };

  const isBusiness = role === "client";
  const completion = computeCompletion({
    role,
    full_name: fullName,
    company_name: companyName,
    avatar_url: avatarUrl,
    bio,
    school,
    skill_category: skillCategory,
    skills,
    phone,
    location,
    portfolio_url: portfolioUrl,
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navbar />
        <div className="flex items-center justify-center h-[60vh]">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <main className="app-container w-full px-4 sm:px-6 lg:px-8 py-12">
        <form onSubmit={handleSave} className="max-w-2xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-sans text-2xl font-bold">
                {isBusiness
                  ? isOnboarding
                    ? "Create Your Business Profile"
                    : "Business Profile"
                  : "Edit Profile"}
              </h1>
              <p className="text-sm text-stone-600 mt-1">
                {isBusiness
                  ? "Showcase your business so students and local talent know who they’re working with."
                  : "Keep your profile complete to attract more clients."}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {userId && (
                <Link
                  href={`/profile/${userId}`}
                  className="border border-border text-sm font-semibold px-3.5 py-2 hover:border-primary transition-colors flex items-center gap-1.5"
                >
                  View Profile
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

          {/* Account Type Switcher */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-3">
            <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
              Profile Type
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={role === "student"}
                onClick={() => setRole("student")}
                className={`p-4 border text-left transition-colors flex items-start gap-3 cursor-pointer ${
                  role === "student"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-stone-400"
                }`}
              >
                <GraduationCap className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-sm font-bold block">Talent / Student</span>
                  <span className="text-xs text-stone-600">Offer skills, services, and products</span>
                </div>
              </button>
              <button
                type="button"
                aria-pressed={role === "client"}
                onClick={() => setRole("client")}
                className={`p-4 border text-left transition-colors flex items-start gap-3 cursor-pointer ${
                  role === "client"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-stone-400"
                }`}
              >
                <Building2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-sm font-bold block">Business Owner / Client</span>
                  <span className="text-xs text-stone-600">Create a business profile & hire talent</span>
                </div>
              </button>
            </div>
          </div>

          {/* Profile Completion */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold">
                {isBusiness ? "Business Profile Completion" : "Profile Completion"}
              </span>
              <span className="text-sm font-bold text-primary">{completion}%</span>
            </div>
            <div className="w-full h-1.5 bg-stone-100 overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-500 ease-out"
                style={{ width: `${completion}%` }}
              />
            </div>
            {completion < 100 && (
              <p className="text-sm text-stone-600 mt-2">
                {isBusiness
                  ? "Complete your business details to build trust with talent on KÓ WON."
                  : "Complete all fields to reach 100% and increase visibility."}
              </p>
            )}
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
                <Link href={`/profile/${userId}`} className="font-bold underline shrink-0">
                  View public profile
                </Link>
              )}
            </div>
          )}

          {/* Avatar / Logo Section */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block mb-4">
              {isBusiness ? "Business Logo or Photo" : "Profile Photo"}
            </span>
            <div className="flex items-center gap-6">
              <button
                type="button"
                aria-label={isBusiness ? "Change your business logo" : "Change your profile photo"}
                onClick={() => fileInputRef.current?.click()}
                className="relative h-24 w-24 rounded-full bg-stone-100 border-2 border-dashed border-border hover:border-primary flex items-center justify-center overflow-hidden group cursor-pointer transition-colors"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={isBusiness ? "Business logo" : "Avatar"}
                    className="h-full w-full object-cover"
                  />
                ) : isBusiness ? (
                  <Building2 className="h-8 w-8 text-stone-600" />
                ) : (
                  <User className="h-8 w-8 text-stone-600" />
                )}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-white" />
                  ) : (
                    <Camera className="h-5 w-5 text-white" />
                  )}
                </div>
              </button>
              <input
                aria-label="Upload a photo"
                ref={fileInputRef}
                type="file"
                accept="image/*"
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
              {isBusiness ? "Business Information" : "Basic Information"}
            </span>

            {isBusiness && (
              <div>
                <label className="text-sm normal-case tracking-normal text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                  <Building2 className="h-3 w-3" />
                  Business / Organisation Name *
                </label>
                <input
                  aria-label="Business or Organisation Name"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary transition-colors"
                  placeholder="e.g. Acme Studio Ltd"
                />
              </div>
            )}

            {/* Full Name */}
            <div>
              <label className="text-sm normal-case tracking-normal text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                <User className="h-3 w-3" />
                {isBusiness ? "Owner / Contact Person Name *" : "Full Name *"}
              </label>
              <input
                aria-label={isBusiness ? "Owner or Contact Person Name" : "Full Name"}
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary transition-colors"
                placeholder="Your full name"
              />
            </div>

            {/* Bio */}
            <div>
              <label className="text-sm normal-case tracking-normal text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                <FileText className="h-3 w-3" />
                {isBusiness ? "About Your Business" : "Bio"}
              </label>
              <textarea
                aria-label={isBusiness ? "About Your Business" : "Bio"}
                value={bio}
                onChange={(e) => {
                  if (e.target.value.length <= BIO_MAX) setBio(e.target.value);
                }}
                rows={4}
                className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary transition-colors resize-none"
                placeholder={
                  isBusiness
                    ? "Tell talent what your business does, your story, and the kind of work you collaborate on."
                    : "What do you do? What can you help a customer with?"
                }
              />
              <div className="flex justify-end mt-1">
                <span className={`text-sm ${bio.length >= BIO_MAX ? "text-red-400" : "text-stone-600"}`}>
                  {bio.length}/{BIO_MAX}
                </span>
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="text-sm normal-case tracking-normal text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                <Phone className="h-3 w-3" />
                {isBusiness ? "Business Phone" : "Phone"}
              </label>
              <input
                aria-label="Phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary transition-colors"
                placeholder="+234 800 000 0000"
              />
            </div>

            {/* Location */}
            <div>
              <label className="text-sm normal-case tracking-normal text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                <MapPin className="h-3 w-3" />
                {isBusiness ? "Town or area and country *" : "Location"}
              </label>
              <input
                aria-label="Town or area and country"
                required={isBusiness}
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary transition-colors"
                placeholder="e.g. Nairobi, Kenya or Ikeja, Lagos"
              />
              <p className="text-sm text-stone-600 mt-2">Add your town and country so people can find your business. Avoid your exact home address.</p>
            </div>

            {/* Portfolio / Website URL */}
            <div>
              <label className="text-sm normal-case tracking-normal text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                <LinkIcon className="h-3 w-3" />
                {isBusiness ? "Business Website or Social Link" : "Portfolio URL"}
              </label>
              <input
                aria-label={isBusiness ? "Business Website or Social Link" : "Portfolio URL"}
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary transition-colors"
                placeholder={isBusiness ? "https://yourbusiness.com" : "https://yourportfolio.com"}
              />
            </div>
          </div>

          {/* Industry or Education & Category */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-5">
            <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
              {isBusiness ? "Industry & Category" : "Education & Category"}
            </span>

            {!isBusiness && (
              <div>
                <label className="text-sm normal-case tracking-normal text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                  <GraduationCap className="h-3 w-3" />
                  School
                </label>
                <select
                  aria-label="School"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary transition-colors cursor-pointer appearance-none"
                >
                  <option value="">Select your university</option>
                  {NIGERIAN_UNIVERSITIES.map((uni) => (
                    <option key={uni} value={uni}>
                      {uni}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-sm normal-case tracking-normal text-stone-600 font-bold flex items-center gap-1.5 mb-1.5">
                {isBusiness ? <Briefcase className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                {isBusiness ? "Business Industry" : "Skill Category"}
              </label>
              <select
                aria-label={isBusiness ? "Business Industry" : "Skill Category"}
                value={skillCategory}
                onChange={(e) => setSkillCategory(e.target.value)}
                className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary transition-colors cursor-pointer appearance-none"
              >
                <option value="">
                  {isBusiness ? "Select your business industry" : "Select your primary category"}
                </option>
                {(isBusiness ? BUSINESS_CATEGORIES : SKILL_CATEGORIES).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Skills / Focus Areas */}
          <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
              {isBusiness ? "Services You Often Hire For / Focus Areas" : "Skills"}
            </span>

            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="bg-primary/20 text-primary border border-primary/30 text-sm normal-case font-bold px-2 py-0.5 flex items-center gap-1.5"
                >
                  {skill}
                  <button
                    type="button"
                    aria-label={`Remove ${skill}`}
                    onClick={() => handleRemoveSkill(skill)}
                    className="hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  aria-label={isBusiness ? "Add a focus area" : "Add a skill"}
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleAddSkill}
                  className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary transition-colors pr-20"
                  placeholder={isBusiness ? "e.g. social media, product photography, tailoring" : "e.g. tailoring"}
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

            <p className="text-sm text-stone-600">
              {isBusiness
                ? "Add tags for the kinds of work or projects your business regularly looks for."
                : "Add the skills you offer, such as tailoring, photo editing, or website design."}
            </p>
          </div>

          {/* Save Button */}
          <div className="flex items-center justify-between pt-2">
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
              className="bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-5 py-2.5 hover:bg-foreground hover:text-background transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  {isBusiness ? "Save Business Profile" : "Save Changes"}
                </>
              )}
            </button>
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
        <div className="min-h-screen bg-background text-foreground">
          <Navbar />
          <div className="flex items-center justify-center h-[60vh]">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        </div>
      }
    >
      <ProfileEditContent />
    </Suspense>
  );
}
