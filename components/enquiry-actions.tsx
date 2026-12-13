"use client";

import CoinLoader from "@/components/coin-loader";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  PhoneCall,
  Calendar,
  X,
  CheckCircle2,
  AlertCircle,
  ExternalLink,

} from "lucide-react";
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
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [whatsappConfirmOpen, setWhatsappConfirmOpen] = useState(false);
  const [senderId, setSenderId] = useState<string | null>(null);
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  // Booking state
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("10:00 AM");
  const [bookingMode, setBookingMode] = useState<"online" | "in_person" | "home_service">("in_person");
  const [bookingArea, setBookingArea] = useState("");
  const [bookingNotes, setBookingNotes] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingSent, setBookingSent] = useState(false);
  const [bookingError, setBookingError] = useState("");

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
          `Hello ${recipientName}, I found you on KÒ WÓN${listingTitle ? ` regarding "${listingTitle}"` : ""}.`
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

  const handleOpenBooking = () => {
    if (!senderId) {
      const next = typeof window !== "undefined" ? window.location.pathname : "/marketplace";
      router.push(`/auth/login?redirect=${encodeURIComponent(next)}`);
      return;
    }
    setBookingSent(false);
    setBookingError("");
    setBookingOpen(true);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderId || !bookingDate || !bookingTime.trim() || !senderName.trim()) return;

    setBookingSubmitting(true);
    setBookingError("");

    const { error: insertError } = await supabase.from("bookings").insert({
      customer_id: senderId,
      provider_id: recipientId,
      gig_id: listingType === "service" ? listingId : null,
      product_id: listingType === "product" ? listingId : null,
      listing_title: listingTitle || `Booking with ${recipientName}`,
      customer_name: senderName.trim(),
      customer_phone: senderPhone.trim() || null,
      delivery_mode: bookingMode,
      requested_date: bookingDate,
      requested_time: bookingTime.trim(),
      location_area: bookingArea.trim() || null,
      notes: bookingNotes.trim() || null,
    });

    if (insertError) {
      setBookingError(insertError.message || "Could not submit booking request.");
      setBookingSubmitting(false);
      return;
    }

    setBookingSent(true);
    setBookingNotes("");
    setBookingSubmitting(false);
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

        {listingType !== "product" && senderId !== recipientId && (
          <button
            type="button"
            onClick={handleOpenBooking}
            className="w-full border border-primary/40 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-sm font-bold px-4 py-2.5 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Calendar className="h-4 w-4" />
            Request Appointment / Booking
          </button>
        )}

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
                    {submitting && <CoinLoader size={14} label="Working" />}
                    Send Enquiry
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Booking Request Modal */}
      {bookingOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border border-border max-w-md w-full p-6 space-y-5 relative text-foreground max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              aria-label="Close booking dialog"
              onClick={() => setBookingOpen(false)}
              className="absolute top-4 right-4 text-stone-600 hover:text-primary"
            >
              <X className="h-5 w-5" />
            </button>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary block">
                Appointment Request
              </span>
              <h3 className="font-sans text-lg font-bold mt-1">
                Book {recipientName}
              </h3>
              {listingTitle && (
                <p className="text-xs text-stone-600 mt-0.5">Service: {listingTitle}</p>
              )}
            </div>

            {bookingSent ? (
              <div className="space-y-4 py-2 text-center">
                <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto" />
                <p className="text-sm text-stone-700">
                  Booking request sent to <strong>{recipientName}</strong>. You can track acceptance, reschedule requests, or cancel from your dashboard.
                </p>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingOpen(false)}
                    className="border border-border text-sm font-semibold px-4 py-2"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBookingOpen(false);
                      router.push("/dashboard/client");
                    }}
                    className="bg-primary text-primary-foreground text-sm font-bold px-5 py-2"
                  >
                    View My Bookings
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitBooking} className="space-y-4">
                {bookingError && (
                  <div role="alert" className="bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-600 font-semibold flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{bookingError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="bk-date" className="text-xs font-bold text-stone-600 block">
                      Preferred Date *
                    </label>
                    <input
                      id="bk-date"
                      type="date"
                      required
                      min={new Date().toISOString().split("T")[0]}
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="bk-time" className="text-xs font-bold text-stone-600 block">
                      Preferred Time *
                    </label>
                    <input
                      id="bk-time"
                      type="text"
                      required
                      value={bookingTime}
                      onChange={(e) => setBookingTime(e.target.value)}
                      placeholder="e.g. 11:00 AM"
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="bk-mode" className="text-xs font-bold text-stone-600 block">
                      Service Mode
                    </label>
                    <select
                      id="bk-mode"
                      value={bookingMode}
                      onChange={(e) => setBookingMode(e.target.value as "online" | "in_person" | "home_service")}
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                    >
                      <option value="in_person">In-person / Walk-in</option>
                      <option value="home_service">Home service</option>
                      <option value="online">Online / Remote</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="bk-phone" className="text-xs font-bold text-stone-600 block">
                      Your Phone
                    </label>
                    <input
                      id="bk-phone"
                      type="tel"
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {bookingMode !== "online" && (
                  <div className="space-y-1">
                    <label htmlFor="bk-area" className="text-xs font-bold text-stone-600 block">
                      Town / Area
                    </label>
                    <input
                      id="bk-area"
                      type="text"
                      value={bookingArea}
                      onChange={(e) => setBookingArea(e.target.value)}
                      placeholder="e.g. Ikeja, Lagos (avoid private street address until confirmed)"
                      className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="bk-notes" className="text-xs font-bold text-stone-600 block">
                    Appointment Notes
                  </label>
                  <textarea
                    id="bk-notes"
                    rows={3}
                    value={bookingNotes}
                    onChange={(e) => setBookingNotes(e.target.value)}
                    placeholder="What should they prepare or know ahead of time?"
                    className="w-full bg-background border border-border text-sm p-2.5 outline-none focus:border-primary resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingOpen(false)}
                    className="border border-border text-sm font-semibold px-4 py-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bookingSubmitting}
                    className="bg-primary text-primary-foreground text-sm font-bold px-5 py-2 hover:bg-foreground hover:text-background transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {bookingSubmitting && <CoinLoader size={14} label="Working" />}
                    Request Booking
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
              You’re leaving KÒ WÓN to chat directly with <strong>{recipientName}</strong> on WhatsApp. Agree clearly on price, delivery, and timing before making any payment.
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
