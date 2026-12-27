"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandShell from "@/components/brand-shell";
import { supabase, syncAuthCookie } from "@/components/supabase-client";
import { ensureUserProfile, getDashboardPath, getGoogleOAuthRedirectUrl } from "@/lib/auth-helpers";
import { BUSINESS_CATEGORIES, NIGERIAN_UNIVERSITIES, SKILL_CATEGORIES } from "@/lib/types";
import {
  User,
  Briefcase,
  Mail,
  Lock,
  Eye,
  EyeOff,
  GraduationCap,
  Wrench,
  Building2,
  MapPin,
  Sparkles,
  ShieldAlert,
  Check,
  ChevronRight
} from "lucide-react";

type PublicSignupRole = "business" | "talent" | "customer";

export default function SignupPage() {
  const router = useRouter();
  const [role, setRole] = useState<PublicSignupRole>("business");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [school, setSchool] = useState("");
  const [skill, setSkill] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [businessLocation, setBusinessLocation] = useState("");
  const [businessCategory, setBusinessCategory] = useState("");
  const [location, setLocation] = useState("");

  // Multi-step states
  const [step, setStep] = useState<1 | 2>(1);
  const [verificationCode, setVerificationCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");
  const [resending, setResending] = useState(false);

  const getPasswordStrength = () => {
    if (!password) return 0;
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 10) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    return strength;
  };

  const strengthScore = getPasswordStrength();
  const postSignupHref = role === "customer" ? "/dashboard/client" : "/profile/edit?onboarding=1";

  const finishRegistration = async (user: { id: string; email?: string | null; user_metadata?: Record<string, any> }) => {
    syncAuthCookie(true);
    await Promise.race([
      ensureUserProfile(user, {
        role,
        full_name: fullName.trim(),
        school: role === "talent" ? school || null : null,
        skill_category:
          role === "talent"
            ? skill || null
            : role === "business"
              ? businessCategory || null
              : null,
        company_name: role === "business" ? companyName.trim() : null,
        location: location.trim() || null,
      }).catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000)),
    ]);

    setRegistrationSuccess(true);
    router.replace(postSignupHref);
    router.refresh();
  };

  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanCompany = companyName.trim();

    if (!cleanName || !cleanEmail || !password) return;
    if (role === "talent" && !skill) return;
    if (role === "business" && !cleanCompany) return;

    setIsLoading(true);
    setErrorMsg("");

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: cleanName,
            role,
            school: role === "talent" ? school || null : null,
            skill:
              role === "talent"
                ? skill
                : role === "business"
                  ? businessCategory || null
                  : null,
            company_name: role === "business" ? cleanCompany : null,
            location: location.trim() || null,
          }
        }
      });

      if (error) {
        setErrorMsg(error.message);
        setIsLoading(false);
        return;
      }

      setIsLoading(false);
      if (data.session?.user) {
        await finishRegistration(data.session.user);
      } else {
        setStep(2);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "We couldn't create your account right now. Please try again.");
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = verificationCode.trim();
    if (!cleanCode) return;

    setIsLoading(true);
    setErrorMsg("");

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: cleanCode,
        type: "signup",
      });

      if (error) {
        setErrorMsg(error.message);
        setIsLoading(false);
        return;
      }

      setIsLoading(false);
      if (data.user) {
        await finishRegistration(data.user);
      } else {
        setRegistrationSuccess(true);
        router.replace(postSignupHref);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Unable to verify code. Please try again.");
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResending(true);
    setErrorMsg("");
    setNotice("");
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: email.trim() });
      if (error) setErrorMsg(error.message);
      else setNotice("A new confirmation email has been sent. Please check your inbox.");
    } catch {
      setErrorMsg("We couldn’t send the code. Please check your connection and try again.");
    } finally {
      setResending(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setGoogleLoading(true);
    setErrorMsg("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: getGoogleOAuthRedirectUrl(),
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setGoogleLoading(false);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Unable to start Google sign-up.");
      setGoogleLoading(false);
    }
  };

  return (
    <BrandShell mode="signup">
      <div className="space-y-8">
        {/* Header */}
        <div className="space-y-2">
          <h1>{step === 2 ? <>One last <em>step.</em></> : <>Create your <em>account.</em></>}</h1>
          <p className="text-sm text-stone-600 font-normal">
            Already registered?{" "}
            <Link href="/auth/login" className="text-primary hover:text-foreground font-semibold underline transition-colors">
              Log in here
            </Link>
          </p>
        </div>

        {registrationSuccess ? (
          <div className="auth-confirmation space-y-4" role="status">
            <Sparkles className="h-10 w-10 text-primary mx-auto" />
            <h3 className="font-sans text-xl font-bold">Your account is ready</h3>
            <p className="text-sm text-neutral-600">
              {role === "customer"
                ? "Welcome to KÒ WÓN. Taking you to your dashboard…"
                : "Welcome to KÒ WÓN. Next, finish setting up your storefront and shareable link."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href={postSignupHref}
                className="inline-block bg-primary text-primary-foreground font-semibold normal-case text-sm tracking-normal px-6 py-3 hover:bg-foreground hover:text-background transition-all duration-300"
              >
                {role === "customer" ? "Go to my dashboard" : "Set up storefront"}
              </Link>
              {role !== "customer" && (
                <Link
                  href={getDashboardPath(role)}
                  className="inline-block border border-border text-foreground font-semibold normal-case text-sm px-6 py-3 hover:border-primary transition-all duration-300"
                >
                  Skip to dashboard
                </Link>
              )}
            </div>
          </div>
        ) : step === 1 ? (
          <>
            <form aria-busy={isLoading} onSubmit={handleNextStep} className="space-y-6">
              {errorMsg && (
                <div role="alert" className="bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-600 font-semibold flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <fieldset className="auth-role-options">
                <legend>How will you use KÒ WÓN?</legend>
                <button type="button" aria-pressed={role === "business"} onClick={() => setRole("business")}>
                  <Building2 size={22} aria-hidden="true" />
                  <span>Business owner<small>Create a storefront, list products or services & get customers</small></span>
                </button>
                <button type="button" aria-pressed={role === "talent"} onClick={() => setRole("talent")}>
                  <Wrench size={22} aria-hidden="true" />
                  <span>Independent talent<small>Offer your skills & portfolio (no degree required)</small></span>
                </button>
                <button type="button" aria-pressed={role === "customer"} onClick={() => setRole("customer")}>
                  <User size={22} aria-hidden="true" />
                  <span>Customer<small>Find businesses, buy products, book services or post jobs</small></span>
                </button>
              </fieldset>

              {/* Full Name */}
              <div className="space-y-1.5">
                <label htmlFor="name" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                  {role === "business" ? "Owner / Contact Full Name" : "Full Name"}
                </label>
                <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                  <User className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                  <input
                    aria-label={role === "business" ? "Owner or Contact Full Name" : "Full Name"}
                    id="name"
                    autoComplete="name"
                    type="text"
                    placeholder="e.g. Samuel Alabi"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-transparent border-none outline-none text-sm text-foreground placeholder-neutral-400 py-3.5 pr-4"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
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
                <p className="text-xs text-stone-600">Use an email you can open to confirm your account.</p>
              </div>

              {/* Role-specific fields */}
              {role === "business" && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="company" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                      Business or brand name
                    </label>
                    <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                      <Building2 className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                      <input
                        aria-label="Business or brand name"
                        id="company"
                        type="text"
                        placeholder="e.g. Ada Stitches & Tailoring"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full bg-transparent border-none outline-none text-sm text-foreground placeholder-neutral-400 py-3.5 pr-4"
                      />
                    </div>
                  </div>

                  {/* Business Industry */}
                  <div className="space-y-1.5">
                    <label htmlFor="business-category" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                      Industry / business type
                    </label>
                    <div className="flex items-center bg-background border border-border focus-within:border-primary transition-all duration-300">
                      <Briefcase className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                      <select
                        aria-label="Industry or business type"
                        id="business-category"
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
                </>
              )}

              {role === "talent" && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="skill" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                      Primary skill / trade
                    </label>
                    <div className="flex items-center bg-background border border-border focus-within:border-primary transition-all duration-300">
                      <Wrench className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                      <select
                        aria-label="Primary skill or trade"
                        id="skill"
                        required
                        value={skill}
                        onChange={(e) => setSkill(e.target.value)}
                        className="w-full bg-transparent border-none outline-none text-sm text-foreground py-3.5 pr-4"
                      >
                        <option value="" disabled>Select main category</option>
                        {SKILL_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat} className="text-black bg-white">
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="school" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                      University / Institution <span className="font-normal text-stone-500">(optional — no degree required)</span>
                    </label>
                    <div className="flex items-center bg-background border border-border focus-within:border-primary transition-all duration-300">
                      <GraduationCap className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                      <select
                        aria-label="University or Institution (optional)"
                        id="school"
                        value={school}
                        onChange={(e) => setSchool(e.target.value)}
                        className="w-full bg-transparent border-none outline-none text-sm text-foreground py-3.5 pr-4 select-none"
                      >
                        <option value="">Not affiliated / Skip</option>
                        {NIGERIAN_UNIVERSITIES.map((univ) => (
                          <option key={univ} value={univ} className="text-black bg-white">
                            {univ}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              {(role === "business" || role === "talent") && (
                <div className="space-y-1.5">
                  <label htmlFor="signup-location" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                    Area / City <span className="font-normal text-stone-500">(optional)</span>
                  </label>
                  <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                    <MapPin className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                    <input
                      aria-label="Area or City"
                      id="signup-location"
                      type="text"
                      placeholder="e.g. Yaba, Lagos"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full bg-transparent border-none outline-none text-sm text-foreground placeholder-neutral-400 py-3.5 pr-4"
                    />
                  </div>
                </div>
              )}

              {/* Password Fields */}
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                  Password
                </label>
                <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                  <Lock className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                  <input
                    aria-label="Password"
                    id="password"
                    autoComplete="new-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="At least 8 characters"
                    minLength={8}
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

                {password && (
                  <div className="space-y-1 pt-1">
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 flex-1 transition-all duration-300 ${
                            level <= strengthScore
                              ? strengthScore <= 2
                                ? "bg-red-500"
                                : strengthScore <= 4
                                  ? "bg-yellow-500"
                                  : "bg-green-500"
                              : "bg-neutral-100 "
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-stone-600 block text-right font-normal normal-case tracking-normal">
                      {strengthScore <= 2 ? "Weak" : strengthScore <= 4 ? "Medium" : "Strong"}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading || googleLoading || resending}
                className="w-full bg-primary text-primary-foreground font-semibold normal-case text-sm tracking-normal py-4 hover:bg-foreground hover:text-background transition-all duration-300 flex items-center justify-center gap-2 group disabled:opacity-50"
              >
                {isLoading ? (
                  <span role="status">Creating your account…</span>
                ) : (
                  <>
                    Create my account
                    <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            {/* Social Logins */}
            <div className="space-y-4 border-t border-border pt-6 mt-6">
              <span className="text-center block text-sm normal-case tracking-normal text-stone-600">
                Or use your Google account
              </span>
              <div className="grid grid-cols-1 gap-4">
                <button
                  type="button"
                  onClick={handleGoogleSignUp}
                  disabled={isLoading || googleLoading || resending}
                  className="auth-google disabled:opacity-50"
                >
                  {googleLoading ? "Redirecting to Google…" : "Continue with Google"}
                </button>
              </div>
            </div>
          </>
        ) : (
          <form aria-busy={isLoading} onSubmit={handleVerifyOTP} className="space-y-6 animate-fade-in">
            {errorMsg && (
              <div role="alert" className="bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-600 font-semibold flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
            {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
            <div className="space-y-2 border border-primary/20 bg-primary/5 p-4 text-sm font-normal text-neutral-600">
              <p>
                Check <strong>{email}</strong> for your confirmation message.
                If your email contains a 6-digit code, enter it below. You can also use the confirmation link in the email.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="otp" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                Verification Code
              </label>
              <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                <input
                  aria-label="Verification Code"
                  id="otp"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  type="text"
                  placeholder="e.g. 123456"
                  required
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/[^0-9]/g, ""))}
                  className="w-full bg-transparent border-none outline-none text-lg text-center tracking-normal text-foreground font-bold placeholder-neutral-400 py-3.5"
                />
              </div>
            </div>

            <div className="flex justify-between items-center text-sm">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-stone-600 hover:text-primary transition-colors font-medium underline"
              >
                Edit my details
              </button>

              <button
                type="button"
                className="text-stone-600 hover:text-primary transition-colors font-medium underline disabled:opacity-50"
                onClick={handleResendCode}
                disabled={isLoading || resending}
              >
                {resending ? "Sending a new code…" : "Send code again"}
              </button>
            </div>

            <button
              type="submit"
              disabled={isLoading || resending}
              className="w-full bg-primary text-primary-foreground font-semibold normal-case text-sm tracking-normal py-4 hover:bg-foreground hover:text-background transition-all duration-300 flex items-center justify-center gap-2 group disabled:opacity-50"
            >
              {isLoading ? (
                <span role="status">Checking your code…</span>
              ) : (
                <>
                  Confirm my email
                  <Check className="h-4.5 w-4.5" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </BrandShell>
  );
}
