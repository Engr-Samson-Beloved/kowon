"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase, syncAuthCookie } from "@/components/supabase-client";
import {
  consumePostAuthRedirect,
  ensureUserProfile,
  getDashboardPath,
  getSafeRedirect,
} from "@/lib/auth-helpers";
import { BUSINESS_CATEGORIES, SKILL_CATEGORIES } from "@/lib/types";
import { Sparkles, User, Briefcase, Building2, Wrench, AlertCircle, ArrowRight } from "lucide-react";
import BrandShell from "@/components/brand-shell";

type OAuthRoleChoice = "business" | "talent" | "customer";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasHandledRef = useRef(false);
  const [resolvedRedirect, setResolvedRedirect] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [roleMissing, setRoleMissing] = useState(false);
  const [selectedRole, setSelectedRole] = useState<OAuthRoleChoice | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [businessLocation, setBusinessLocation] = useState("");
  const [categoryChoice, setCategoryChoice] = useState("");
  const [savingRole, setSavingRole] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (hasHandledRef.current) return;
    hasHandledRef.current = true;

    const completeAuth = async () => {
      try {
        const queryError = searchParams.get("error_description") || searchParams.get("error");
        let hashError: string | null = null;
        if (typeof window !== "undefined" && window.location.hash) {
          const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
          hashError = hashParams.get("error_description") || hashParams.get("error");
        }

        const oauthError = queryError || hashError;
        if (oauthError) {
          syncAuthCookie(false);
          setLoading(false);
          setErrorMsg(decodeURIComponent(oauthError.replace(/\+/g, " ")));
          return;
        }

        const redirectFromQuery = getSafeRedirect(searchParams.get("redirect"));
        const redirectFromStorage = consumePostAuthRedirect();
        const finalRedirect = redirectFromQuery || redirectFromStorage;
        setResolvedRedirect(finalRedirect);

        const code = searchParams.get("code");
        let {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (!session && code) {
          const exchanged = await supabase.auth.exchangeCodeForSession(code);
          session = exchanged.data.session;
          error = exchanged.error;

          if (!session) {
            const fallback = await supabase.auth.getSession();
            if (fallback.data.session) {
              session = fallback.data.session;
              error = null;
            }
          }
        }

        if (error || !session) {
          syncAuthCookie(false);
          setLoading(false);
          setErrorMsg(
            error?.message || "We could not complete your sign-in session. Please try signing in again."
          );
          return;
        }

        syncAuthCookie(true);
        if (typeof window !== "undefined" && (code || window.location.hash)) {
          window.history.replaceState({}, "", "/auth/callback");
        }

        const user = session.user;
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("role, company_name, school, skill_category, bio")
          .eq("id", user.id)
          .maybeSingle();

        const metaRole = user.user_metadata?.role;
        const validKnownRoles = ["customer", "business", "talent", "admin", "student", "client", "artisan"];
        const hasConfiguredProfile = Boolean(
          existingProfile &&
            (existingProfile.role === "admin" ||
              existingProfile.company_name ||
              existingProfile.school ||
              existingProfile.skill_category ||
              existingProfile.bio)
        );

        const resolvedRole = validKnownRoles.includes(metaRole)
          ? metaRole === "artisan"
            ? "talent"
            : metaRole
          : hasConfiguredProfile
            ? existingProfile?.role
            : null;

        if (resolvedRole) {
          await Promise.race([
            ensureUserProfile(user, { role: resolvedRole }).catch(() => null),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000)),
          ]);
          router.replace(finalRedirect || getDashboardPath(resolvedRole));
          router.refresh();
        } else {
          setRoleMissing(true);
          setLoading(false);
        }
      } catch (err: any) {
        syncAuthCookie(false);
        setLoading(false);
        setErrorMsg(err?.message || "Something went wrong confirming your sign-in.");
      }
    };

    void completeAuth();
  }, [router, searchParams]);

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    if (selectedRole === "business" && (!companyName.trim() || !businessLocation.trim())) {
      setErrorMsg("Please enter your business name and town or area.");
      return;
    }

    setSavingRole(true);
    setErrorMsg("");

    try {
      const metadataUpdate = {
        role: selectedRole,
        company_name: selectedRole === "business" ? companyName.trim() : null,
        location: selectedRole === "business" ? businessLocation.trim() : null,
        skill: selectedRole !== "customer" ? categoryChoice || null : null,
      };

      const { data: updatedAuth, error: updateError } = await supabase.auth.updateUser({
        data: metadataUpdate,
      });

      if (updateError) {
        setErrorMsg(updateError.message);
        setSavingRole(false);
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      const activeUser = updatedAuth.user || session?.user;
      if (activeUser) {
        await Promise.race([
          ensureUserProfile(activeUser, {
            role: selectedRole,
            company_name: selectedRole === "business" ? companyName.trim() : null,
            location: selectedRole === "business" ? businessLocation.trim() : null,
            skill_category: selectedRole !== "customer" ? categoryChoice || null : null,
          }).catch(() => null),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000)),
        ]);
      }

      setSavingRole(false);
      const nextRoute =
        resolvedRedirect ||
        (selectedRole === "customer" ? getDashboardPath(selectedRole) : "/profile/edit?onboarding=1");
      router.replace(nextRoute);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || "Could not save your account role.");
      setSavingRole(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center space-y-6 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
        <div className="space-y-1">
          <h3 className="font-sans text-xl font-bold">Getting your account ready</h3>
          <p className="text-sm text-stone-600 font-normal">Just a moment. We’re confirming your Google sign-in.</p>
        </div>
      </div>
    );
  }

  if (roleMissing) {
    return (
      <div className="space-y-8">
        <div className="text-center space-y-2">
          <h1>Find your <em>place.</em></h1>
          <p className="text-sm text-stone-600 font-normal">
            Choose how you want to use KÓ WON. We’ll take you straight there.
          </p>
        </div>

        {errorMsg && (
          <div role="alert" className="bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-600 font-semibold flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSaveRole} className="space-y-6">
          <fieldset className="auth-role-options">
            <legend>How will you use KÓ WON?</legend>
            <button
              type="button"
              aria-pressed={selectedRole === "business"}
              onClick={() => {
                setSelectedRole("business");
                setCategoryChoice("");
              }}
            >
              <Building2 size={22} aria-hidden="true" />
              <span>Business owner<small>Create a storefront & publish products or services</small></span>
            </button>
            <button
              type="button"
              aria-pressed={selectedRole === "talent"}
              onClick={() => {
                setSelectedRole("talent");
                setCategoryChoice("");
              }}
            >
              <Wrench size={22} aria-hidden="true" />
              <span>Independent talent<small>Offer your skills & portfolio (no degree required)</small></span>
            </button>
            <button
              type="button"
              aria-pressed={selectedRole === "customer"}
              onClick={() => {
                setSelectedRole("customer");
                setCategoryChoice("");
              }}
            >
              <User size={22} aria-hidden="true" />
              <span>Customer<small>Discover businesses, book services or post jobs</small></span>
            </button>
          </fieldset>

          {selectedRole === "business" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="oauth-company" className="text-sm text-stone-600 font-semibold block">
                  Business or brand name
                </label>
                <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                  <Building2 className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                  <input
                    id="oauth-company"
                    type="text"
                    required
                    placeholder="e.g. Acme Studio Ltd"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full bg-transparent border-none outline-none text-sm text-foreground placeholder-neutral-400 py-3.5 pr-4"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="oauth-location" className="text-sm text-stone-600 font-semibold block">Town or area and country</label>
                <input id="oauth-location" required value={businessLocation} onChange={e => setBusinessLocation(e.target.value)} placeholder="e.g. Nairobi, Kenya" className="w-full bg-background border border-border p-3" />
                <p className="text-sm text-stone-600">Helps people find your business. No exact street address needed.</p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="oauth-industry" className="text-sm text-stone-600 font-semibold block">
                  Industry / business type
                </label>
                <div className="flex items-center bg-background border border-border focus-within:border-primary transition-all duration-300">
                  <Briefcase className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                  <select
                    id="oauth-industry"
                    value={categoryChoice}
                    onChange={(e) => setCategoryChoice(e.target.value)}
                    className="w-full bg-transparent border-none outline-none text-sm text-foreground py-3.5 pr-4"
                  >
                    <option value="">Select your industry (optional)</option>
                    {BUSINESS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} className="text-black bg-white">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {selectedRole === "talent" && (
            <div className="space-y-1.5">
              <label htmlFor="oauth-skill" className="text-sm text-stone-600 font-semibold block">
                Primary skill / trade
              </label>
              <div className="flex items-center bg-background border border-border focus-within:border-primary transition-all duration-300">
                <Wrench className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                <select
                  id="oauth-skill"
                  value={categoryChoice}
                  onChange={(e) => setCategoryChoice(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-sm text-foreground py-3.5 pr-4"
                >
                  <option value="">Select main category (optional)</option>
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="text-black bg-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!selectedRole || savingRole || (selectedRole === "business" && (!companyName.trim() || !businessLocation.trim()))}
            className="w-full bg-primary text-primary-foreground font-semibold normal-case text-sm tracking-normal py-4 hover:bg-foreground hover:text-background transition-all duration-300 flex items-center justify-center gap-2 group disabled:opacity-50"
          >
            {savingRole ? (
              <span className="inline-block h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                Continue
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="text-center space-y-4">
      {errorMsg ? (
        <div className="space-y-4">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
          <h3 className="font-sans text-lg font-bold text-red-500">Sign-in couldn’t be completed</h3>
          <p className="text-sm text-stone-600">{errorMsg}</p>
          <div className="pt-2">
            <Link
              href="/auth/login"
              className="inline-block bg-primary text-primary-foreground font-semibold text-sm px-6 py-3 hover:bg-foreground hover:text-background transition-colors"
            >
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <Sparkles className="h-10 w-10 text-primary mx-auto animate-pulse" />
          <h3 className="font-sans text-lg font-bold">You’re signed in</h3>
          <p className="text-sm text-stone-600">Taking you to your account…</p>
        </div>
      )}
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <BrandShell mode="signup">
      <Suspense fallback={
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-neutral-300 border-t-transparent" />
          <p className="text-sm normal-case tracking-normal text-stone-600">Getting your account ready…</p>
        </div>
      }>
        <AuthCallbackContent />
      </Suspense>
    </BrandShell>
  );
}
