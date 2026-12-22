import { AppError } from '@/lib/domain/errors';
import { getSupabaseAdmin } from './admin';

export const PAYMENT_QR_BUCKET = 'payment-qr';
export const PAYMENT_PROOFS_BUCKET = 'payment-proofs';
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIME)[number];

export interface ValidatedImage {
  mime: AllowedImageMime;
  ext: 'jpg' | 'png' | 'webp';
  size: number;
}

export function validateImageFile(file: File | null, required = true): ValidatedImage {
  if (!file || file.size === 0) {
    if (required) throw new AppError('PROOF_REQUIRED');
    throw new AppError('PROOF_INVALID');
  }
  if (!ALLOWED_IMAGE_MIME.includes(file.type as AllowedImageMime)) {
    throw new AppError('PROOF_INVALID');
  }
  if (file.size < 1 || file.size > MAX_IMAGE_BYTES) {
    throw new AppError('PROOF_INVALID');
  }
  const mime = file.type as AllowedImageMime;
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  return { mime, ext, size: file.size };
}

export async function uploadPaymentProof(
  orderId: string,
  proofId: string,
  file: File,
  validated: ValidatedImage,
): Promise<string> {
  const path = `orders/${orderId}/${proofId}.${validated.ext}`;
  const supabase = getSupabaseAdmin();
  const bytes = await file.arrayBuffer();
  const { error } = await supabase.storage
    .from(PAYMENT_PROOFS_BUCKET)
    .upload(path, bytes, { contentType: validated.mime, upsert: false });
  if (error) throw new AppError('UPLOAD_FAILED');
  return path;
}

export async function deleteStorageObject(bucket: string, path: string): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.storage.from(bucket).remove([path]);
  } catch {
    // best-effort cleanup
  }
}

export async function createProofSignedUrl(path: string, ttlSeconds: number): Promise<string | null> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.storage
      .from(PAYMENT_PROOFS_BUCKET)
      .createSignedUrl(path, ttlSeconds);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  } catch {
    return null;
  }
}

export async function uploadPaymentQr(
  file: File,
  validated: ValidatedImage,
): Promise<{ path: string; publicUrl: string }> {
  const path = `current.${validated.ext}`;
  const supabase = getSupabaseAdmin();
  const bytes = await file.arrayBuffer();
  const { error } = await supabase.storage
    .from(PAYMENT_QR_BUCKET)
    .upload(path, bytes, { contentType: validated.mime, upsert: true });
  if (error) throw new AppError('UPLOAD_FAILED');
  const { data } = supabase.storage.from(PAYMENT_QR_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) throw new AppError('UPLOAD_FAILED');
  return { path, publicUrl: data.publicUrl };
}
