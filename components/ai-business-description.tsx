"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { supabase } from "@/components/supabase-client";

export default function AiBusinessDescription({ name, category, location, description, onApply }: {
  name: string; category: string; location: string; description: string; onApply: (draft: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function improve() {
    setBusy(true); setError(""); setDraft("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Sign in again to use AI writing.");
      const res = await fetch("/api/ai/describe-business", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ name, category, location, description }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not improve your description.");
      setDraft(data.draft);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not improve your description."); }
    finally { setBusy(false); }
  }

  return <div className="mt-2 space-y-3">
    <button type="button" onClick={improve} disabled={busy || !description.trim()} className="inline-flex items-center gap-2 min-h-11 text-sm font-semibold text-primary disabled:opacity-50"><Sparkles size={16}/>{busy ? "Improving your words…" : "Improve with AI"}</button>
    <p className="text-sm text-stone-600">Optional. Write a few words yourself first, then review the suggestion before using it.</p>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {draft && <div className="border border-border bg-background p-4 space-y-3"><label className="block text-sm font-semibold" htmlFor="business-ai-draft">Suggested description</label><textarea id="business-ai-draft" value={draft} onChange={e => setDraft(e.target.value.slice(0, 500))} rows={4} className="w-full border border-border bg-card p-3 text-base"/><div className="flex gap-4"><button type="button" className="button-primary" onClick={() => { onApply(draft); setDraft(""); }}>Use these words</button><button type="button" className="text-sm underline" onClick={() => setDraft("")}>Keep my original</button></div></div>}
  </div>;
}
