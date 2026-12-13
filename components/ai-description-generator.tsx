"use client";

import CoinLoader from "@/components/coin-loader";
import React, { useState } from "react";
import { Sparkles, RotateCcw } from "lucide-react";
import { supabase } from "@/components/supabase-client";
import { sourceToDataUrl } from "@/lib/photo-enhancer";

type Tone = "professional" | "warm" | "concise";

interface AiDescriptionGeneratorProps {
  title: string;
  category: string;
  variants?: string;
  deliveryMode?: string;
  imageSource?: File | string | null;
  currentDescription: string;
  onApplyDescription: (text: string) => void;
}

export default function AiDescriptionGenerator({
  title,
  category,
  variants,
  deliveryMode,
  imageSource,
  currentDescription,
  onApplyDescription,
}: AiDescriptionGeneratorProps) {
  const [tone, setTone] = useState<Tone>("professional");
  const [notes, setNotes] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previousText, setPreviousText] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleGenerate = async () => {
    setErrorMsg("");
    setStatusMsg("");

    if (!title.trim() && !imageSource) {
      setErrorMsg("Enter a product name or add a photo first.");
      return;
    }

    setBusy(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setErrorMsg("Please sign in again to generate descriptions.");
        setBusy(false);
        return;
      }

      let imageDataUrl: string | null = null;
      if (imageSource) {
        try {
          imageDataUrl = await sourceToDataUrl(imageSource);
        } catch {
          imageDataUrl = null;
        }
      }

      const res = await fetch("/api/ai/describe-product", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          title,
          category,
          variants,
          deliveryMode,
          tone,
          notes,
          imageDataUrl,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || "Could not generate description.");
      }

      setPreviousText(currentDescription);
      onApplyDescription(payload.description);

      if (payload.provider === "gemini") {
        setStatusMsg("Generated with Gemini AI");
      } else if (payload.provider === "openai") {
        setStatusMsg("Generated with OpenAI");
      } else {
        setStatusMsg(payload.notice || "Generated draft — review and customize before saving.");
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Could not generate description.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 border border-primary/40 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-bold px-3 py-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {busy ? <CoinLoader size={14} label="Working" /> : <Sparkles className="h-3.5 w-3.5" />}
            {busy ? "Writing description…" : "Generate with AI"}
          </button>

          <button
            type="button"
            onClick={() => setShowOptions((v) => !v)}
            className="text-xs font-semibold text-stone-600 hover:text-primary underline cursor-pointer"
          >
            {showOptions ? "Hide AI options" : "Tone & notes"}
          </button>

          {previousText !== null && (
            <button
              type="button"
              onClick={() => {
                onApplyDescription(previousText);
                setPreviousText(null);
                setStatusMsg("");
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Undo
            </button>
          )}
        </div>
      </div>

      {showOptions && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-background border border-border p-3">
          <div>
            <label className="text-[11px] font-bold text-stone-600 block mb-1">Writing tone</label>
            <select
              aria-label="AI Writing Tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as Tone)}
              className="w-full bg-card border border-border text-xs p-2"
            >
              <option value="professional">Professional</option>
              <option value="warm">Warm & Conversational</option>
              <option value="concise">Short & Crisp</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-stone-600 block mb-1">
              Key details to highlight (optional)
            </label>
            <input
              aria-label="AI Key Highlights"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. 100% cowhide leather, waterproof lining, ready in 24h"
              className="w-full bg-card border border-border text-xs p-2"
            />
          </div>
        </div>
      )}

      {statusMsg && <p className="text-xs text-stone-600">{statusMsg}</p>}
      {errorMsg && (
        <p role="alert" className="text-xs text-red-600">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
