"use client";

import CoinLoader from "@/components/coin-loader";
import React, { useState } from "react";
import { Star, X } from "lucide-react";
import { supabase } from "@/components/supabase-client";
import type { Review } from "@/lib/types";

interface OrderReviewActionProps {
  orderId: string;
  orderTitle: string;
  revieweeId: string;
  revieweeName: string;
  currentUserId: string;
  existingReview?: Review;
  onSubmitted: () => Promise<void> | void;
}

export default function OrderReviewAction({
  orderId,
  orderTitle,
  revieweeId,
  revieweeName,
  currentUserId,
  existingReview,
  onSubmitted,
}: OrderReviewActionProps) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (existingReview) {
    return (
      <span
        title={existingReview.comment || undefined}
        className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 border border-amber-400/40 bg-amber-50 text-amber-800"
      >
        <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
        Rated {existingReview.rating}/5
      </span>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const { error: insertError } = await supabase.from("reviews").insert({
      order_id: orderId,
      reviewer_id: currentUserId,
      reviewee_id: revieweeId,
      rating,
      comment: comment.trim() || null,
    });

    if (insertError) {
      setError(insertError.message || "Could not submit your review.");
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    setOpen(false);
    setComment("");
    await onSubmitted();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className="border border-primary/40 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-bold px-3.5 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
      >
        <Star className="h-3.5 w-3.5" />
        Leave Review
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border border-border max-w-md w-full p-6 space-y-5 relative text-foreground text-left">
            <button
              type="button"
              aria-label="Close review modal"
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 text-stone-600 hover:text-primary cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary block">
                Rate completed order
              </span>
              <h3 className="font-sans text-lg font-bold mt-1">{orderTitle}</h3>
              <p className="text-xs text-stone-600 mt-0.5">
                How was your experience working with <strong>{revieweeName}</strong>?
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <span className="text-xs font-bold text-stone-600 block mb-2">
                  Your rating
                </span>
                <div className="flex items-center gap-2" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-label={`${value} star${value > 1 ? "s" : ""}`}
                      onClick={() => setRating(value)}
                      className="p-1.5 border border-border hover:border-amber-400 transition-colors cursor-pointer"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          value <= rating
                            ? "text-amber-400 fill-amber-400"
                            : "text-stone-300"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-semibold text-stone-600 ml-1">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-600 block mb-1">
                  Share honest feedback (optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Quality of work, communication, timeliness..."
                  className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary resize-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-600 bg-red-500/10 border border-red-500/20 p-2.5">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="border border-border text-xs font-semibold px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-primary text-primary-foreground text-xs font-bold px-5 py-2 hover:bg-foreground hover:text-background transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <CoinLoader size={14} label="Working" />}
                  Submit Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
