"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/components/supabase-client";
import AiDescriptionGenerator from "@/components/ai-description-generator";
import AiProductPhotoEnhancer from "@/components/ai-product-photo-enhancer";
import type { Product } from "@/lib/types";

const categories = ["Fashion & Crafts", "Beauty & Style", "Food & Drinks", "Books & Learning", "Home & Living", "Electronics", "Health & Wellness", "Art & Gifts", "Farm & Garden", "Other"];
export default function BusinessProducts({ userId }: { userId: string }) {
  const [items, setItems] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(""); const [description, setDescription] = useState(""); const [category, setCategory] = useState("Other"); const [price, setPrice] = useState(""); const [stock, setStock] = useState("1");
  const [customCategory, setCustomCategory] = useState(""); const [deliveryMode, setDeliveryMode] = useState<"pickup" | "delivery" | "both">("both"); const [published, setPublished] = useState(true);
  const [photo, setPhoto] = useState<File | null>(null); const [removePhoto, setRemovePhoto] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState("");
  useEffect(() => { if (!photo) { setPreview(""); return; } const url = URL.createObjectURL(photo); setPreview(url); return () => URL.revokeObjectURL(url); }, [photo]);
  async function load() { const {data, error} = await supabase.from("products").select("*").eq("artisan_id", userId).order("created_at", {ascending:false}); if (error) setError("Could not load your products. Please refresh and try again."); else setItems(data || []); setLoading(false); }
  useEffect(() => {
    let active = true;
    void supabase.from("products").select("*").eq("artisan_id", userId).order("created_at", { ascending: false }).then(({ data, error }) => {
      if (!active) return;
      if (error) setError("Could not load your products. Please refresh and try again.");
      else setItems(data || []);
      setLoading(false);
    });
    return () => { active = false; };
  }, [userId]);
  function start(item?: Product) { setEditing(item || null); setTitle(item?.title || ""); setDescription(item?.description || ""); setCategory(item?.category && categories.includes(item.category) ? item.category : "Other"); setCustomCategory(item?.category && !categories.includes(item.category) ? item.category : ""); setDeliveryMode(item?.delivery_mode || "both"); setPublished(item?.status !== "draft"); setPrice(item ? String(item.price) : ""); setStock(item ? String(item.in_stock) : "1"); setPhoto(null); setRemovePhoto(false); setError(""); setOpen(true); }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    if (!title.trim() || !Number.isFinite(Number(price)) || Number(price) < 0 || !Number.isInteger(Number(stock)) || Number(stock) < 0) { setError("Enter a name, a valid price and a quantity of zero or more."); return; }
    if (photo && (!['image/jpeg','image/png','image/webp'].includes(photo.type) || photo.size > 5 * 1024 * 1024)) { setError("Choose a JPG, PNG or WebP image no larger than 5 MB."); return; }
    setBusy(true); let uploaded: string | null = null;
    try {
      let image = removePhoto ? null : editing?.image_url || null;
      if (photo) { const ext = photo.type === 'image/png' ? 'png' : photo.type === 'image/webp' ? 'webp' : 'jpg'; uploaded = `${userId}/${crypto.randomUUID()}.${ext}`; const {error} = await supabase.storage.from('product-photos').upload(uploaded, photo, {contentType:photo.type}); if (error) throw error; image = supabase.storage.from('product-photos').getPublicUrl(uploaded).data.publicUrl; }
      const values = { title:title.trim(), description:description.trim(), category: category === "Other" ? customCategory.trim() || "Other" : category, price:Number(price), in_stock:Number(stock), image_url:image, delivery_mode:deliveryMode, status:published ? "published" : "draft", is_active:published };
      const result = editing ? await supabase.from('products').update(values).eq('id',editing.id).eq('artisan_id',userId) : await supabase.from('products').insert({...values, artisan_id:userId});
      if (result.error) throw result.error;
      setOpen(false); await load();
    } catch { if (uploaded) await supabase.storage.from('product-photos').remove([uploaded]); setError("Could not save your product. Check your connection and photo storage, then try again."); } finally { setBusy(false); }
  }
  return <section className="lg:col-span-12 bg-card border border-border rounded-2xl p-6 space-y-5" aria-labelledby="business-products-title">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 id="business-products-title" className="text-2xl font-semibold">Your products</h2><p className="text-sm text-stone-600 mt-1">Add products whenever you are ready. They appear on your public profile and in the product marketplace.</p></div><button className="button-primary" onClick={() => start()}>Add a product</button></div>
    {error && <p role="alert" className="text-red-700 text-sm">{error}</p>}
    {open && <form onSubmit={save} className="grid sm:grid-cols-2 gap-4 border border-border p-5" aria-label={editing ? "Edit product" : "Add product"}>
      <label className="text-sm font-semibold">Product name<input className="block w-full border border-border p-3 mt-1" value={title} onChange={e=>setTitle(e.target.value)} required maxLength={100} /></label>
      <label className="text-sm font-semibold">Category<select className="block w-full border border-border p-3 mt-1" value={category} onChange={e=>setCategory(e.target.value)}>{!categories.includes(category) && <option>{category}</option>}{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      {category === "Other" && <label className="text-sm font-semibold sm:col-span-2">What kind of product is it?<input className="block w-full border border-border p-3 mt-1" value={customCategory} onChange={e=>setCustomCategory(e.target.value)} maxLength={60} placeholder="e.g. Skincare, phone accessories, groceries" /></label>}
      <label className="text-sm font-semibold">Price (₦)<input className="block w-full border border-border p-3 mt-1" type="number" min="0" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} required /></label>
      <label className="text-sm font-semibold">Quantity available<input className="block w-full border border-border p-3 mt-1" type="number" min="0" step="1" value={stock} onChange={e=>setStock(e.target.value)} required /></label>
      <label className="text-sm font-semibold">How can customers get it?<select className="block w-full border border-border p-3 mt-1" value={deliveryMode} onChange={e=>setDeliveryMode(e.target.value as "pickup" | "delivery" | "both")}><option value="both">Pickup or delivery</option><option value="pickup">Pickup</option><option value="delivery">Delivery</option></select></label>
      <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={published} onChange={e=>setPublished(e.target.checked)} />Publish now</label>
      <div className="sm:col-span-2 space-y-2">
        <label className="text-sm font-semibold block">Description</label>
        <AiDescriptionGenerator
          title={title}
          category={category}
          imageSource={photo || (removePhoto ? null : editing?.image_url || null)}
          currentDescription={description}
          onApplyDescription={setDescription}
        />
        <textarea className="block w-full border border-border p-3" rows={3} value={description} onChange={e=>setDescription(e.target.value)} maxLength={2000} />
      </div>
      <div className="sm:col-span-2 space-y-3"><label className="text-sm font-semibold">Product photo <span className="font-normal">(optional, up to 5 MB)</span><input className="block w-full mt-2 text-sm" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{setPhoto(e.target.files?.[0] || null);setRemovePhoto(false);}} /></label>{editing?.image_url && !removePhoto && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={removePhoto} onChange={e=>setRemovePhoto(e.target.checked)} />Remove current photo</label>}<AiProductPhotoEnhancer imageSource={photo || (removePhoto ? null : editing?.image_url || null)} onApply={({file})=>{setPhoto(file);setRemovePhoto(false);}} />{(preview || (!removePhoto && editing?.image_url)) && <img src={preview || editing?.image_url || ""} alt="Preview of selected product photo" className="mt-2 h-40 w-40 object-cover border border-border" />}</div>
      <div className="sm:col-span-2 flex gap-3"><button className="button-primary" disabled={busy}>{busy ? "Saving…" : "Save product"}</button><button type="button" className="button-secondary" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button></div>
    </form>}
    {loading ? <p>Loading your products…</p> : items.length === 0 ? <p className="text-sm text-stone-600">No products yet. Add your first product when you are ready.</p> : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{items.map(item=><article key={item.id} className="border border-border p-4 space-y-2">{item.image_url && <img src={item.image_url} alt="" className="w-full h-40 object-cover" />}<h3 className="font-semibold">{item.title}</h3><p className="text-sm text-stone-600">{item.category} · ₦{Number(item.price).toLocaleString()} · {item.in_stock} available · {item.status === "draft" ? "Draft" : "Published"}</p><div className="flex gap-4"><button className="underline text-sm" onClick={()=>start(item)}>Edit product</button>{item.status !== "draft" && <Link className="underline text-sm" href={`/product/${item.id}`}>View product</Link>}</div></article>)}</div>}
  </section>;
}
