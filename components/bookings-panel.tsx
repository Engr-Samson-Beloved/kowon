"use client";

import React, { useState } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Copy,
  Check,
  Printer,
} from "lucide-react";
import { supabase } from "@/components/supabase-client";
import type { ReceiptData } from "@/components/receipt-modal";
import { DELIVERY_MODE_LABELS } from "@/lib/types";
import type { Booking } from "@/lib/types";

interface BookingsPanelProps {
  mode: "provider" | "customer";
  bookings: Booking[];
  onRefresh: () => Promise<void> | void;
  onOpenReceipt?: (receipt: ReceiptData) => void;
}

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-700 border-amber-500/20",
  accepted: "bg-green-500/10 text-green-700 border-green-500/20",
  rescheduled: "bg-blue-500/10 text-blue-700 border-blue-500/20",
  in_progress: "bg-primary/10 text-primary border-primary/20",
  completed: "bg-green-600/15 text-green-800 border-green-600/30",
  declined: "bg-red-500/10 text-red-600 border-red-500/20",
  cancelled: "bg-stone-200 text-stone-600 border-stone-300",
};

export default function BookingsPanel({
  mode,
  bookings,
  onRefresh,
  onOpenReceipt,
}: BookingsPanelProps) {
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [providerNote, setProviderNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const updateBooking = async (bookingId: string, patch: Record<string, unknown>) => {
    setBusyId(bookingId);
    const { error } = await supabase.from("bookings").update(patch).eq("id", bookingId);
    if (error) {
      alert(error.message || "Could not update booking.");
    } else {
      setRescheduleId(null);
      setProviderNote("");
      await onRefresh();
    }
    setBusyId(null);
  };

  const handleProposeReschedule = async (e: React.FormEvent, bookingId: string) => {
    e.preventDefault();
    if (!newDate || !newTime.trim()) return;
    await updateBooking(bookingId, {
      status: "rescheduled",
      proposed_date: newDate,
      proposed_time: newTime.trim(),
      provider_note: providerNote.trim() || null,
    });
  };

  const handleCopySafetyCard = async (b: Booking) => {
    const providerName = b.provider?.company_name || b.provider?.full_name || "Provider";
    const summary = [
      `KÓ WON Booking Safety Summary`,
      `Service: ${b.listing_title}`,
      `With: ${providerName}`,
      `When: ${b.requested_date} at ${b.requested_time}`,
      `Mode: ${DELIVERY_MODE_LABELS[b.delivery_mode]}`,
      b.location_area ? `Area: ${b.location_area}` : null,
    ]
      .filter(Boolean)
      .join(" | ");

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedId(b.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      alert(summary);
    }
  };

  if (bookings.length === 0) {
    return (
      <div className="bg-card rounded-2xl border border-border p-8 text-center">
        <Calendar className="h-7 w-7 text-stone-400 mx-auto mb-2" />
        <p className="text-sm text-stone-600">
          {mode === "provider"
            ? "No booking requests yet. Customers can request appointments from your service and storefront pages."
            : "No bookings yet. Open any service or business storefront to schedule an appointment."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((b) => {
        const otherName =
          mode === "provider"
            ? b.customer?.company_name || b.customer?.full_name || b.customer_name
            : b.provider?.company_name || b.provider?.full_name || "Service provider";
        const isBusy = busyId === b.id;

        return (
          <div key={b.id} className="bg-card rounded-2xl border border-border p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs font-bold px-2 py-0.5 border capitalize ${STATUS_BADGE[b.status] || ""}`}>
                    {b.status.replace("_", " ")}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 border border-border bg-background text-stone-600">
                    {DELIVERY_MODE_LABELS[b.delivery_mode]}
                  </span>
                  {b.arrival_confirmed_at && (
                    <span className="text-xs font-bold px-2 py-0.5 bg-green-500/10 text-green-700 border border-green-500/20 inline-flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" />
                      Arrival confirmed
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold">{b.listing_title}</h4>
                <p className="text-xs text-stone-600">
                  {mode === "provider" ? "Customer" : "Provider"}: <strong>{otherName}</strong>
                  {mode === "provider" && b.customer_phone ? ` · ${b.customer_phone}` : ""}
                </p>
              </div>

              <div className="text-xs text-stone-600 space-y-1 text-left sm:text-right">
                <div className="flex sm:justify-end items-center gap-1 font-semibold text-foreground">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  {b.requested_date}
                  <Clock className="h-3.5 w-3.5 text-primary ml-1" />
                  {b.requested_time}
                </div>
                {b.location_area && (
                  <div className="flex sm:justify-end items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {b.location_area}
                  </div>
                )}
              </div>
            </div>

            {b.status === "rescheduled" && b.proposed_date && (
              <div className="bg-blue-500/10 border border-blue-500/20 p-3 text-xs text-blue-900 space-y-1">
                <strong>Proposed new schedule:</strong> {b.proposed_date} at {b.proposed_time}
                {b.provider_note && <p className="text-blue-800">{b.provider_note}</p>}
              </div>
            )}

            {b.notes && (
              <p className="text-xs text-stone-700 bg-background border border-border p-3">
                {b.notes}
              </p>
            )}

            {/* Reschedule inline form */}
            {rescheduleId === b.id && mode === "provider" && (
              <form
                onSubmit={(e) => handleProposeReschedule(e, b.id)}
                className="bg-background border border-border p-4 space-y-3"
              >
                <span className="text-xs font-bold block text-stone-700">
                  Suggest another date and time
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    aria-label="Proposed Date"
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="bg-card border border-border text-xs p-2"
                  />
                  <input
                    aria-label="Proposed Time"
                    type="text"
                    required
                    placeholder="e.g. 2:00 PM"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="bg-card border border-border text-xs p-2"
                  />
                </div>
                <input
                  aria-label="Reschedule Note"
                  type="text"
                  placeholder="Optional note for the customer"
                  value={providerNote}
                  onChange={(e) => setProviderNote(e.target.value)}
                  className="w-full bg-card border border-border text-xs p-2"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRescheduleId(null)}
                    className="border border-border text-xs px-3 py-1.5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="bg-primary text-primary-foreground text-xs font-bold px-3.5 py-1.5"
                  >
                    Send New Time
                  </button>
                </div>
              </form>
            )}

            {/* Action bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border text-xs">
              <div className="flex flex-wrap gap-2">
                {mode === "provider" && b.status === "pending" && (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateBooking(b.id, { status: "accepted" })}
                      className="bg-green-700 text-white font-bold px-3 py-1.5 hover:bg-green-800 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setRescheduleId(b.id);
                        setNewDate(b.requested_date);
                        setNewTime(b.requested_time);
                      }}
                      className="border border-border font-semibold px-3 py-1.5 hover:border-primary inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateBooking(b.id, { status: "declined" })}
                      className="border border-border text-red-600 font-semibold px-3 py-1.5 hover:border-red-500 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Decline
                    </button>
                  </>
                )}

                {mode === "provider" && b.status === "accepted" && (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        updateBooking(b.id, {
                          status: "in_progress",
                          arrival_confirmed_at: b.arrival_confirmed_at || new Date().toISOString(),
                        })
                      }
                      className="bg-primary text-primary-foreground font-bold px-3 py-1.5 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> Start / Confirm Arrival
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateBooking(b.id, { status: "completed" })}
                      className="border border-green-700 text-green-700 font-bold px-3 py-1.5 hover:bg-green-50 cursor-pointer"
                    >
                      Mark Completed
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setRescheduleId(b.id);
                        setNewDate(b.requested_date);
                        setNewTime(b.requested_time);
                      }}
                      className="border border-border font-semibold px-3 py-1.5 hover:border-primary cursor-pointer"
                    >
                      Reschedule
                    </button>
                  </>
                )}

                {mode === "provider" && b.status === "in_progress" && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => updateBooking(b.id, { status: "completed" })}
                    className="bg-green-700 text-white font-bold px-3 py-1.5 hover:bg-green-800 cursor-pointer"
                  >
                    Mark Completed
                  </button>
                )}

                {mode === "customer" && b.status === "rescheduled" && b.proposed_date && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      updateBooking(b.id, {
                        status: "accepted",
                        requested_date: b.proposed_date,
                        requested_time: b.proposed_time,
                        proposed_date: null,
                        proposed_time: null,
                      })
                    }
                    className="bg-primary text-primary-foreground font-bold px-3 py-1.5 cursor-pointer"
                  >
                    Accept New Time
                  </button>
                )}

                {mode === "customer" &&
                  (b.status === "accepted" || b.status === "in_progress") &&
                  b.delivery_mode !== "online" &&
                  !b.arrival_confirmed_at && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        updateBooking(b.id, {
                          arrival_confirmed_at: new Date().toISOString(),
                        })
                      }
                      className="border border-green-700 text-green-700 font-bold px-3 py-1.5 hover:bg-green-50 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> Confirm Safe Arrival
                    </button>
                  )}

                {mode === "customer" &&
                  (b.status === "accepted" || b.status === "in_progress") && (
                    <button
                      type="button"
                      onClick={() => handleCopySafetyCard(b)}
                      className="border border-border font-semibold px-3 py-1.5 hover:border-primary inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === b.id ? (
                        <Check className="h-3.5 w-3.5 text-green-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedId === b.id ? "Copied" : "Share Safety Info"}
                    </button>
                  )}

                {(b.status === "pending" || b.status === "accepted" || b.status === "rescheduled") && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => updateBooking(b.id, { status: "cancelled" })}
                    className="border border-border text-stone-600 font-semibold px-3 py-1.5 hover:border-red-500 hover:text-red-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {onOpenReceipt && (b.status === "accepted" || b.status === "completed") && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenReceipt({
                      reference: `BK-${b.id.slice(0, 8).toUpperCase()}`,
                      kind: "Booking",
                      title: b.listing_title,
                      providerName:
                        b.provider?.company_name || b.provider?.full_name || "Provider",
                      customerName:
                        b.customer?.company_name || b.customer?.full_name || b.customer_name,
                      statusLabel: b.status.replace("_", " "),
                      dateLabel: `${b.requested_date} · ${b.requested_time}`,
                      details: b.location_area
                        ? `${DELIVERY_MODE_LABELS[b.delivery_mode]} (${b.location_area})`
                        : DELIVERY_MODE_LABELS[b.delivery_mode],
                    })
                  }
                  className="text-primary font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Receipt
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
