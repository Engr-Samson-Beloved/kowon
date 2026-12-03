"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import BrandShell from "@/components/brand-shell";
import { isDemoAuthMode, supabase } from "@/components/supabase-client";
import { ensureUserProfile, getDashboardPath, getSafeRedirect } from "@/lib/auth-helpers";
import { syncAuthCookie } from "@/lib/local-demo-client";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ChevronRight,
  Sparkles,
  AlertCircle
} from "lucide-react";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = getSafeRedirect(searchParams.get("redirect"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) return;

    setIsLoading(true);
    setErrorMsg("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        setIsLoading(false);
        return;
      }

      if (!data.user) {
        setErrorMsg("Sign-in succeeded without a user session. Please try again.");
        setIsLoading(false);
        return;
      }

      syncAuthCookie(true);
      const profile = await Promise.race([
        ensureUserProfile(data.user).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);
      const userRole = profile?.role || data.user.user_metadata?.role || "student";
      const destination = redirectTarget || getDashboardPath(userRole);

      setIsLoading(false);
      setLoginSuccess(true);
      router.replace(destination);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || "Unable to sign in right now. Please check your connection and try again.");
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      if (redirectTarget) {
        callbackUrl.searchParams.set("redirect", redirectTarget);
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setIsLoading(false);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Unable to start Google sign-in.");
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <h1>Welcome <em>back.</em></h1>
        <p className="text-sm text-stone-600 font-normal">
          New to the platform?{" "}
          <Link href="/auth/signup" className="text-primary hover:text-foreground font-semibold underline transition-colors">
            Create an account
          </Link>
        </p>
      </div>

      {isDemoAuthMode && (
        <div className="border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-stone-700">
          Local preview mode is active (accounts are stored in this browser). Add real Supabase keys in <code>.env.local</code> for cloud auth.
        </div>
      )}

      {/* Form */}
      {loginSuccess ? (
        <div className="auth-confirmation" role="status">
          <Sparkles className="h-10 w-10 text-primary mx-auto" />
          <h3 className="font-sans text-xl font-bold">You’re signed in</h3>
          <p className="text-sm text-stone-600">Taking you to your account…</p>
          <div className="h-1 w-full bg-neutral-200 overflow-hidden mt-6">
            <div className="h-full bg-primary animate-pulse" style={{ width: "100%" }} />
          </div>
        </div>
      ) : (
        <form aria-busy={isLoading} onSubmit={handleSubmit} className="space-y-6">
          {errorMsg && (
            <div role="alert" className="bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-600 font-semibold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Email Input */}
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm normal-case tracking-normal text-stone-600 font-semibold">
              Email Address
            </label>
            <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
              <Mail className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
              <input
                aria-label="Email Address"
                id="email"
                autoComplete="email"
                type="email"
                placeholder="Your email address"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-sm text-foreground placeholder-neutral-400 py-3.5 pr-4"
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="text-sm normal-case tracking-normal text-stone-600 font-semibold">
                Password
              </label>
            </div>
            <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
              <Lock className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
              <input
                aria-label="Password"
                id="password"
                autoComplete="current-password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-sm text-foreground placeholder-neutral-400 py-3.5"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
                className="text-stone-600 hover:text-primary px-3 transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary text-primary-foreground font-semibold normal-case text-sm tracking-normal py-4 hover:bg-foreground hover:text-background transition-all duration-300 flex items-center justify-center gap-2 group disabled:opacity-50"
          >
            {isLoading ? (
              <span role="status">Signing you in…</span>
            ) : (
              <>
                Sign in
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>
      )}

      {/* Social Logins */}
      <div className="space-y-4 border-t border-border pt-6">
        <span className="text-center block text-sm normal-case tracking-normal text-stone-600">
          Or use your Google account
        </span>
        <div className="grid grid-cols-1 gap-4">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="auth-google disabled:opacity-50"
          >
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <BrandShell mode="login">
      <Suspense fallback={<div className="py-12 text-sm text-stone-600" role="status">Loading sign-in…</div>}>
        <LoginFormContent />
      </Suspense>
    </BrandShell>
  );
}
