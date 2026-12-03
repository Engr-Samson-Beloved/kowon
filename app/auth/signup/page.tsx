"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "@/components/logo";
import { supabase } from "@/components/supabase-client";
import {
  ArrowLeft,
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

    const { data, error } = await supabase.auth.verifyOtp({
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
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">

      {/* Top Bar for Back Navigation & Theme Toggle */}
      <div className="absolute top-6 left-6 right-6 z-20 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold normal-case tracking-normal text-foreground/80 hover:text-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-screen">

        {/* Left Side: Brand presentation (Spans 5 columns) */}
        <div className="hidden lg:flex lg:col-span-5 bg-secondary text-secondary-foreground p-12 flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 h-96 w-96 border-b border-l border-primary/20 rounded-bl-full z-0" />

          <div className="z-10 space-y-1">
            <div className="flex items-center gap-2.5">
              <Logo size={32} />
              <span className="font-sans text-3xl font-bold tracking-normal text-secondary-foreground block">
                KÓ WON
              </span>
            </div>
            <span className="text-sm normal-case tracking-normal text-primary font-bold">
              Affordable Skills • Endless Wealth
            </span>
          </div>

          <div className="space-y-8 z-10 my-auto">
            <Sparkles className="h-8 w-8 text-primary" />
            <h2 className="font-sans text-4xl font-normal leading-tight">
              Empowering the <br />
              <span className="italic text-primary font-normal">Next Generation</span> <br />
              of Nigerian Crafts.
            </h2>

            <div className="space-y-4 pt-4 border-t border-secondary-foreground/15">
              <div className="flex gap-3">
                <div className="h-5 w-5 bg-primary/20 text-primary border border-primary/30 flex items-center justify-center shrink-0 mt-0.5 text-sm font-bold">
                  ✓
                </div>
                <div>
                  <h4 className="text-sm font-semibold normal-case tracking-normal text-white">Show who you are</h4>
                  <p className="text-sm text-secondary-foreground/60 mt-0.5">Add your details so customers can get to know you.</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="h-5 w-5 bg-primary/20 text-primary border border-primary/30 flex items-center justify-center shrink-0 mt-0.5 text-sm font-bold">
                  ✓
                </div>
                <div>
                  <h4 className="text-sm font-semibold normal-case tracking-normal text-white">Stay in touch</h4>
                  <p className="text-sm text-secondary-foreground/60 mt-0.5">Keep your job conversations in one place.</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="h-5 w-5 bg-primary/20 text-primary border border-primary/30 flex items-center justify-center shrink-0 mt-0.5 text-sm font-bold">
                  ✓
                </div>
                <div>
                  <h4 className="text-sm font-semibold normal-case tracking-normal text-white">Start with a profile</h4>
                  <p className="text-sm text-secondary-foreground/60 mt-0.5">Tell people what you do and the services you offer.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="z-10 text-sm text-secondary-foreground/60">
            Skills, services, and opportunities. All in one place.
          </div>
        </div>

        {/* Right Side: Signup Form Wizard (Spans 7 columns) */}
        <div className="lg:col-span-7 flex flex-col justify-center px-6 py-20 md:px-16 lg:px-24 bg-card rounded-2xl border border-border text-card-foreground">
          <div className="max-w-md w-full mx-auto space-y-8">

            {/* Header */}
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 lg:hidden mb-4">
                <Logo size={28} />
                <span className="font-sans text-3xl font-bold tracking-normal text-foreground block">
                  KÓ WON
                </span>
              </div>
              <h1 className="font-sans text-3xl font-normal text-foreground">Create Account</h1>
              <p className="text-sm text-stone-600 font-normal">
                Already registered?{" "}
                <Link href="/auth/login" className="text-primary hover:text-foreground font-semibold underline transition-colors">
                  Log in here
                </Link>
              </p>
            </div>

            {registrationSuccess ? (
              <div className="border border-primary bg-primary/5 p-8 text-center space-y-4 animate-fade-in">
                <Sparkles className="h-10 w-10 text-primary mx-auto" />
                <h3 className="font-sans text-xl font-bold">Your account is ready</h3>
                <p className="text-sm text-neutral-600">
                  Welcome to KÓ WON. Your profile is now created. Directing you to your workspace...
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
                  <div className="bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-600 font-semibold flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Role Switcher */}
                <div className="space-y-2">
                  <label className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                    What would you like to do?
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      aria-pressed={role === "student"}
                      onClick={() => setRole("student")}
                      className={`p-4 border text-left flex flex-col justify-between min-h-36 rounded-xl transition-all duration-300 ${
                        role === "student"
                          ? "border-primary bg-primary/5 text-foreground ring-2 ring-primary/20"
                          : "border-border bg-background hover:bg-neutral-50 "
                      }`}
                    >
                      <GraduationCap className={`h-5 w-5 ${role === "student" ? "text-primary" : "text-stone-600"}`} />
                      <div>
                        <p className="text-sm font-bold normal-case tracking-normal">I want to offer services</p>
                        <p className="text-sm text-stone-600 font-normal mt-0.5">For students offering services</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-pressed={role === "client"}
                      onClick={() => setRole("client")}
                      className={`p-4 border text-left flex flex-col justify-between min-h-36 rounded-xl transition-all duration-300 ${
                        role === "client"
                          ? "border-primary bg-primary/5 text-foreground ring-2 ring-primary/20"
                          : "border-border bg-background hover:bg-neutral-50 "
                      }`}
                    >
                      <Briefcase className={`h-5 w-5 ${role === "client" ? "text-primary" : "text-stone-600"}`} />
                      <div>
                        <p className="text-sm font-bold normal-case tracking-normal">I want to hire someone</p>
                        <p className="text-sm text-stone-600 font-normal mt-0.5">Find someone to help you</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Full Name */}
                <div className="space-y-1.5">
                  <label htmlFor="name" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                    Full Name
                  </label>
                  <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                    <User className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                    <input aria-label="Full Name"
                      id="name"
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
                      type="email"
                      placeholder={role === "student" ? "studentname@unilag.edu.ng" : "work@company.com"}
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
                        Primary Craft / Talent Area
                      </label>
                      <div className="flex items-center bg-background border border-border focus-within:border-primary transition-all duration-300">
                        <Wrench className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                        <select aria-label="Primary Craft / Talent Area"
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
                      Company / Organization Name
                    </label>
                    <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                      <Briefcase className="h-4 w-4 text-stone-600 mx-3 shrink-0" />
                      <input aria-label="Company / Organization Name"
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
                      type={showPassword ? "text" : "password"}
                      placeholder="Min. 8 characters"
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
                      Proceed to Verification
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
                    className="border border-border bg-background hover:bg-neutral-50 py-2.5 text-sm font-semibold normal-case tracking-normal text-center text-foreground transition-all duration-300 disabled:opacity-50"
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
                  <div className="bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-600 font-semibold flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                <div className="space-y-2 border border-primary/20 bg-primary/5 p-4 text-sm font-normal text-neutral-600">
                  <p>
                    We have sent a verification code to your email <strong>{email}</strong>.
                    Please retrieve the 6-digit code and submit it below to finalize your registration.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="otp" className="text-sm normal-case tracking-normal text-stone-600 font-semibold block">
                    Verification Code
                  </label>
                  <div className="flex items-center bg-background border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
                    <input aria-label="Verification Code"
                      id="otp"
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
                    Edit Registration Details
                  </button>

                  <button
                    type="button"
                    className="text-stone-600 hover:text-primary transition-colors font-medium underline"
                  >
                    Resend Code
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
                      Verify & Activate Profile
                      <Check className="h-4.5 w-4.5" />
                    </>
                  )}
                </button>
              </form>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
