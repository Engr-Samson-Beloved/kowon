"use client";

import React from "react";
import { Printer, X, CheckCircle2 } from "lucide-react";

export interface ReceiptData {
  reference: string;
  kind: "Order" | "Booking";
  title: string;
  providerName: string;
  customerName: string;
  statusLabel: string;
  dateLabel: string;
  amountLabel?: string;
  details?: string | null;
}

export default function ReceiptModal({
  receipt,
  onClose,
}: {
  receipt: ReceiptData | null;
  onClose: () => void;
}) {
  if (!receipt) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 print:bg-white print:p-0">
      <div className="bg-card rounded-2xl border border-border max-w-md w-full p-6 space-y-5 relative text-foreground print:border-0 print:rounded-none print:shadow-none">
        <button
          type="button"
          aria-label="Close receipt"
          onClick={onClose}
          className="absolute top-4 right-4 text-stone-600 hover:text-primary print:hidden cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="border-b border-border pb-4">
          <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
            <CheckCircle2 className="h-4 w-4" />
            KÓ WON {receipt.kind} Receipt
          </div>
          <h3 className="font-sans text-xl font-bold mt-2">{receipt.title}</h3>
          <p className="text-xs text-stone-500 mt-1">Ref: {receipt.reference}</p>
        </div>

        <dl className="space-y-2.5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-stone-500">Provider</dt>
            <dd className="font-semibold text-right">{receipt.providerName}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-stone-500">Customer</dt>
            <dd className="font-semibold text-right">{receipt.customerName}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-stone-500">Date</dt>
            <dd className="font-semibold text-right">{receipt.dateLabel}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-stone-500">Status</dt>
            <dd className="font-semibold text-right capitalize">{receipt.statusLabel}</dd>
          </div>
          {receipt.amountLabel && (
            <div className="flex justify-between gap-4 pt-2 border-t border-border">
              <dt className="text-stone-600 font-bold">Total Amount</dt>
              <dd className="font-bold text-primary text-base">{receipt.amountLabel}</dd>
            </div>
          )}
        </dl>

        {receipt.details && (
          <div className="bg-background border border-border p-3 text-xs text-stone-600">
            <span className="font-bold block text-stone-700 mb-1">Details</span>
            {receipt.details}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="border border-border text-xs font-semibold px-4 py-2 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-primary text-primary-foreground text-xs font-bold px-4 py-2 hover:bg-foreground hover:text-background transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
