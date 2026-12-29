"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { isAppStorageImage } from "@/lib/image-optimization";

type ResponsiveImageProps = {
  src: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
  style?: CSSProperties;
  onLoad?: () => void;
  onError?: () => void;
};

export default function ResponsiveImage({
  src,
  alt,
  className,
  sizes,
  fill,
  width,
  height,
  loading = "lazy",
  fetchPriority = "auto",
  style,
  onLoad,
  onError,
}: ResponsiveImageProps) {
  if (!src) return null;

  if (isAppStorageImage(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        className={className}
        sizes={sizes}
        fill={fill}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        loading={loading}
        fetchPriority={fetchPriority}
        quality={60}
        style={style}
        onLoad={onLoad}
        onError={onError}
      />
    );
  }

  return (
    // Third-party avatars stay browser-loaded. The optimizer is limited to Kowon's public storage.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      style={style}
      onLoad={onLoad}
      onError={onError}
    />
  );
}
