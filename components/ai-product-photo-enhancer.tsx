"use client";

import React, { useState } from "react";
import { Sparkles, X, Check, Loader2, SlidersHorizontal } from "lucide-react";
import { supabase } from "@/components/supabase-client";
import {
  dataUrlToFile,
  enhanceProductPhotoLocally,
  sourceToDataUrl,
  type PhotoEnhancePreset,
} from "@/lib/photo-enhancer";

interface AiProductPhotoEnhancerProps {
  imageSource: File | string | null;
  onApply: (result: { file: File; dataUrl: string }) => Promise<void> | void;
}

const PRESETS: Array<{ id: PhotoEnhancePreset; label: string; hint: string }> = [
  { id: "studio_crisp", label: "Clean Studio", hint: "Balanced white light + sharp details" },
  { id: "warm_natural", label: "Warm Daylight", hint: "Warm tones + rich product colours" },
  { id: "bright_catalog", label: "Bright Catalog", hint: "Lifted exposure for dark photos" },
];

export default function AiProductPhotoEnhancer({
  imageSource,
  onApply,
}: AiProductPhotoEnhancerProps) {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<PhotoEnhancePreset>("studio_crisp");
  const [promptNote, setPromptNote] = useState("");
  const [originalUrl, setOriginalUrl] = useState("");
  const [enhancedUrl, setEnhancedUrl] = useState("");
  const [providerLabel, setProviderLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const runEnhancement = async (selectedPreset: PhotoEnhancePreset) => {
    if (!imageSource) return;
    setBusy(true);
    setErrorMsg("");

    try {
      const sourceUrl = await sourceToDataUrl(imageSource);
      setOriginalUrl(sourceUrl);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Please sign in again to enhance product photos.");
      }

      let cloudImageUrl: string | null = null;
      let providerText = "Enhanced with Studio Light & Clarity engine";

      try {
        const res = await fetch("/api/ai/enhance-photo", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            imageDataUrl: sourceUrl,
            preset: selectedPreset,
            promptNote,
          }),
        });
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.error || "Enhancement request failed.");
        }
        if (payload.enhancedDataUrl) {
          cloudImageUrl = payload.enhancedDataUrl;
          providerText =
            payload.provider === "openai"
              ? "Enhanced with OpenAI Image Studio"
              : "Enhanced with Gemini Image Studio";
        } else if (payload.notice) {
          providerText = payload.notice;
        }
      } catch (apiErr) {
        if (apiErr instanceof Error && apiErr.message.includes("sign in")) {
          throw apiErr;
        }
      }

      if (cloudImageUrl) {
        setEnhancedUrl(cloudImageUrl);
      } else {
        const localUrl = await enhanceProductPhotoLocally(sourceUrl, selectedPreset);
        setEnhancedUrl(localUrl);
      }
      setProviderLabel(providerText);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not process this image URL (try uploading the photo file directly first)."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleOpen = () => {
    if (!imageSource) return;
    setOpen(true);
    setEnhancedUrl("");
    setErrorMsg("");
    void runEnhancement(preset);
  };

  const handleApprove = async () => {
    if (!enhancedUrl) return;
    setApplying(true);
    try {
      const file = await dataUrlToFile(enhancedUrl, "kowon-enhanced");
      await onApply({ file, dataUrl: enhancedUrl });
      setOpen(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save enhanced photo.");
    } finally {
      setApplying(false);
    }
  };

  if (!imageSource) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-1.5 border border-primary/40 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-bold px-3 py-1.5 transition-colors cursor-pointer"
      >
        <Sparkles className="h-3.5 w-3.5" />
        Enhance Photo with AI
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border border-border max-w-2xl w-full p-6 space-y-5 relative text-foreground max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              aria-label="Close photo enhancer"
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 text-stone-600 hover:text-primary cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                AI Photo Studio · Owner Preview
              </span>
              <h3 className="font-sans text-lg font-bold mt-1">
                Review Enhanced Product Photo
              </h3>
              <p className="text-xs text-stone-600 mt-0.5">
                Compare the before and after preview. Nothing replaces your listing photo until you approve it.
              </p>
            </div>

            {/* Presets */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setPreset(p.id);
                    void runEnhancement(p.id);
                  }}
                  className={`text-left p-2.5 border transition-colors cursor-pointer ${
                    preset === p.id
                      ? "border-primary bg-primary/10"
                      : "border-border bg-background hover:border-primary/50"
                  }`}
                >
                  <span className="text-xs font-bold block">{p.label}</span>
                  <span className="text-[11px] text-stone-600">{p.hint}</span>
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                aria-label="Optional AI lighting or background note"
                type="text"
                value={promptNote}
                onChange={(e) => setPromptNote(e.target.value)}
                placeholder="Optional note for cloud AI (e.g. clean white background, brighten shadows)"
                className="flex-1 bg-background border border-border text-xs p-2.5"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void runEnhancement(preset)}
                className="border border-border text-xs font-bold px-3.5 hover:border-primary cursor-pointer"
              >
                Re-run
              </button>
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs text-red-600 bg-red-500/10 border border-red-500/20 p-3">
                {errorMsg}
              </p>
            )}

            {/* Side-by-side comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-stone-600 block">Before (Original)</span>
                <div className="aspect-square bg-stone-100 border border-border overflow-hidden flex items-center justify-center">
                  {originalUrl ? (
                    <img src={originalUrl} alt="Original product" className="w-full h-full object-contain" />
                  ) : (
                    <Loader2 className="h-5 w-5 animate-spin text-stone-400" />
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-primary block">After (Enhanced)</span>
                <div className="aspect-square bg-stone-100 border border-primary/40 overflow-hidden flex items-center justify-center relative">
                  {busy ? (
                    <div className="flex flex-col items-center gap-2 text-xs text-stone-600">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      Enhancing photo…
                    </div>
                  ) : enhancedUrl ? (
                    <img src={enhancedUrl} alt="Enhanced product" className="w-full h-full object-contain" />
                  ) : null}
                </div>
              </div>
            </div>

            {providerLabel && <p className="text-xs text-stone-600">{providerLabel}</p>}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                disabled={applying}
                onClick={() => setOpen(false)}
                className="border border-border text-xs font-semibold px-4 py-2 cursor-pointer"
              >
                Keep Original
              </button>
              <button
                type="button"
                disabled={busy || applying || !enhancedUrl}
                onClick={handleApprove}
                className="bg-primary text-primary-foreground text-xs font-bold px-5 py-2 hover:bg-foreground hover:text-background transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {applying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                {applying ? "Applying…" : "Use Enhanced Photo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
