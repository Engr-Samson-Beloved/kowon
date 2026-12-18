"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
export default function BackToDiscover() {
  return <Link href="/discover" className="mb-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"><ArrowLeft size={17}/> Back to Discover</Link>;
}
