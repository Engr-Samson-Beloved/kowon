"use client";
import BackToDiscover from "@/components/discovery/back-to-discover";

import CoinLoader from "@/components/coin-loader";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  MapPin,
  Clock,
  Wallet,
  GraduationCap,
  CheckCircle,
  Send,

  Briefcase
} from "lucide-react";
import { supabase } from "@/components/supabase-client";
import Navbar from "@/components/navbar";
import ResponsiveImage from "@/components/responsive-image";
import ReportButton from "@/components/report-button";
import brandStyles from "@/components/brand.module.css";
import { fetchPublicProfilesMap, getStorefrontPath, isProviderRole } from "@/lib/auth-helpers";
import type { Project, Proposal, Profile } from "@/lib/types";

export default function ProjectDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = React.use(props.params);
  const router = useRouter();
  const [project, setProject] = useState<(Project & { client: Profile }) | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [existingProposal, setExistingProposal] = useState<Proposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Proposal form state
  const [bidPrice, setBidPrice] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("");
  const [coverLetter, setCoverLetter] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      const { data: projectData } = await supabase
        .from("projects")
        .select("*")
        .eq("id", id)
        .single();

      if (projectData) {
        const profilesMap = await fetchPublicProfilesMap([projectData.client_id]);
        setProject({ ...(projectData as Project), client: profilesMap[projectData.client_id] } as any);
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUser(user);
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (profile) setCurrentProfile(profile as Profile);

        // Check if user already proposed
        const { data: proposal } = await supabase
          .from("proposals")
          .select("*")
          .eq("project_id", id)
          .eq("artisan_id", user.id)
          .maybeSingle();
        if (proposal) setExistingProposal(proposal as Proposal);
      }

      setLoading(false);
    };
    fetchData();
  }, [id]);

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !bidPrice || !deliveryDays || !coverLetter) return;
    setSubmitting(true);

    const { error } = await supabase.from("proposals").insert({
      project_id: id,
      artisan_id: currentUser.id,
      bid_price: parseFloat(bidPrice),
      delivery_days: parseInt(deliveryDays),
      cover_letter: coverLetter,
    });

    if (error) {
      alert("Failed to submit proposal: " + error.message);
      setSubmitting(false);
      return;
    }

    setSubmitted(true);
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className={`${brandStyles.market} min-h-screen bg-background text-foreground flex flex-col`}>
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <CoinLoader />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className={`${brandStyles.market} min-h-screen bg-background text-foreground flex flex-col`}>
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <p className="text-stone-600 text-sm">This job is no longer available.</p>
          <Link href="/marketplace?tab=exchange" className="text-primary text-sm underline">Back to jobs</Link>
        </div>
      </div>
    );
  }

  const client = project.client;
  const isOwnProject = currentUser?.id === project.client_id;
  const isArtisan = isProviderRole(currentProfile?.role);
  const alreadyProposed = !!existingProposal || submitted;

  return (
    <div className={`${brandStyles.market} min-h-screen bg-background text-foreground flex flex-col font-sans`}>
      <Navbar />

      <main className="app-container flex-1 w-full px-4 sm:px-6 lg:px-8 py-8">
        <BackToDiscover />
        <div className="next-step"><strong>What to do here</strong>Read what the client needs. Then send your price, how long you need, and how you will help.</div>
        <div className="flex items-center gap-2 text-sm text-stone-600 mb-6">
          <Link href="/marketplace?tab=exchange" className="hover:text-primary transition-colors">Available jobs</Link>
          <span>/</span>
          <span className="text-foreground">{project.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* LEFT: Project Brief */}
          <div className="lg:col-span-8 space-y-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="bg-primary/20 text-primary border border-primary/30 text-sm normal-case font-bold px-2 py-0.5 tracking-normal">
                  {project.category}
                </span>
                <span className={`text-sm normal-case font-bold px-2 py-0.5 border ${
                  project.status === "open"
                    ? "bg-green-500/10 text-green-600 border-green-500/20"
                    : "bg-neutral-500/10 text-stone-600 border-neutral-500/20"
                }`}>
                  {project.status}
                </span>
              </div>
              <h1 className="font-sans text-3xl font-bold leading-tight">{project.title}</h1>
            </div>

            {/* Full Description */}
            <div className="bg-card rounded-2xl border border-border p-6 space-y-3">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                Project Brief
              </span>
              <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">
                {project.description || "No description provided."}
              </p>
            </div>

            {/* Key Details */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="bg-card rounded-2xl border border-border p-5 space-y-1">
                <Wallet className="h-4 w-4 text-primary" />
                <span className="text-sm normal-case text-stone-600 font-bold block">Budget</span>
                <span className="text-lg font-bold font-sans">₦{project.budget.toLocaleString()}</span>
              </div>
              <div className="bg-card rounded-2xl border border-border p-5 space-y-1">
                <Clock className="h-4 w-4 text-primary" />
                <span className="text-sm normal-case text-stone-600 font-bold block">Deadline</span>
                <span className="text-lg font-bold font-sans">{project.deadline_days} days</span>
              </div>
              <div className="bg-card rounded-2xl border border-border p-5 space-y-1">
                <GraduationCap className="h-4 w-4 text-primary" />
                <span className="text-sm normal-case text-stone-600 font-bold block">School Limit</span>
                <span className="text-sm font-semibold">{project.school_limit}</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Sidebar */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24 space-y-6">

              {/* Client Card */}
              {client && (
                <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
                  <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                    Posted By
                  </span>
                  <div className="flex items-center gap-3">
                    {client.avatar_url ? (
                      <ResponsiveImage src={client.avatar_url} alt={client.full_name} width={96} height={96} sizes="48px" className="h-12 w-12 rounded-full object-cover border border-border" />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm normal-case">
                        {(client.company_name || client.full_name)?.substring(0, 2)}
                      </div>
                    )}
                    <div>
                      <h3 className="text-sm font-bold">{client.company_name || client.full_name}</h3>
                      <p className="text-sm text-stone-600 mt-0.5">
                        <Briefcase className="h-3 w-3 inline mr-1" />
                        Client
                      </p>
                    </div>
                  </div>
                  <Link
                    href={getStorefrontPath(client)}
                    className="block text-center border border-border hover:border-primary text-sm normal-case tracking-normal font-semibold px-4 py-2.5 transition-colors"
                  >
                    View Client Profile
                  </Link>
                  <div className="pt-2 border-t border-border flex justify-center">
                    <ReportButton targetType="project" targetId={project.id} targetLabel={project.title} />
                  </div>
                </div>
              )}

              {/* Proposal Form / Status */}
              {!currentUser ? (
                <div className="bg-card rounded-2xl border border-border p-6 space-y-3">
                  <Link
                    href="/auth/login"
                    className="block text-center bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-3 hover:bg-foreground hover:text-background transition-colors"
                  >
                    Sign In to Send my offer
                  </Link>
                </div>
              ) : isOwnProject ? (
                <div className="bg-card rounded-2xl border border-border p-6 text-center space-y-2">
                  <Briefcase className="h-6 w-6 text-primary mx-auto" />
                  <p className="text-sm text-stone-600">This is your project.</p>
                  <Link
                    href="/dashboard/client"
                    className="block text-center bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-2.5 hover:bg-foreground hover:text-background transition-colors"
                  >
                    See offers in my account
                  </Link>
                </div>
              ) : !isArtisan ? (
                <div className="bg-card rounded-2xl border border-border p-6 text-center">
                  <p className="text-sm text-stone-600">You need a service account to send an offer.</p>
                </div>
              ) : alreadyProposed ? (
                <div className="bg-green-500/5 border border-green-500/20 p-6 text-center space-y-2">
                  <CheckCircle className="h-6 w-6 text-green-500 mx-auto" />
                  <h4 className="text-sm font-bold text-green-500">Your offer has been sent</h4>
                  <p className="text-sm text-stone-600">
                    The client can now review your offer. Check your messages for a reply.
                  </p>
                </div>
              ) : project.status === "open" ? (
                <form onSubmit={handleSubmitProposal} className="bg-card rounded-2xl border border-border p-6 space-y-4">
                  <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                    Send an offer for this job
                  </span>

                  <div className="space-y-1">
                    <label className="text-sm normal-case text-stone-600 font-bold block">Your price (₦)</label>
                    <input aria-label="Your price (₦)"
                      type="text"
                      required
                      value={bidPrice}
                      onChange={(e) => setBidPrice(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="e.g. 100000"
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-sm normal-case text-stone-600 font-bold block">Delivery (Days)</label>
                    <input aria-label="Delivery (Days)"
                      type="text"
                      required
                      value={deliveryDays}
                      onChange={(e) => setDeliveryDays(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="e.g. 5"
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-sm normal-case text-stone-600 font-bold block">How will you help?</label>
                    <textarea aria-label="How will you help?"
                      required
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="Tell the client what you will do and when you can finish."
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary h-28 resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-3 hover:bg-foreground hover:text-background transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {submitting ? <CoinLoader size={14} label="Working" /> : <Send className="h-3.5 w-3.5" />}
                    {submitting ? "Submitting..." : "Send my offer"}
                  </button>
                </form>
              ) : (
                <div className="bg-card rounded-2xl border border-border p-6 text-center">
                  <p className="text-sm text-stone-600">This job is no longer accepting offers.</p>
                </div>
              )}

            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
