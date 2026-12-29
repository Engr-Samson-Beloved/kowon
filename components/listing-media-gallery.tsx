"use client";

import { useState } from "react";
import ResponsiveImage from "@/components/responsive-image";
import { ImageOff, Video } from "lucide-react";
import styles from "./listing-media-gallery.module.css";

interface ListingMediaGalleryProps {
  title: string;
  images?: string[];
  primaryImage?: string | null;
  videoUrl?: string | null;
  emptyLabel?: string;
}

export default function ListingMediaGallery({ title, images = [], primaryImage, videoUrl, emptyLabel = "No listing photos yet" }: ListingMediaGalleryProps) {
  const uniqueImages = Array.from(new Set([...images, primaryImage].filter((url): url is string => Boolean(url))));
  const media = [
    ...uniqueImages.map((url) => ({ kind: "image" as const, url })),
    ...(videoUrl ? [{ kind: "video" as const, url: videoUrl }] : []),
  ];
  const [activeIndex, setActiveIndex] = useState(0);
  const active = media[activeIndex] || media[0];

  return (
    <div className={styles.gallery}>
      <div className={styles.stage}>
        {active?.kind === "image" ? (
          <ResponsiveImage src={active.url} alt={`${title}, photo ${activeIndex + 1}`} fill sizes="(max-width: 760px) 100vw, 60vw" className={styles.stageImage} loading={activeIndex === 0 ? "eager" : "lazy"} fetchPriority={activeIndex === 0 ? "high" : "auto"} />
        ) : active?.kind === "video" ? (
          <video src={active.url} controls playsInline preload="metadata" className={styles.stageVideo} aria-label={`${title} video`} />
        ) : (
          <div className={styles.empty}><ImageOff size={28} /><span>{emptyLabel}</span></div>
        )}
      </div>
      {media.length > 1 && (
        <div className={styles.thumbnails} role="group" aria-label={`${title} photos and video`}>
          {media.map((item, index) => (
            <button
              key={`${item.kind}-${item.url}`}
              type="button"
              className={`${styles.thumbnail} ${index === activeIndex ? styles.active : ""}`}
              onClick={() => setActiveIndex(index)}
              aria-label={item.kind === "video" ? `Play video for ${title}` : `Show photo ${index + 1} of ${uniqueImages.length}`}
              aria-pressed={index === activeIndex}
            >
              {item.kind === "image" ? (
                <ResponsiveImage src={item.url} alt="" fill sizes="72px" className={styles.thumbImage} />
              ) : (
                <span className={styles.videoThumb}><Video size={22} /><small>Video</small></span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
