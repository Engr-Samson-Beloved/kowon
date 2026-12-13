"use client";

import CoinLoader from "@/components/coin-loader";
import React, { useState } from "react";
import { Flag, X, CheckCircle2, AlertCircle } from "lucide-react";
import { supabase } from "@/components/supabase-client";

interface ReportButtonProps {
  targetType: "profile" | "gig" | "product" | "project" | "review";
  targetId: string;
  targetLabel?: string;
}

const REPORT_REASONS = [
  "Misleading or inaccurate listing",
  "Suspicious or scam behaviour",
  "Inappropriate or prohibited content",
  "Harassment or safety concern",
  "Spam or duplicate listing",
  "Other",
];

export default function ReportButton({ targetType, targetId, targetLabel }: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Please sign in to submit a report so our moderation team can follow up.");
      setSubmitting(false);
      return;
    }

    const { error: insertError } = await supabase.from("reports").insert({
      reporter_id: user.id,
      target_type: targetType,
      target_id: targetId,
      reason,
      details: details.trim() || null,
    });

    if (insertError) {
      setError(insertError.message || "Could not submit report. Please try again.");
      setSubmitting(false);
      return;
    }

    setSubmitted(true);
    setSubmitting(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setSubmitted(false);
          setError("");
        }}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-red-600 transition-colors cursor-pointer"
      >
        <Flag className="h-3.5 w-3.5" />
        Report {targetType === "gig" ? "service" : targetType}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card border border-border max-w-md w-full p-6 space-y-5 relative text-foreground max-h-[90dvh] overflow-y-auto">
            <button
              type="button"
              aria-label="Close report dialog"
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 text-stone-600 hover:text-primary"
            >
              <X className="h-5 w-5" />
            </button>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 block">
                Trust & Safety
              </span>
              <h3 className="font-sans text-lg font-bold mt-1">
                Report {targetLabel || targetType}
              </h3>
            </div>

            {submitted ? (
              <div className="space-y-4 py-2 text-center">
                <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto" />
                <p className="text-sm text-stone-700">
                  Thank you. Your report has been logged for our moderation team to review.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="bg-primary text-primary-foreground text-sm font-bold px-5 py-2.5"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div role="alert" className="bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-600 font-semibold flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="report-reason" className="text-xs font-bold text-stone-600 block">
                    Reason
                  </label>
                  <select
                    id="report-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="report-details" className="text-xs font-bold text-stone-600 block">
                    Details (optional)
                  </label>
                  <textarea
                    id="report-details"
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Describe what happened so our team can investigate."
                    className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="border border-border text-sm font-semibold px-4 py-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-red-600 text-white text-sm font-bold px-4 py-2 hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {submitting && <CoinLoader size={14} label="Working" />}
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
