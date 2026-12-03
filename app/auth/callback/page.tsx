"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/components/supabase-client";
import { Sparkles, User, Briefcase, AlertCircle, ArrowRight } from "lucide-react";
import BrandShell from "@/components/brand-shell";

function AuthCallbackContent() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [roleMissing, setRoleMissing] = useState(false);
  const [selectedRole, setSelectedRole] = useState<"student" | "client" | null>(null);
  const [savingRole, setSavingRole] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    // Check session on load
    const checkSession = async () => {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error || !session) {
        setLoading(false);
        setErrorMsg("Failed to retrieve authentication session. Please try logging in again.");
        setTimeout(() => router.push("/auth/login"), 2000);
        return;
      }

      // Session exists, inspect user metadata
      const user = session.user;
      const role = user.user_metadata?.role;

      if (role === "student" || role === "artisan") {
        router.push("/dashboard/artisan");
      } else if (role === "client") {
        router.push("/dashboard/client");
      } else {
        // Role is missing in metadata (first-time Google registration)
        setRoleMissing(true);
        setLoading(false);
      }
    };

    checkSession();
  }, [router]);

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;

    setSavingRole(true);
    setErrorMsg("");

    const { error: updateError } = await supabase.auth.updateUser({
      data: { role: selectedRole }
    });

    if (updateError) {
      setErrorMsg(updateError.message);
      setSavingRole(false);
      return;
    }

    setSavingRole(false);
    // Redirect based on selected role
    if (selectedRole === "student") {
      router.push("/dashboard/artisan");
    } else {
      router.push("/dashboard/client");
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
            Choose what you want to do. We’ll take you to the right place.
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
              <User size={22} aria-hidden="true"/><span>Offer my services<small>Share your skills with customers</small></span>
            </button>
            <button type="button" aria-pressed={selectedRole === "client"} onClick={() => setSelectedRole("client")}>
              <Briefcase size={22} aria-hidden="true"/><span>Find someone to help<small>For your business or an everyday job</small></span>
            </button>
          </fieldset>

          <button
            type="submit"
            disabled={!selectedRole || savingRole}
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
