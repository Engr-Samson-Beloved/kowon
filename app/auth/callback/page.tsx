"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/components/supabase-client";
import { ensureUserProfile, getDashboardPath, getSafeRedirect } from "@/lib/auth-helpers";
import { BUSINESS_CATEGORIES } from "@/lib/types";
import { Sparkles, User, Briefcase, Building2, AlertCircle, ArrowRight } from "lucide-react";
import BrandShell from "@/components/brand-shell";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = getSafeRedirect(searchParams.get("redirect"));

  const [loading, setLoading] = useState(true);
  const [roleMissing, setRoleMissing] = useState(false);
  const [selectedRole, setSelectedRole] = useState<"student" | "client" | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [businessCategory, setBusinessCategory] = useState("");
  const [savingRole, setSavingRole] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const checkSession = async () => {
      try {
        const code = searchParams.get("code");
        let { data: { session }, error } = await supabase.auth.getSession();

        if (!session && code) {
          const exchanged = await supabase.auth.exchangeCodeForSession(code);
          session = exchanged.data.session;
          error = exchanged.error;
        }

        if (error || !session) {
          setLoading(false);
          setErrorMsg("Failed to retrieve authentication session. Please try signing in again.");
          setTimeout(() => router.push("/auth/login"), 1800);
          return;
        }

        const user = session.user;
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("role, company_name")
          .eq("id", user.id)
          .maybeSingle();

        const metaRole = user.user_metadata?.role;
        const resolvedRole =
          metaRole === "student" || metaRole === "artisan" || metaRole === "client"
            ? metaRole
            : existingProfile?.role;

        if (resolvedRole === "student" || resolvedRole === "artisan") {
          await ensureUserProfile(user, { role: "student" });
          router.push(redirectTarget || "/dashboard/artisan");
          router.refresh();
        } else if (resolvedRole === "client") {
          await ensureUserProfile(user, { role: "client" });
          router.push(redirectTarget || "/dashboard/client");
          router.refresh();
        } else {
          // Role is missing in metadata (first-time Google registration)
          setRoleMissing(true);
          setLoading(false);
        }
      } catch (err: any) {
        setLoading(false);
        setErrorMsg(err?.message || "Something went wrong confirming your sign-in.");
      }
    };

    checkSession();
  }, [router, searchParams, redirectTarget]);

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    if (selectedRole === "client" && !companyName.trim()) {
      setErrorMsg("Please enter your business or organisation name.");
      return;
    }

    setSavingRole(true);
    setErrorMsg("");

    try {
      const metadataUpdate =
        selectedRole === "client"
          ? {
              role: "client",
              company_name: companyName.trim(),
              skill: businessCategory || null,
            }
          : { role: "student" };

      const { data: updatedAuth, error: updateError } = await supabase.auth.updateUser({
        data: metadataUpdate,
      });

      if (updateError) {
        setErrorMsg(updateError.message);
        setSavingRole(false);
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      const activeUser = updatedAuth.user || session?.user;
      if (activeUser) {
        await ensureUserProfile(activeUser, {
          role: selectedRole,
          company_name: selectedRole === "client" ? companyName.trim() : null,
          skill_category: selectedRole === "client" ? (businessCategory || null) : null,
        });
      }

      setSavingRole(false);
      const nextRoute =
        redirectTarget ||
        (selectedRole === "client" ? "/profile/edit?onboarding=1" : getDashboardPath(selectedRole));
      router.push(nextRoute);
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
          <p className="text-sm text-stone-600 font-normal">Just a moment. We’re checking your sign-in.</p>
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
            Choose what you want to do. We’ll set up your profile next.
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
            <legend>What would you like to do?</legend>
            <button type="button" aria-pressed={selectedRole === "student"} onClick={() => setSelectedRole("student")}>
              <User size={22} aria-hidden="true" /><span>Offer my services<small>Share your skills with customers</small></span>
            </button>
            <button type="button" aria-pressed={selectedRole === "client"} onClick={() => setSelectedRole("client")}>
              <Briefcase size={22} aria-hidden="true" /><span>Business / Hire talent<small>Create a business profile or post a job</small></span>
            </button>
          </fieldset>

          {selectedRole === "client" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="oauth-company" className="text-sm text-stone-600 font-semibold block">
                  Business or organisation name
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
                <label htmlFor="oauth-industry" className="text-sm text-stone-600 font-semibold block">
                  Industry / business type
                </label>
                <div className="flex items-center bg-background border border-border focus-within:border-primary transition-all duration-300">
                  <Briefcase className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                  <select
                    id="oauth-industry"
                    value={businessCategory}
                    onChange={(e) => setBusinessCategory(e.target.value)}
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

          <button
            type="submit"
            disabled={!selectedRole || savingRole || (selectedRole === "client" && !companyName.trim())}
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
        <div className="space-y-2">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
          <h3 className="font-sans text-lg font-bold text-red-500">Please sign in again</h3>
          <p className="text-sm text-stone-600">{errorMsg}</p>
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
