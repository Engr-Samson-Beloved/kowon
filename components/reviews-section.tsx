"use client";

import React from "react";
import { Star } from "lucide-react";
import ReportButton from "@/components/report-button";
import type { Profile, Review } from "@/lib/types";

export interface ReviewWithReviewer extends Omit<Review, "reviewer"> {
  reviewer?: Pick<Profile, "id" | "full_name" | "company_name" | "avatar_url">;
}

export function renderRatingStars(rating: number) {
  return Array.from({ length: 5 }, (_, i) => (
    <Star
      key={i}
      className={`h-3.5 w-3.5 ${
        i < Math.round(rating) ? "text-amber-400 fill-amber-400" : "text-stone-300"
      }`}
    />
  ));
}

export default function ReviewsSection({
  title = "Customer Reviews",
  reviews,
  emptyText = "No customer reviews yet.",
  allowReport = true,
}: {
  title?: string;
  reviews: ReviewWithReviewer[];
  emptyText?: string;
  allowReport?: boolean;
}) {
  return (
    <div className="space-y-4">
      <h2 className="font-sans text-xl font-bold">
        {title} ({reviews.length})
      </h2>

      {reviews.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-8 text-center">
          <p className="text-sm text-stone-600">{emptyText}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            const reviewerName =
              review.reviewer?.company_name || review.reviewer?.full_name || "KÓ WON member";
            return (
              <div
                key={review.id}
                className="bg-card rounded-2xl border border-border hover:bg-stone-50 p-5 space-y-2 transition-all duration-300"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold uppercase shrink-0">
                      {reviewerName.substring(0, 2)}
                    </div>
                    <div>
                      <span className="text-sm font-semibold">{reviewerName}</span>
                      <div className="flex items-center gap-0.5 mt-0.5">
                        {renderRatingStars(review.rating)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-stone-500">
                      {new Date(review.created_at).toLocaleDateString("en-NG", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    {allowReport && (
                      <ReportButton
                        targetType="review"
                        targetId={review.id}
                        targetLabel={`Review by ${reviewerName}`}
                      />
                    )}
                  </div>
                </div>
                {review.comment && (
                  <p className="text-sm text-stone-700 leading-relaxed pl-10">
                    &quot;{review.comment}&quot;
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
