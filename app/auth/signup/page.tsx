"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandShell from "@/components/brand-shell";
import { supabase } from "@/components/supabase-client";
import {
  User,
  Briefcase,
  Mail,
  Lock,
  Eye,
  EyeOff,
  GraduationCap,
  Wrench,
  Sparkles,
  ShieldAlert,
  Check,
  ChevronRight
} from "lucide-react";

const NIGERIAN_UNIVERSITIES = [
  "University of Lagos (UNILAG)",
  "University of Ibadan (UI)",
  "Obafemi Awolowo University (OAU)",
  "Federal University of Technology Akure (FUTA)",
  "University of Benin (UNIBEN)",
  "University of Ilorin (UNILORIN)",
  "Ahmadu Bello University (ABU)",
  "University of Nigeria Nsukka (UNN)",
  "Lagos State University (LASU)",
  "Covenant University",
  "Babcock University",
  "Federal University of Technology Owerri (FUTO)"
];

const SKILL_CATEGORIES = [
  "Code & Web Development",
  "Tailoring & Fashion Design",
  "Photography & Editing",
  "Hairstyling & Makeup Glam",
  "Tutoring & Academic Writing",
  "Electrical & PC Repair",
  "Graphic Design & Branding",
  "Content Writing & Digital Marketing"
];

export default function SignupPage() {
  const router = useRouter();
  const [role, setRole] = useState<"student" | "client">("student");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [school, setSchool] = useState("");
  const [skill, setSkill] = useState("");
  const [companyName, setCompanyName] = useState("");

  // Multi-step states
  const [step, setStep] = useState<1 | 2>(1);
  const [verificationCode, setVerificationCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");

  // Email guidance
  const showEmailWarning = role === "student" && email && !email.endsWith(".edu.ng") && !email.endsWith(".edu");

  // Live password strength calculation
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

  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) return;
    if (role === "student" && (!school || !skill)) return;
    if (role === "client" && !companyName) return;

    setIsLoading(true);
    setErrorMsg("");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: role,
          school: role === "student" ? school : null,
          skill: role === "student" ? skill : null,
          company_name: role === "client" ? companyName : null,
        }
      }
    });

    if (error) {
      setErrorMsg(error.message);
      setIsLoading(false);
      return;
    }

    setIsLoading(false);
    if (data.session) {
      // Auto-confirm configuration is enabled on Supabase
      setRegistrationSuccess(true);
      setTimeout(() => {
        router.push(role === "student" ? "/dashboard/artisan" : "/dashboard/client");
      }, 1500);
    } else {
      // Proceed to verification code step
      setStep(2);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode) return;

    setIsLoading(true);
    setErrorMsg("");

    const { error } = await supabase.auth.verifyOtp({
      email,
      token: verificationCode,
      type: "signup",
    });

    if (error) {
      setErrorMsg(error.message);
      setIsLoading(false);
      return;
    }

    setIsLoading(false);
    setRegistrationSuccess(true);
    setTimeout(() => {
      router.push(role === "student" ? "/dashboard/artisan" : "/dashboard/client");
    }, 1500);
  };

  const handleResendCode = async () => {
    setIsLoading(true);
    setErrorMsg("");
    setNotice("");
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email });
      if (error) setErrorMsg(error.message);
      else setNotice("A new code has been sent. Please check your email.");
    } catch {
      setErrorMsg("We couldn’t send the code. Please check your connection and try again.");
    } finally { setIsLoading(false); }
  };

  const handleGoogleSignUp = async () => {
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
              <div className="auth-confirmation" role="status">
                <Sparkles className="h-10 w-10 text-primary mx-auto" />
                <h3 className="font-sans text-xl font-bold">Your account is ready</h3>
                <p className="text-sm text-neutral-600">
                  Welcome to KÓ WON. Taking you to your account…
                </p>
                <Link
                  href={role === "student" ? "/dashboard/artisan" : "/dashboard/client"}
                  className="inline-block bg-primary text-primary-foreground font-semibold normal-case text-sm tracking-normal px-8 py-3.5 hover:bg-foreground hover:text-background transition-all duration-300 mt-4"
                >
                  {role === "student" ? "Go to my account" : "Go to my account"}
                </Link>
              </div>
            ) : step === 1 ? (
              <>
                <form onSubmit={handleNextStep} className="space-y-6">

                {errorMsg && (
                  <div role="alert" className="bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-600 font-semibold flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <fieldset className="auth-role-options">
                  <legend>What would you like to do?</legend>
                  <button type="button" aria-pressed={role === "student"} onClick={() => setRole("student")}>
                    <GraduationCap size={22} aria-hidden="true" />
                    <span>Offer my services<small>For students sharing their skills</small></span>
                  </button>
                  <button type="button" aria-pressed={role === "client"} onClick={() => setRole("client")}>
                    <Briefcase size={22} aria-hidden="true" />
                    <span>Find someone to help<small>For your business or an everyday job</small></span>
                  </button>
                </fieldset>

                {/* Full Name */}
                <div className="space-y-1.5">
                  <label htmlFor="name" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                    Full Name
                  </label>
                  <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                    <User className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                    <input aria-label="Full Name"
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
                  {showEmailWarning && (
                    <div className="flex gap-2 p-3 bg-yellow-500/10 border border-yellow-500/20 text-yellow-600 text-sm items-start">
                      <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                      <p className="font-normal leading-relaxed">
                        You can use a personal or school email address. Use an address you can open to confirm your account.
                      </p>
                    </div>
                  )}
                </div>

                {/* Conditional Fields: Student vs Client */}
                {role === "student" ? (
                  <>
                    {/* University Dropdown */}
                    <div className="space-y-1.5">
                      <label htmlFor="school" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                        University / Institution
                      </label>
                      <div className="flex items-center bg-background border border-border focus-within:border-primary transition-all duration-300">
                        <GraduationCap className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                        <select aria-label="University / Institution"
                          id="school"
                          required
                          value={school}
                          onChange={(e) => setSchool(e.target.value)}
                          className="w-full bg-transparent border-none outline-none text-sm text-foreground py-3.5 pr-4 select-none"
                        >
                          <option value="" disabled>Select your campus</option>
                          {NIGERIAN_UNIVERSITIES.map((univ) => (
                            <option key={univ} value={univ} className="text-black bg-white">
                              {univ}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Skill Category */}
                    <div className="space-y-1.5">
                      <label htmlFor="skill" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                        What do you do?
                      </label>
                      <div className="flex items-center bg-background border border-border focus-within:border-primary transition-all duration-300">
                        <Wrench className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                        <select aria-label="What do you do?"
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
                  </>
                ) : (
                  /* Client: Company Name */
                  <div className="space-y-1.5">
                    <label htmlFor="company" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                      Business or organisation name
                    </label>
                    <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                      <Briefcase className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                      <input aria-label="Business or organisation name"
                        id="company"
                        type="text"
                        placeholder="e.g. Acme Agency Ltd or Self-employed"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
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
                    <input aria-label="Password"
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

                  {/* Password Strength Indicator */}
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

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-primary text-primary-foreground font-semibold normal-case text-sm tracking-normal py-4 hover:bg-foreground hover:text-background transition-all duration-300 flex items-center justify-center gap-2 group disabled:opacity-50"
                >
                  {isLoading ? (
                    <span className="inline-block h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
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
                    disabled={isLoading}
                    className="auth-google disabled:opacity-50"
                  >
                    Continue with Google
                  </button>

                </div>
              </div>
              </>
            ) : (
              /* STEP 2: VERIFICATION OTP CODE */
              <form onSubmit={handleVerifyOTP} className="space-y-6 animate-fade-in">

                {errorMsg && (
                  <div role="alert" className="bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-600 font-semibold flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
                <div className="space-y-2 border border-primary/20 bg-primary/5 p-4 text-sm font-normal text-neutral-600">
                  <p>
                    We have sent a verification code to your email <strong>{email}</strong>.
                    Open your email, copy the six-digit code, and enter it below.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="otp" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                    Verification Code
                  </label>
                  <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                    <input aria-label="Verification Code"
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
                    disabled={isLoading}
                  >
                    Send code again
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-primary text-primary-foreground font-semibold normal-case text-sm tracking-normal py-4 hover:bg-foreground hover:text-background transition-all duration-300 flex items-center justify-center gap-2 group disabled:opacity-50"
                >
                  {isLoading ? (
                    <span className="inline-block h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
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
