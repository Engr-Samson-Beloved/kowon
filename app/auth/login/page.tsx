"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandShell from "@/components/brand-shell";
import { supabase } from "@/components/supabase-client";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ChevronRight,
  Sparkles,
  AlertCircle
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setIsLoading(true);
    setErrorMsg("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMsg(error.message);
      setIsLoading(false);
      return;
    }

    setIsLoading(false);
    setLoginSuccess(true);
    setTimeout(() => {
      const userRole = data.user?.user_metadata?.role || "student";
      if (userRole === "client") {
        router.push("/dashboard/client");
      } else {
        router.push("/dashboard/artisan");
      }
    }, 1000);
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorMsg("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setErrorMsg(error.message);
      setIsLoading(false);
    }
  };

  return (
    <BrandShell mode="login">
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
              <form onSubmit={handleSubmit} className="space-y-6">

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
                    <input aria-label="Email Address"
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
                    <input aria-label="Password"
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
                    <span className="inline-block h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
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
    </BrandShell>
  );
}
