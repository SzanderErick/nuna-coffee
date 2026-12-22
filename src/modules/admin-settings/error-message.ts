import { ApiError } from '@/lib/api/client';

export function adminSettingsErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'PROOF_INVALID':
      case 'PROOF_REQUIRED':
        return 'La imagen debe ser JPG, PNG o WebP de hasta 5 MB.';
      case 'UPLOAD_FAILED':
        return 'No se pudo subir la imagen. La configuración anterior se mantiene.';
      case 'VALIDATION_ERROR': {
        const first = error.fieldErrors ? Object.values(error.fieldErrors).flat()[0] : undefined;
        return first ?? error.message;
      }
      case 'UNAUTHENTICATED':
        return 'Tu sesión expiró. Inicia sesión nuevamente.';
      case 'FORBIDDEN':
        return 'No tienes permisos para esta acción.';
      case 'INTERNAL_ERROR':
        return 'No se pudo guardar el cambio. Revisa la configuración de Supabase e inténtalo de nuevo.';
      default:
        return error.message;
    }
  }
  return 'No se pudo completar la acción. Inténtalo de nuevo.';
}
