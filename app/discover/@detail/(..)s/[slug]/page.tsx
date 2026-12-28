import { notFound } from "next/navigation";
import DetailPanel from "@/components/discovery/detail-panel";
import SellerDetail from "@/components/discovery/seller-detail";
import { getPublicStorefront } from "@/lib/public-storefront";

export default async function InterceptedSellerDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const storefront = await getPublicStorefront(decodeURIComponent(slug));
  if (!storefront) notFound();

  return <DetailPanel><SellerDetail {...storefront}/></DetailPanel>;
}
