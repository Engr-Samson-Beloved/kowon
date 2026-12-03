"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  MapPin,
  ShieldCheck,
  ShoppingBag,
  CheckCircle,
  AlertCircle,
  Loader2
} from "lucide-react";
import { supabase } from "@/components/supabase-client";
import Navbar from "@/components/navbar";
import brandStyles from "@/components/brand.module.css";
import type { Product, Profile } from "@/lib/types";

export default function ProductDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = React.use(props.params);
  const router = useRouter();
  const [product, setProduct] = useState<(Product & { artisan: Profile }) | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const { data: productData } = await supabase
        .from("products")
        .select("*, artisan:profiles(*)")
        .eq("id", id)
        .single();

      if (productData) setProduct(productData as any);

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUser(user);
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (profile) setCurrentProfile(profile as Profile);
      }

      setLoading(false);
    };
    fetchData();
  }, [id]);

  const handleBuy = async () => {
    if (!currentUser || !product) return;
    setBuying(true);

    const { error: orderError } = await supabase.from("orders").insert({
      client_id: currentUser.id,
      artisan_id: product.artisan_id,
      product_id: product.id,
      title: product.title,
      amount: product.price,
      escrow_status: "locked",
      order_status: "in_progress",
      milestone: "Product Dispatch",
    });

    if (orderError) {
      alert("Failed to create order: " + orderError.message);
      setBuying(false);
      return;
    }

    // Decrement stock
    await supabase
      .from("products")
      .update({ in_stock: Math.max(product.in_stock - 1, 0) })
      .eq("id", product.id);

    router.push("/dashboard/client");
  };

  if (loading) {
    return (
      <div className={`${brandStyles.market} min-h-screen bg-background text-foreground flex flex-col`}>
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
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

  return (
    <div className={`${brandStyles.market} min-h-screen bg-background text-foreground flex flex-col font-sans`}>
      <Navbar />

      <main className="app-container flex-1 w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="next-step"><strong>What to do here</strong>Check the product details, availability, and seller. Agree on collection or delivery before paying.</div>
        <div className="flex items-center gap-2 text-sm text-stone-600 mb-6">
          <Link href="/marketplace?tab=products" className="hover:text-primary transition-colors">Products</Link>
          <span>/</span>
          <span className="text-foreground">{product.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* LEFT: Product Details */}
          <div className="lg:col-span-8 space-y-8">
            <div className="space-y-3">
              <span className="bg-primary/20 text-primary border border-primary/30 text-sm normal-case font-bold px-2 py-0.5 tracking-normal">
                {product.category}
              </span>
              <h1 className="font-sans text-3xl font-bold leading-tight">{product.title}</h1>
            </div>

            {product.image_url && <img className="detail-image" src={product.image_url} alt={product.title} />}

            <div className="bg-card rounded-2xl border border-border p-6 space-y-3">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
                About this product
              </span>
              <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">
                {product.description || "No description provided yet."}
              </p>
            </div>

            {/* Stock Status */}
            <div className="bg-card rounded-2xl border border-border p-6 flex items-center gap-4">
              <ShoppingBag className="h-5 w-5 text-primary shrink-0" />
              <div>
                <span className="text-sm normal-case text-stone-600 font-bold block">Availability</span>
                <div className="flex items-center gap-2 mt-1">
                  {product.in_stock > 0 ? (
                    <>
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm font-semibold text-green-500">{product.in_stock} in stock</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 text-red-500" />
                      <span className="text-sm font-semibold text-red-500">Out of stock</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {product.total_sold > 0 && (
              <p className="text-sm text-stone-600">{product.total_sold} sold</p>
            )}
          </div>

          {/* RIGHT: Sidebar */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24 space-y-6">

              {/* Pricing */}
              <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm normal-case tracking-normal text-stone-600 font-bold">Price</span>
                  <span className="text-2xl font-bold font-sans text-primary">₦{product.price.toLocaleString()}</span>
                </div>

                {!currentUser ? (
                  <Link
                    href="/auth/login"
                    className="block text-center bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-3 hover:bg-foreground hover:text-background transition-colors"
                  >
                    Sign in to order
                  </Link>
                ) : product.in_stock > 0 ? (
                  <button
                    onClick={handleBuy}
                    disabled={buying}
                    className="w-full bg-primary text-primary-foreground text-sm normal-case tracking-normal font-bold px-4 py-3 hover:bg-foreground hover:text-background transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {buying ? "Processing..." : "Request this product"}
                  </button>
                ) : (
                  <div className="text-center text-sm text-stone-600 py-2 border border-border">
                    Currently out of stock
                  </div>
                )}
              </div>

              {/* Seller Card */}
              <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
                <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">Seller</span>
                <div className="flex items-center gap-3">
                  {seller.avatar_url ? (
                    <img src={seller.avatar_url} alt={seller.full_name} className="h-12 w-12 rounded-full object-cover border border-border" />
                  ) : (
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm normal-case">
                      {seller.full_name?.substring(0, 2)}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold">{seller.full_name}</h3>
                      {seller.is_verified && <ShieldCheck className="h-3.5 w-3.5 text-primary" />}
                    </div>
                    <p className="text-sm text-stone-600 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {seller.school || "Nigeria"}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/profile/${seller.id}`}
                  className="block text-center border border-border hover:border-primary text-sm normal-case tracking-normal font-semibold px-4 py-2.5 transition-colors"
                >
                  See seller profile
                </Link>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
