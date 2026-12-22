import { ApiError } from '@/lib/api/client';

export function adminMenuErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'SLUG_CONFLICT':
        return error.fieldErrors?.slug?.[0] ?? 'Ya existe un elemento con ese slug.';
      case 'INVALID_SELECTION_RULES':
        return 'Las reglas de selección de opciones no son válidas para este tipo de grupo.';
      case 'INVALID_DEFAULT_OPTION':
        return 'Una opción por defecto solo es válida en grupos de selección única.';
      case 'DEFAULT_OPTION_CONFLICT':
        return 'Solo puede haber una opción por defecto por grupo.';
      case 'INVALID_IMAGE_URL':
        return 'La URL de la imagen debe ser http o https.';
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
