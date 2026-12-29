const MAX_SOURCE_PHOTO_BYTES = 15 * 1024 * 1024;
const MAX_STORED_PHOTO_BYTES = 1_400 * 1024;
const MAX_PHOTO_DIMENSION = 1600;

function supabaseStorageHostname() {
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!endpoint) return "";

  try {
    return new URL(endpoint).hostname;
  } catch {
    return "";
  }
}

/** Only optimize public files from this app's Supabase storage. */
export function isAppStorageImage(source: string) {
  try {
    const image = new URL(source);
    return image.protocol === "https:" &&
      image.hostname === supabaseStorageHostname() &&
      image.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

function canvasBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/webp", quality);
  });
}

async function decodePhoto(file: File) {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap as CanvasImageSource, width: bitmap.width, height: bitmap.height, dispose: () => bitmap.close() };
    } catch {
      // Older mobile browsers can decode through an object URL instead.
    }
  }

  const objectUrl = URL.createObjectURL(file);
  const photo = new window.Image();
  try {
    await new Promise<void>((resolve, reject) => {
      photo.onload = () => resolve();
      photo.onerror = () => reject(new Error("This photo could not be opened. Try another image."));
      photo.src = objectUrl;
    });
    return { source: photo as CanvasImageSource, width: photo.naturalWidth, height: photo.naturalHeight, dispose: () => URL.revokeObjectURL(objectUrl) };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

/** Resize phone photos before upload so storage and later downloads stay light. */
export async function preparePhotoForUpload(file: File, { maxDimension = MAX_PHOTO_DIMENSION }: { maxDimension?: number } = {}) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP photo.");
  }
  if (file.size > MAX_SOURCE_PHOTO_BYTES) {
    throw new Error("Choose a photo smaller than 15 MB.");
  }

  const image = await decodePhoto(file);
  try {
    const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) throw new Error("This photo could not be prepared. Try another image.");

    context.drawImage(image.source, 0, 0, canvas.width, canvas.height);
    let blob = await canvasBlob(canvas, 0.82);
    if (!blob || blob.type !== "image/webp") {
      if (file.size <= MAX_STORED_PHOTO_BYTES) return file;
      throw new Error("This browser could not prepare the photo. Try a JPG or WebP image.");
    }

    for (const quality of [0.74, 0.66, 0.58]) {
      if (blob.size <= MAX_STORED_PHOTO_BYTES) break;
      blob = (await canvasBlob(canvas, quality)) || blob;
    }

    if (blob.size > MAX_STORED_PHOTO_BYTES) {
      throw new Error("This photo is still too large. Choose a smaller image.");
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "kowon-photo";
    return new File([blob], `${baseName}.webp`, { type: "image/webp", lastModified: Date.now() });
  } finally {
    image.dispose();
  }
}

/** Avoid decoding several full-resolution phone photos at the same time. */
export async function mapWithConcurrency<T, R>(items: T[], concurrency: number, task: (item: T) => Promise<R>) {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await task(items[index]);
    }
  }

  await Promise.all(Array.from({ length: Math.min(Math.max(1, concurrency), items.length) }, () => worker()));
  return results;
}

export function allSettledWithConcurrency<T, R>(items: T[], concurrency: number, task: (item: T) => Promise<R>) {
  return mapWithConcurrency(items, concurrency, async (item) => {
    try {
      return { status: "fulfilled" as const, value: await task(item) };
    } catch (reason) {
      return { status: "rejected" as const, reason };
    }
  });
}
