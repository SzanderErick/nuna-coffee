import { ApiError } from '@/lib/api/client';

export function adminErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'INVALID_TRANSITION':
        return 'El pedido ya fue actualizado por otra persona. Actualizamos el tablero.';
      case 'ORDER_CANCELLED':
        return 'No se puede cambiar el pago de un pedido cancelado.';
      case 'ORDER_NOT_DELETABLE':
        return 'Solo se pueden eliminar pedidos del historial que estén completados y pagados o cancelados.';
      case 'UNAUTHENTICATED':
        return 'Tu sesión expiró. Inicia sesión nuevamente.';
      case 'FORBIDDEN':
        return 'No tienes permisos para esta acción.';
      case 'VALIDATION_ERROR':
        return error.fieldErrors?.reason?.[0] ?? error.message;
      case 'TOO_MANY_REQUESTS':
        return 'Demasiadas acciones seguidas. Espera un momento.';
      default:
        return error.message;
    }
  }
  return 'No pudimos completar la acción. Inténtalo de nuevo.';
}
