"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, LoaderCircle, Trash2, Video } from "lucide-react";

export const MAX_LISTING_PHOTOS = 6;
export const MAX_LISTING_VIDEO_BYTES = 25 * 1024 * 1024;

interface ListingMediaPickerProps {
  listingType: "service" | "product";
  images: string[];
  videoUrl: string;
  uploadingPhotos: boolean;
  uploadingVideo: boolean;
  onAddPhotos: (files: File[]) => void;
  onRemovePhoto: (index: number) => void;
  onSetPrimaryPhoto: (url: string) => void;
  onUploadVideo: (file: File) => void;
  onRemoveVideo: () => void;
  onSetVideoUrl: (url: string) => void;
}

export default function ListingMediaPicker({
  listingType,
  images,
  videoUrl,
  uploadingPhotos,
  uploadingVideo,
  onAddPhotos,
  onRemovePhoto,
  onSetPrimaryPhoto,
  onUploadVideo,
  onRemoveVideo,
  onSetVideoUrl,
}: ListingMediaPickerProps) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [photoUrlDraft, setPhotoUrlDraft] = useState<string | null>(null);
  const [videoUrlDraft, setVideoUrlDraft] = useState<string | null>(null);
  const label = listingType === "service" ? "Service" : "Product";

  return (
    <section className="space-y-3 sm:col-span-3" aria-label={`${label} photos and video`}>
      <div className="flex flex-wrap items-end justify-between gap-1">
        <span className="text-xs font-bold text-stone-600">Photos</span>
        <span className="text-xs text-stone-500">{images.length} of {MAX_LISTING_PHOTOS} · first photo is the cover</span>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          aria-label={`${label} cover photo URL`}
          type="text"
          placeholder="Paste a cover photo URL (optional)"
          value={photoUrlDraft ?? images[0] ?? ""}
          onChange={(event) => setPhotoUrlDraft(event.target.value)}
          onBlur={() => {
            const nextUrl = (photoUrlDraft ?? images[0] ?? "").trim();
            if (nextUrl !== (images[0] ?? "")) onSetPrimaryPhoto(nextUrl);
            setPhotoUrlDraft(null);
          }}
          className="min-w-0 flex-1 bg-background border border-border text-sm p-2.5"
        />
        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          disabled={uploadingPhotos || images.length >= MAX_LISTING_PHOTOS}
          className="inline-flex min-h-11 items-center justify-center gap-2 border border-border px-4 text-sm font-semibold hover:border-primary disabled:cursor-not-allowed disabled:opacity-55"
        >
          {uploadingPhotos ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          {uploadingPhotos ? "Uploading photos…" : "Add photos"}
        </button>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          disabled={uploadingPhotos || images.length >= MAX_LISTING_PHOTOS}
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files || []);
            event.currentTarget.value = "";
            if (files.length) onAddPhotos(files);
          }}
        />
      </div>

      <p className="text-xs leading-relaxed text-stone-500">Add up to six JPG, PNG, or WebP photos. Each photo can be up to 2 MB.</p>

      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {images.map((url, index) => (
            <div key={`${url}-${index}`} className="relative aspect-square overflow-hidden border border-border bg-stone-100">
              <Image src={url} alt={`${label} photo ${index + 1}`} fill sizes="(max-width: 640px) 30vw, 110px" unoptimized className="object-cover" />
              {index === 0 && <span className="absolute bottom-1 left-1 bg-foreground/80 px-1.5 py-0.5 text-[10px] font-bold text-background">Cover</span>}
              <button
                type="button"
                onClick={() => onRemovePhoto(index)}
                className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white/95 text-stone-800 shadow-sm hover:bg-white"
                aria-label={`Remove ${label.toLowerCase()} photo ${index + 1}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2 border-t border-border pt-3">
        <div className="flex flex-wrap items-end justify-between gap-1">
          <span className="text-xs font-bold text-stone-600">One video (optional)</span>
          <span className="text-xs text-stone-500">MP4, WebM, or MOV · up to 25 MB</span>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            aria-label={`${label} video URL`}
            type="text"
            placeholder="Paste a video URL (optional)"
            value={videoUrlDraft ?? videoUrl}
            onChange={(event) => setVideoUrlDraft(event.target.value)}
            onBlur={() => {
              const nextUrl = (videoUrlDraft ?? videoUrl).trim();
              if (nextUrl !== videoUrl) onSetVideoUrl(nextUrl);
              setVideoUrlDraft(null);
            }}
            className="min-w-0 flex-1 bg-background border border-border text-sm p-2.5"
          />
          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            disabled={uploadingVideo}
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-border px-4 text-sm font-semibold hover:border-primary disabled:cursor-wait disabled:opacity-55"
          >
            {uploadingVideo ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}
            {uploadingVideo ? "Uploading video…" : videoUrl ? "Replace video" : "Upload video"}
          </button>
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="hidden"
            disabled={uploadingVideo}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) onUploadVideo(file);
            }}
          />
        </div>
        {videoUrl && (
          <div className="max-w-xl space-y-2">
            <video controls preload="metadata" src={videoUrl} className="max-h-64 w-full bg-black" aria-label={`${label} preview video`} />
            <button type="button" onClick={onRemoveVideo} className="text-xs font-semibold text-stone-600 underline hover:text-primary">Remove video</button>
          </div>
        )}
      </div>
    </section>
  );
}
