"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

interface ShareListingButtonProps {
  href: string;
  title: string;
  label?: string;
  className?: string;
}

export default function ShareListingButton({ href, title, label = "Share", className = "" }: ShareListingButtonProps) {
  const [copied, setCopied] = useState(false);

  const shareListing = async () => {
    const url = new URL(href, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `Take a look at ${title} on KÒ WÓN`, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button type="button" onClick={() => void shareListing()} className={className} aria-label={`${copied ? "Copied link for" : "Share"} ${title}`}>
      {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
      <span>{copied ? "Link copied" : label}</span>
    </button>
  );
}
