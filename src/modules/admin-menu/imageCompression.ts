export const MAX_IMAGE_DIMENSION = 1200;
export const WEBP_QUALITY = 0.82;
const MAX_OPTIMIZED_BYTES = 360 * 1024;
const FALLBACK_QUALITIES = [0.82, 0.72, 0.62];

export interface CompressedProductImage {
  file: File;
  originalSize: number;
  optimizedSize: number;
  width: number;
  height: number;
  mimeType: 'image/webp' | 'image/jpeg';
}

export interface TargetDimensions {
  width: number;
  height: number;
}

/** Resizes preserving aspect ratio so the largest side is at most maxSide (never upscales). */
export function calculateTargetDimensions(
  width: number,
  height: number,
  maxSide: number = MAX_IMAGE_DIMENSION,
): TargetDimensions {
  if (width <= 0 || height <= 0) {
    throw new Error('invalid_dimensions');
  }
  const largest = Math.max(width, height);
  if (largest <= maxSide) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxSide / largest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatOptimizationSummary(originalSize: number, optimizedSize: number): string {
  return `Foto optimizada: ${formatFileSize(originalSize)} → ${formatFileSize(optimizedSize)}`;
}

export function isSupportedImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true;
  return /\.(heic|heif)$/i.test(file.name);
}

export function getOptimizedFileName(originalName: string, mimeType: string): string {
  const base = originalName.replace(/\.[^.]+$/, '').trim() || 'producto';
  const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
  return `${base}.${ext}`;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function loadDrawable(
  file: File,
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement below (e.g. HEIC on browsers that decode via <img>).
    }
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image_decode_failed'));
      img.src = objectUrl;
    });
    return {
      source: image,
      width: image.naturalWidth || image.width,
      height: image.naturalHeight || image.height,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

/**
 * Compresses a product photo in the browser before upload:
 * - max 1200px on the largest side, preserving aspect ratio
 * - WebP at ~0.82 quality with JPEG fallback when WebP encoding is unsupported
 * - if the result is still heavy, retries at lower quality to target ~100-300 KB
 */
export async function compressProductImage(file: File): Promise<CompressedProductImage> {
  if (!isSupportedImageFile(file)) {
    throw new Error('unsupported_type');
  }
  const drawable = await loadDrawable(file);
  try {
    const target = calculateTargetDimensions(drawable.width, drawable.height);
    const canvas = document.createElement('canvas');
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas_unavailable');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(drawable.source, 0, 0, target.width, target.height);

    // Detect WebP encode support; fall back to JPEG otherwise (filling white for transparency).
    const probe = await canvasToBlob(canvas, 'image/webp', 0.8);
    const supportsWebp = Boolean(probe && probe.type === 'image/webp');
    if (!supportsWebp) {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, target.width, target.height);
      ctx.globalCompositeOperation = 'source-over';
    }

    const mimeType: 'image/webp' | 'image/jpeg' = supportsWebp ? 'image/webp' : 'image/jpeg';
    let bestBlob: Blob | null = supportsWebp ? probe : null;
    const qualities = supportsWebp ? FALLBACK_QUALITIES.slice(1) : FALLBACK_QUALITIES;

    if (!bestBlob || bestBlob.size > MAX_OPTIMIZED_BYTES) {
      for (const quality of qualities) {
        const blob = await canvasToBlob(canvas, mimeType, quality);
        if (blob && (!bestBlob || blob.size < bestBlob.size)) {
          bestBlob = blob;
        }
        if (bestBlob && bestBlob.size <= MAX_OPTIMIZED_BYTES) break;
      }
    }
    if (!bestBlob) throw new Error('compression_failed');

    const optimizedFile = new File([bestBlob], getOptimizedFileName(file.name, mimeType), {
      type: mimeType,
      lastModified: Date.now(),
    });
    return {
      file: optimizedFile,
      originalSize: file.size,
      optimizedSize: optimizedFile.size,
      width: target.width,
      height: target.height,
      mimeType,
    };
  } finally {
    drawable.cleanup();
  }
}
