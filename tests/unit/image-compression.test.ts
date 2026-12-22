import { describe, expect, it } from 'vitest';
import {
  calculateTargetDimensions,
  formatFileSize,
  formatOptimizationSummary,
  getOptimizedFileName,
  isSupportedImageFile,
} from '@/modules/admin-menu/imageCompression';
import { extractProductImagePath } from '@/lib/supabase/storage';

describe('product image compression helpers', () => {
  it('resizes preserving aspect ratio with a max side of 1200px and never upscales', () => {
    expect(calculateTargetDimensions(4000, 3000)).toEqual({ width: 1200, height: 900 });
    expect(calculateTargetDimensions(3000, 4000)).toEqual({ width: 900, height: 1200 });
    expect(calculateTargetDimensions(2400, 2400)).toEqual({ width: 1200, height: 1200 });
    expect(calculateTargetDimensions(800, 600)).toEqual({ width: 800, height: 600 });
    expect(() => calculateTargetDimensions(0, 100)).toThrow();
  });

  it('formats original and optimized sizes for the UI summary', () => {
    expect(formatFileSize(4.2 * 1024 * 1024)).toBe('4.2 MB');
    expect(formatFileSize(180 * 1024)).toBe('180 KB');
    expect(formatFileSize(1024 * 1024)).toBe('1.0 MB');
    expect(formatOptimizationSummary(4.2 * 1024 * 1024, 180 * 1024)).toBe(
      'Foto optimizada: 4.2 MB → 180 KB',
    );
  });

  it('accepts images incl. HEIC/HEIF and produces WebP/JPEG filenames', () => {
    expect(isSupportedImageFile(new File(['x'], 'photo.jpg', { type: 'image/jpeg' }))).toBe(true);
    expect(isSupportedImageFile(new File(['x'], 'photo.HEIC', { type: 'image/heic' }))).toBe(true);
    expect(
      isSupportedImageFile(new File(['x'], 'photo.heif', { type: 'application/octet-stream' })),
    ).toBe(true);
    expect(isSupportedImageFile(new File(['x'], 'doc.pdf', { type: 'application/pdf' }))).toBe(false);
    expect(getOptimizedFileName('foto.HEIC', 'image/webp')).toBe('foto.webp');
    expect(getOptimizedFileName('foto.png', 'image/jpeg')).toBe('foto.jpg');
    expect(getOptimizedFileName('.jpg', 'image/webp')).toBe('producto.webp');
  });

  it('extracts only product-images bucket paths from public URLs', () => {
    expect(
      extractProductImagePath(
        'https://abc.supabase.co/storage/v1/object/public/product-images/products/p1/img.webp?v=1',
      ),
    ).toBe('products/p1/img.webp');
    expect(
      extractProductImagePath(
        'https://abc.supabase.co/storage/v1/object/public/payment-qr/current.png',
      ),
    ).toBeNull();
    expect(extractProductImagePath('https://cdn.example.com/foto.jpg')).toBeNull();
    expect(extractProductImagePath(null)).toBeNull();
  });
});
