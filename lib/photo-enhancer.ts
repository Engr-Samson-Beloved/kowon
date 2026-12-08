export type PhotoEnhancePreset = "studio_crisp" | "warm_natural" | "bright_catalog";

const MAX_DIMENSION = 1280;

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function loadImage(src: string, useCors = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the selected image."));
    img.src = src;
  });
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.readAsDataURL(file);
  });
}

export async function sourceToDataUrl(source: File | string): Promise<string> {
  if (source instanceof File) {
    return fileToDataUrl(source);
  }

  if (source.startsWith("data:image/")) {
    return source;
  }

  const img = await loadImage(source, true);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height, 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", 0.92);
}

export async function dataUrlToFile(
  dataUrl: string,
  filenamePrefix = "enhanced-product"
): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const mime = blob.type || "image/jpeg";
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  return new File([blob], `${filenamePrefix}-${Date.now()}.${ext}`, { type: mime });
}

export async function enhanceProductPhotoLocally(
  imageDataUrl: string,
  preset: PhotoEnhancePreset = "studio_crisp"
): Promise<string> {
  const img = await loadImage(imageDataUrl, false);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height, 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas enhancement is not supported.");

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Sample average channel levels & luminance range for gentle auto white-balance + contrast
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  const hist = new Uint32Array(256);

  for (let i = 0; i < data.length; i += 16) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = Math.min(255, Math.round(0.299 * r + 0.587 * g + 0.114 * b));
    hist[lum]++;
    sumR += r;
    sumG += g;
    sumB += b;
    count++;
  }

  const avgR = sumR / Math.max(count, 1);
  const avgG = sumG / Math.max(count, 1);
  const avgB = sumB / Math.max(count, 1);
  const gray = (avgR + avgG + avgB) / 3;

  // Partial gray-world white balance (capped so deliberate product hues aren't over-shifted)
  const wbStrength = preset === "warm_natural" ? 0.25 : 0.42;
  const gainR = 1 + (Math.min(1.18, Math.max(0.85, gray / Math.max(avgR, 1))) - 1) * wbStrength;
  const gainG = 1 + (Math.min(1.18, Math.max(0.85, gray / Math.max(avgG, 1))) - 1) * wbStrength;
  const gainB = 1 + (Math.min(1.18, Math.max(0.85, gray / Math.max(avgB, 1))) - 1) * wbStrength;

  // 2%..98% contrast stretch bounds
  let low = 0;
  let high = 255;
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= count * 0.02) {
      low = i;
      break;
    }
  }
  acc = 0;
  for (let i = 255; i >= 0; i--) {
    acc += hist[i];
    if (acc >= count * 0.02) {
      high = i;
      break;
    }
  }
  const span = Math.max(40, high - low);
  const contrastMix = preset === "studio_crisp" ? 0.45 : preset === "bright_catalog" ? 0.38 : 0.32;
  const brightnessBoost = preset === "bright_catalog" ? 14 : preset === "warm_natural" ? 8 : 6;
  const saturationBoost = preset === "warm_natural" ? 1.14 : preset === "studio_crisp" ? 1.1 : 1.08;
  const warmthShift = preset === "warm_natural" ? 7 : 0;

  const baseCopy = new Uint8ClampedArray(data.length);

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] * gainR + warmthShift;
    let g = data[i + 1] * gainG + warmthShift * 0.35;
    let b = data[i + 2] * gainB - warmthShift * 0.4;

    // Gentle auto-levels blend + shadow lift
    const rStretched = ((r - low) * 255) / span;
    const gStretched = ((g - low) * 255) / span;
    const bStretched = ((b - low) * 255) / span;

    r = r * (1 - contrastMix) + rStretched * contrastMix;
    g = g * (1 - contrastMix) + gStretched * contrastMix;
    b = b * (1 - contrastMix) + bStretched * contrastMix;

    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    const shadowLift = l < 90 ? ((90 - l) / 90) * 14 : 0;

    r += brightnessBoost + shadowLift;
    g += brightnessBoost + shadowLift;
    b += brightnessBoost + shadowLift;

    // Saturation & vibrance boost
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    r = lum + (r - lum) * saturationBoost;
    g = lum + (g - lum) * saturationBoost;
    b = lum + (b - lum) * saturationBoost;

    baseCopy[i] = clampByte(r);
    baseCopy[i + 1] = clampByte(g);
    baseCopy[i + 2] = clampByte(b);
    baseCopy[i + 3] = data[i + 3];
  }

  // Subtle unsharp mask for product edge clarity
  const sharpAmount = preset === "studio_crisp" ? 0.35 : 0.22;
  const rowStride = width * 4;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * rowStride + x * 4;
      for (let c = 0; c < 3; c++) {
        const center = baseCopy[idx + c];
        const neighbors =
          (baseCopy[idx - 4 + c] +
            baseCopy[idx + 4 + c] +
            baseCopy[idx - rowStride + c] +
            baseCopy[idx + rowStride + c]) *
          0.25;
        data[idx + c] = clampByte(center + (center - neighbors) * sharpAmount);
      }
      data[idx + 3] = baseCopy[idx + 3];
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/jpeg", 0.92);
}
