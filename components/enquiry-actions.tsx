"use client";

import React, { useEffect, useState } from "react";
import { MessageSquare, PhoneCall, X, CheckCircle2, AlertCircle, ExternalLink, Loader2 } from "lucide-react";
import { supabase } from "@/components/supabase-client";
import { formatWhatsAppUrl } from "@/lib/auth-helpers";

interface EnquiryActionsProps {
  recipientId: string;
  recipientName: string;
  listingType: "profile" | "service" | "product";
  listingId?: string | null;
  listingTitle?: string | null;
  whatsappNumber?: string | null;
  whatsappEnabled?: boolean;
}

export default function EnquiryActions({
  recipientId,
  recipientName,
  listingType,
  listingId = null,
  listingTitle = null,
  whatsappNumber = null,
  whatsappEnabled = false,
}: EnquiryActionsProps) {
  const [open, setOpen] = useState(false);
  const [whatsappConfirmOpen, setWhatsappConfirmOpen] = useState(false);
  const [senderId, setSenderId] = useState<string | null>(null);
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setSenderId(data.user.id);
        setSenderName(data.user.user_metadata?.full_name || data.user.user_metadata?.name || "");
        setSenderEmail(data.user.email || "");
      }
    });
  }, []);

  const whatsappUrl =
    whatsappEnabled && whatsappNumber
      ? formatWhatsAppUrl(
          whatsappNumber,
          `Hello ${recipientName}, I found you on KÓ WON${listingTitle ? ` regarding "${listingTitle}"` : ""}.`
        )
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !message.trim()) return;
    if (!senderEmail.trim() && !senderPhone.trim()) {
      setError("Please share an email address or phone number so they can reply.");
      return;
    }

    setSubmitting(true);
    setError("");

    const { error: insertError } = await supabase.from("enquiries").insert({
      sender_id: senderId,
      recipient_id: recipientId,
      sender_name: senderName.trim(),
      sender_email: senderEmail.trim() || null,
      sender_phone: senderPhone.trim() || null,
      listing_type: listingType,
      listing_id: listingId,
      listing_title: listingTitle,
      message: message.trim(),
      preferred_channel: "in_app",
    });

    if (insertError) {
      setError(insertError.message || "Could not send enquiry. Please try again.");
      setSubmitting(false);
      return;
    }

    setSent(true);
    setMessage("");
    setSubmitting(false);
  };

  return (
    <>
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setSent(false);
            setError("");
          }}
          className="w-full border border-border hover:border-primary bg-background text-foreground text-sm font-bold px-4 py-2.5 transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <MessageSquare className="h-4 w-4 text-primary" />
          Send Direct Enquiry
        </button>

        {whatsappUrl && (
          <button
            type="button"
            onClick={() => setWhatsappConfirmOpen(true)}
            className="w-full border border-green-600/30 bg-green-600/10 text-green-800 hover:bg-green-600 hover:text-white text-sm font-bold px-4 py-2.5 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <PhoneCall className="h-4 w-4" />
            Contact on WhatsApp
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Direct Enquiry Modal */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card border border-border max-w-md w-full p-6 space-y-5 relative text-foreground max-h-[90dvh] overflow-y-auto">
            <button
              type="button"
              aria-label="Close enquiry dialog"
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 text-stone-600 hover:text-primary"
            >
              <X className="h-5 w-5" />
            </button>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary block">
                Direct Enquiry
              </span>
              <h3 className="font-sans text-lg font-bold mt-1">
                Message {recipientName}
              </h3>
              {listingTitle && (
                <p className="text-xs text-stone-600 mt-0.5">About: {listingTitle}</p>
              )}
            </div>

            {sent ? (
              <div className="space-y-4 py-2 text-center">
                <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto" />
                <p className="text-sm text-stone-700">
                  Your enquiry has been sent to <strong>{recipientName}</strong>.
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
                  <label htmlFor="enq-name" className="text-xs font-bold text-stone-600 block">
                    Your Name *
                  </label>
                  <input
                    id="enq-name"
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g. Tunde Bakare"
                    className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="enq-email" className="text-xs font-bold text-stone-600 block">
                      Email
                    </label>
                    <input
                      id="enq-email"
                      type="email"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="enq-phone" className="text-xs font-bold text-stone-600 block">
                      Phone / WhatsApp
                    </label>
                    <input
                      id="enq-phone"
                      type="tel"
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="enq-msg" className="text-xs font-bold text-stone-600 block">
                    What do you need? *
                  </label>
                  <textarea
                    id="enq-msg"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share timing, budget, location, or any questions."
                    className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary resize-none"
                  />
                </div>

                <p className="text-xs text-stone-500">
                  By sending this enquiry, you consent to sharing your contact details above with {recipientName}.
                </p>

                <div className="flex justify-end gap-2">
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
                    className="bg-primary text-primary-foreground text-sm font-bold px-5 py-2 hover:bg-foreground hover:text-background transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Send Enquiry
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* WhatsApp Handoff Notice */}
      {whatsappConfirmOpen && whatsappUrl && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card rounded-2xl border border-border max-w-md w-full p-6 space-y-4 relative text-foreground">
            <button
              type="button"
              aria-label="Close WhatsApp dialog"
              onClick={() => setWhatsappConfirmOpen(false)}
              className="absolute top-4 right-4 text-stone-600 hover:text-primary"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-sans text-lg font-bold">Continue on WhatsApp</h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              You’re leaving KÓ WON to chat directly with <strong>{recipientName}</strong> on WhatsApp. Agree clearly on price, delivery, and timing before making any payment.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWhatsappConfirmOpen(false)}
                className="border border-border text-sm font-semibold px-4 py-2"
              >
                Stay here
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setWhatsappConfirmOpen(false)}
                className="bg-green-700 text-white text-sm font-bold px-5 py-2.5 hover:bg-green-800 transition-colors inline-flex items-center gap-2"
              >
                Open WhatsApp
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
