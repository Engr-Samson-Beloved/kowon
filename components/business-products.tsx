"use client";
/* Product photos are seller uploads served from Supabase Storage. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/components/supabase-client";
import ResponsiveImage from "@/components/responsive-image";
import { allSettledWithConcurrency, preparePhotoForUpload } from "@/lib/image-optimization";
import AiDescriptionGenerator from "@/components/ai-description-generator";
import AiProductPhotoEnhancer from "@/components/ai-product-photo-enhancer";
import ListingMediaPicker, { MAX_LISTING_PHOTOS, MAX_LISTING_VIDEO_BYTES } from "@/components/listing-media-picker";
import ShareListingButton from "@/components/share-listing-button";
import type { Product } from "@/lib/types";

const categories = ["Fashion & Crafts", "Beauty & Style", "Food & Drinks", "Books & Learning", "Home & Living", "Electronics", "Health & Wellness", "Art & Gifts", "Farm & Garden", "Other"];
const supportedPhotoTypes = ["image/jpeg", "image/png", "image/webp"];
const supportedVideoTypes = ["video/mp4", "video/webm", "video/quicktime"];

function publicErrorMessage(error: unknown) {
  const message = error instanceof Error
    ? error.message
    : typeof error === "object" && error !== null && "message" in error
      ? String(error.message)
      : "";
  if (message.includes("image_urls") || message.includes("video_url") || message.includes("listing-videos") || message.toLowerCase().includes("bucket not found")) {
    return "Run the listing-media migration before saving multiple photos or a video.";
  }
  return "Could not save your product. Check your connection and photo storage, then try again.";
}

export default function BusinessProducts({ userId }: { userId: string }) {
  const [items, setItems] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Other");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [customCategory, setCustomCategory] = useState("");
  const [deliveryMode, setDeliveryMode] = useState<"pickup" | "delivery" | "both">("both");
  const [published, setPublished] = useState(true);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState("");
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    const { data, error: loadError } = await supabase.from("products").select("*").eq("artisan_id", userId).order("created_at", { ascending: false });
    if (loadError) setError("Could not load your products. Please refresh and try again.");
    else setItems(data || []);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    void supabase.from("products").select("*").eq("artisan_id", userId).order("created_at", { ascending: false }).then(({ data, error: loadError }) => {
      if (!active) return;
      if (loadError) setError("Could not load your products. Please refresh and try again.");
      else setItems(data || []);
      setLoading(false);
    });
    return () => { active = false; };
  }, [userId]);

  function start(item?: Product) {
    setEditing(item || null);
    setTitle(item?.title || "");
    setDescription(item?.description || "");
    setCategory(item?.category && categories.includes(item.category) ? item.category : "Other");
    setCustomCategory(item?.category && !categories.includes(item.category) ? item.category : "");
    setDeliveryMode(item?.delivery_mode || "both");
    setPublished(item?.status !== "draft");
    setPrice(item ? String(item.price) : "");
    setStock(item ? String(item.in_stock) : "1");
    setImageUrls(item?.image_urls?.length ? [...item.image_urls] : item?.image_url ? [item.image_url] : []);
    setVideoUrl(item?.video_url || "");
    setError("");
    setOpen(true);
  }

  async function uploadPhoto(file: File) {
    if (!supportedPhotoTypes.includes(file.type)) {
      throw new Error("Choose a JPG, PNG, or WebP photo.");
    }
    const optimizedFile = await preparePhotoForUpload(file);
    const extension = "webp";
    const path = `${userId}/product-${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("product-photos").upload(path, optimizedFile, { contentType: optimizedFile.type });
    if (uploadError) throw uploadError;
    return supabase.storage.from("product-photos").getPublicUrl(path).data.publicUrl;
  }

  async function addPhotos(files: File[]) {
    const availableSlots = Math.max(0, MAX_LISTING_PHOTOS - imageUrls.length);
    if (availableSlots === 0) {
      setError(`You can add up to ${MAX_LISTING_PHOTOS} photos per product.`);
      return;
    }
    const selectedFiles = files.slice(0, availableSlots);
    const overflowMessage = files.length > availableSlots ? `Only ${availableSlots} more photo${availableSlots === 1 ? "" : "s"} can be added to this product.` : "";
    if (selectedFiles.some((file) => !supportedPhotoTypes.includes(file.type) || file.size > 15 * 1024 * 1024)) {
      setError("Choose JPG, PNG, or WebP photos smaller than 15 MB each.");
      return;
    }

    setUploadingPhotos(true);
    setError(overflowMessage);
    try {
      const results = await allSettledWithConcurrency(selectedFiles, 2, uploadPhoto);
      const uploaded = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
      if (uploaded.length) setImageUrls((current) => Array.from(new Set([...current, ...uploaded])).slice(0, MAX_LISTING_PHOTOS));
      if (results.some((result) => result.status === "rejected")) setError("Some photos could not upload. You can try adding them again.");
    } finally {
      setUploadingPhotos(false);
    }
  }

  async function uploadVideo(file: File) {
    if (!supportedVideoTypes.includes(file.type)) throw new Error("Choose an MP4, WebM, or MOV video.");
    if (file.size > MAX_LISTING_VIDEO_BYTES) throw new Error("Video must be 25 MB or smaller.");
    const extension = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
    const path = `${userId}/product-${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("listing-videos").upload(path, file, { contentType: file.type });
    if (uploadError) throw uploadError;
    return supabase.storage.from("listing-videos").getPublicUrl(path).data.publicUrl;
  }

  async function addVideo(file: File) {
    setUploadingVideo(true);
    setError("");
    try {
      setVideoUrl(await uploadVideo(file));
    } catch (uploadError) {
      setError(publicErrorMessage(uploadError));
    } finally {
      setUploadingVideo(false);
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!title.trim() || !Number.isFinite(Number(price)) || Number(price) < 0 || !Number.isInteger(Number(stock)) || Number(stock) < 0) {
      setError("Enter a name, a valid price and a quantity of zero or more.");
      return;
    }

    setBusy(true);
    try {
      const cleanImages = imageUrls.map((url) => url.trim()).filter(Boolean).slice(0, MAX_LISTING_PHOTOS);
      const values = {
        title: title.trim(),
        description: description.trim(),
        category: category === "Other" ? customCategory.trim() || "Other" : category,
        price: Number(price),
        in_stock: Number(stock),
        image_url: cleanImages[0] || null,
        image_urls: cleanImages,
        video_url: videoUrl.trim() || null,
        delivery_mode: deliveryMode,
        status: published ? "published" : "draft",
        is_active: published,
      };
      const result = editing
        ? await supabase.from("products").update(values).eq("id", editing.id).eq("artisan_id", userId)
        : await supabase.from("products").insert({ ...values, artisan_id: userId });
      if (result.error) throw result.error;
      setOpen(false);
      await load();
    } catch (saveError) {
      setError(publicErrorMessage(saveError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="lg:col-span-12 bg-card border border-border rounded-2xl p-6 space-y-5" aria-labelledby="business-products-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="business-products-title" className="text-2xl font-semibold">Your products</h2>
          <p className="text-sm text-stone-600 mt-1">Add products whenever you are ready. They appear on your public profile and in the product marketplace.</p>
        </div>
        <button className="button-primary" onClick={() => start()}>Add a product</button>
      </div>
      {error && <p role="alert" className="text-red-700 text-sm">{error}</p>}
      {open && (
        <form onSubmit={save} className="grid sm:grid-cols-2 gap-4 border border-border p-5" aria-label={editing ? "Edit product" : "Add product"}>
          <label className="text-sm font-semibold">Product name<input className="block w-full border border-border p-3 mt-1" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={100} /></label>
          <label className="text-sm font-semibold">Category<select className="block w-full border border-border p-3 mt-1" value={category} onChange={(event) => setCategory(event.target.value)}>{!categories.includes(category) && <option>{category}</option>}{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
          {category === "Other" && <label className="text-sm font-semibold sm:col-span-2">What kind of product is it?<input className="block w-full border border-border p-3 mt-1" value={customCategory} onChange={(event) => setCustomCategory(event.target.value)} maxLength={60} placeholder="e.g. Skincare, phone accessories, groceries" /></label>}
          <label className="text-sm font-semibold">Price (₦)<input className="block w-full border border-border p-3 mt-1" type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} required /></label>
          <label className="text-sm font-semibold">Quantity available<input className="block w-full border border-border p-3 mt-1" type="number" min="0" step="1" value={stock} onChange={(event) => setStock(event.target.value)} required /></label>
          <label className="text-sm font-semibold">How can customers get it?<select className="block w-full border border-border p-3 mt-1" value={deliveryMode} onChange={(event) => setDeliveryMode(event.target.value as "pickup" | "delivery" | "both")}><option value="both">Pickup or delivery</option><option value="pickup">Pickup</option><option value="delivery">Delivery</option></select></label>
          <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} />Publish now</label>
          <div className="sm:col-span-2 space-y-2">
            <label className="text-sm font-semibold block">Description</label>
            <AiDescriptionGenerator title={title} category={category} imageSource={imageUrls[0] || null} currentDescription={description} onApplyDescription={setDescription} />
            <textarea className="block w-full border border-border p-3" rows={3} value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} />
          </div>
          <ListingMediaPicker
            listingType="product"
            images={imageUrls}
            videoUrl={videoUrl}
            uploadingPhotos={uploadingPhotos}
            uploadingVideo={uploadingVideo}
            onAddPhotos={(files) => void addPhotos(files)}
            onRemovePhoto={(index) => setImageUrls((current) => current.filter((_, photoIndex) => photoIndex !== index))}
            onSetPrimaryPhoto={(url) => setImageUrls((current) => url ? [url, ...current.filter((photo, index) => index > 0 && photo !== url)].slice(0, MAX_LISTING_PHOTOS) : current.slice(1))}
            onUploadVideo={(file) => void addVideo(file)}
            onRemoveVideo={() => setVideoUrl("")}
            onSetVideoUrl={setVideoUrl}
          />
          {imageUrls[0] && (
            <div className="sm:col-span-2">
              <AiProductPhotoEnhancer
                imageSource={imageUrls[0]}
                onApply={async ({ file }) => {
                  setUploadingPhotos(true);
                  setError("");
                  try {
                    const url = await uploadPhoto(file);
                    setImageUrls((current) => [url, ...current.slice(1)]);
                  } catch (uploadError) {
                    setError(uploadError instanceof Error ? uploadError.message : "The enhanced photo could not upload.");
                  } finally {
                    setUploadingPhotos(false);
                  }
                }}
              />
            </div>
          )}
          <div className="sm:col-span-2 flex gap-3">
            <button className="button-primary" disabled={busy || uploadingPhotos || uploadingVideo}>{busy ? "Saving…" : "Save product"}</button>
            <button type="button" className="button-secondary" disabled={busy} onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}
      {loading ? <p>Loading your products…</p> : items.length === 0 ? <p className="text-sm text-stone-600">No products yet. Add your first product when you are ready.</p> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <article key={item.id} className="border border-border p-4 space-y-2">
              {(item.image_urls?.[0] || item.image_url) && <ResponsiveImage src={item.image_urls?.[0] || item.image_url} alt="" width={800} height={500} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="w-full h-40 object-cover" />}
              <h3 className="font-semibold">{item.title}</h3>
              <p className="text-sm text-stone-600">{item.category} · ₦{Number(item.price).toLocaleString()} · {item.in_stock} available · {item.status === "draft" ? "Draft" : "Published"}</p>
              <div className="flex flex-wrap items-center gap-4">
                <button className="underline text-sm" onClick={() => start(item)}>Edit product</button>
                {item.status !== "draft" && <ShareListingButton href={`/product/${item.id}`} title={item.title} label="Share product" className="inline-flex items-center gap-1 underline text-sm" />}
                {item.status !== "draft" && <Link className="underline text-sm" href={`/product/${item.id}`}>View product</Link>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
