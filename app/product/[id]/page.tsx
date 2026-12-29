"use client";
import BackToDiscover from "@/components/discovery/back-to-discover";

import CoinLoader from "@/components/coin-loader";
import React, { useState, useEffect } from "react";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  MapPin,
  ShieldCheck,
  ShoppingBag,
  CheckCircle,
  AlertCircle,
  ChevronRight
} from "lucide-react";
import { supabase } from "@/components/supabase-client";
import Navbar from "@/components/navbar";
import ResponsiveImage from "@/components/responsive-image";
import StorefrontHeader, { isStorefrontOwner } from "@/components/storefront-header";
import { storefrontHandleFromHost } from "@/lib/storefront-domain";
import EnquiryActions from "@/components/enquiry-actions";
import ListingMediaGallery from "@/components/listing-media-gallery";
import ShareListingButton from "@/components/share-listing-button";
import ReportButton from "@/components/report-button";
import ReviewsSection, { type ReviewWithReviewer } from "@/components/reviews-section";
import brandStyles from "@/components/brand.module.css";
import publicStyles from "@/components/public-pages.module.css";
import { fetchPublicProfilesMap, getStorefrontPath } from "@/lib/auth-helpers";
import type { Product, Profile, Review } from "@/lib/types";

export default function ProductDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = React.use(props.params);
  const router = useRouter();
  const [product, setProduct] = useState<(Product & { artisan: Profile }) | null>(null);
  const [reviews, setReviews] = useState<ReviewWithReviewer[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const { data: productData } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .single();

      if (productData) {
        const { data: reviewData } = await supabase
          .from("reviews")
          .select("*")
          .eq("reviewee_id", productData.artisan_id)
          .or("is_hidden.is.null,is_hidden.eq.false")
          .order("created_at", { ascending: false })
          .limit(10);

        const rawReviews = (reviewData || []) as Review[];
        const profilesMap = await fetchPublicProfilesMap([
          productData.artisan_id,
          ...rawReviews.map((r) => r.reviewer_id),
        ]);
        const seller = profilesMap[productData.artisan_id];
        if (seller && isStorefrontOwner(seller)) setProduct({ ...(productData as Product), artisan: seller });
        setReviews(rawReviews.map((r) => ({ ...r, reviewer: profilesMap[r.reviewer_id] })));
        void supabase.rpc("record_public_view", {
          p_target_type: "product",
          p_target_id: productData.id,
        });
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUser(user);

      }

      setLoading(false);
    };
    fetchData();
  }, [id]);

  const handleBuy = async () => {
    if (!currentUser || !product) return;
    setBuying(true);

    const { error: orderError } = await supabase.rpc("create_product_order", {
      p_product_id: product.id,
    });

    if (orderError) {
      alert("Failed to create order: " + orderError.message);
      setBuying(false);
      return;
    }

    router.push("/dashboard/client");
  };

  if (loading) {
    return (
      <div className={`${brandStyles.market} min-h-screen bg-background text-foreground flex flex-col`}>
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <CoinLoader />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className={`${brandStyles.market} min-h-screen bg-background text-foreground flex flex-col`}>
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <p className="text-stone-600 text-sm">This product is no longer available.</p>
          <Link href="/marketplace?tab=products" className="text-primary text-sm underline">Back to products</Link>
        </div>
      </div>
    );
  }

  const seller = product.artisan;
  const standalone = typeof window !== "undefined" && Boolean(storefrontHandleFromHost(window.location.hostname));

  return (
    <div className={`${brandStyles.market} ${seller.storefront_theme === "indigo" ? brandStyles.storefrontIndigo : seller.storefront_theme === "forest" ? brandStyles.storefrontForest : ""} min-h-screen bg-background text-foreground flex flex-col font-sans`}>
      {standalone ? <StorefrontHeader profile={seller} /> : <Navbar />}

      <main className="app-container flex-1 w-full px-4 sm:px-6 lg:px-8 py-8">
        <BackToDiscover />
        <div className={publicStyles.productHero}>
          <ListingMediaGallery title={product.title} images={product.image_urls} primaryImage={product.image_url} videoUrl={product.video_url} emptyLabel="Product image unavailable" />
          <div className={publicStyles.productIntro}><p className={publicStyles.eyebrow}>{product.category}</p><h1>{product.title}</h1><Link className={publicStyles.productSeller} href={getStorefrontPath(seller)}>By {seller.company_name || seller.full_name} <ChevronRight size={15}/></Link><p className={publicStyles.productPrice}>₦{product.price.toLocaleString("en-NG")}</p><p className={publicStyles.productStock}>{product.in_stock > 0 ? "In stock" : "Out of stock"}</p><ShareListingButton href={`/product/${product.id}`} title={product.title} label="Share product" className="inline-flex min-h-10 items-center gap-2 border border-border px-3 text-sm font-semibold text-primary hover:border-primary" />{product.description && <p className={publicStyles.introText}>{product.description}</p>}<a className={publicStyles.primaryAction} href="#product-order">View purchase options <ChevronRight size={17}/></a></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* LEFT: Product Details */}
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-card rounded-2xl border border-border p-6 space-y-3">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                About this product
              </span>
              <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">
                {product.description || "No description provided yet."}
              </p>
            </div>

            {/* Stock, Variants & Fulfilment Status */}
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
              <div className="flex items-center gap-4">
                <ShoppingBag className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <span className="text-sm normal-case text-stone-600 font-bold block">Availability & Fulfilment</span>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    {product.in_stock > 0 ? (
                      <span className="text-sm font-semibold text-green-600 flex items-center gap-1.5">
                        <CheckCircle className="h-4 w-4" /> {product.in_stock} in stock
                      </span>
                    ) : (
                      <span className="text-sm font-semibold text-red-500 flex items-center gap-1.5">
                        <AlertCircle className="h-4 w-4" /> Out of stock
                      </span>
                    )}
                    <span className="text-xs text-stone-600 bg-stone-100 px-2 py-0.5 rounded">
                      {product.delivery_mode === "pickup"
                        ? "Pickup only"
                        : product.delivery_mode === "delivery"
                          ? "Delivery available"
                          : "Pickup & Delivery"}
                    </span>
                  </div>
                </div>
              </div>
              {product.variants && product.variants.length > 0 && (
                <div className="pt-3 border-t border-border">
                  <span className="text-xs font-bold text-stone-600 block mb-2">Available Options / Variants</span>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => (
                      <span key={v} className="text-xs font-semibold px-2.5 py-1 border border-border bg-background">
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {product.total_sold > 0 && (
              <p className="text-sm text-stone-600">{product.total_sold} sold</p>
            )}

            <ReviewsSection
              title="Seller & Product Reviews"
              reviews={reviews}
              emptyText="No customer reviews yet."
            />
          </div>

          {/* RIGHT: Sidebar */}
          <div id="product-order" className="lg:col-span-4">
            <div className="lg:sticky lg:top-24 space-y-6">

              {/* Pricing */}
              <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm normal-case tracking-normal text-stone-600 font-bold">Price</span>
                  <span className="text-2xl font-bold font-sans text-primary">₦{product.price.toLocaleString()}</span>
                </div>

                <EnquiryActions
                  recipientId={seller.id}
                  recipientName={seller.company_name || seller.full_name}
                  listingType="product"
                  listingId={product.id}
                  listingTitle={product.title}
                  whatsappNumber={seller.whatsapp_number || seller.phone}
                  whatsappEnabled={seller.whatsapp_enabled}
                />

                {!currentUser ? (
                  <Link
                    href={`/auth/login?redirect=/product/${product.id}`}
                    className="block text-center bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-3 hover:bg-foreground hover:text-background transition-colors"
                  >
                    Sign in to order
                  </Link>
                ) : product.in_stock > 0 && currentUser.id !== product.artisan_id ? (
                  <button
                    onClick={handleBuy}
                    disabled={buying}
                    className="w-full bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-3 hover:bg-foreground hover:text-background transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {buying ? "Processing..." : "Request this product"}
                  </button>
                ) : product.in_stock <= 0 ? (
                  <div className="text-center text-sm text-stone-600 py-2 border border-border">
                    Currently out of stock
                  </div>
                ) : null}

                <div className="pt-2 border-t border-border flex justify-center">
                  <ReportButton targetType="product" targetId={product.id} targetLabel={product.title} />
                </div>
              </div>

              {/* Seller Card */}
              <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
                <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">Seller</span>
                <div className="flex items-center gap-3">
                  {seller.avatar_url ? (
                    <ResponsiveImage src={seller.avatar_url} alt={seller.company_name || seller.full_name} width={96} height={96} sizes="48px" className="h-12 w-12 rounded-full object-cover border border-border" />
                  ) : (
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm normal-case">
                      {(seller.company_name || seller.full_name)?.substring(0, 2)}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold">{seller.company_name || seller.full_name}</h3>
                      {(seller.is_verified || seller.identity_verified || seller.business_verified) && (
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      )}
                    </div>
                    <p className="text-sm text-stone-600 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {seller.location || seller.school || "Nigeria"}
                    </p>
                  </div>
                </div>
                <Link
                  href={getStorefrontPath(seller)}
                  className="block text-center border border-border hover:border-primary text-sm normal-case tracking-normal font-semibold px-4 py-2.5 transition-colors"
                >
                  See storefront
                </Link>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
