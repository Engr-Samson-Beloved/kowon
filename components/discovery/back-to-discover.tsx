"use client";
import { useContext, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { storefrontHandleFromHost } from "@/lib/storefront-domain";
import { DiscoveryDetailContext } from "./detail-context";
const subscribe = () => () => {};
export default function BackToDiscover() {
  const inPanel = useContext(DiscoveryDetailContext);
  const standalone = useSyncExternalStore(subscribe, () => Boolean(storefrontHandleFromHost(window.location.hostname)), () => false);
  if (inPanel || standalone) return null;
  return <Link href="/discover" aria-label="Back to Discover" className="mb-5 inline-flex min-h-11 min-w-11 items-center justify-center text-primary"><ChevronLeft size={26}/></Link>;
}
