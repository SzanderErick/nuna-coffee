export type ErrorCode =
  | 'BAD_REQUEST'
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'PRODUCT_NOT_FOUND'
  | 'ORDER_NOT_FOUND'
  | 'CATEGORY_NOT_FOUND'
  | 'OPTION_GROUP_NOT_FOUND'
  | 'OPTION_NOT_FOUND'
  | 'STORE_CLOSED'
  | 'DELIVERY_UNAVAILABLE'
  | 'QR_NOT_CONFIGURED'
  | 'ITEM_UNAVAILABLE'
  | 'OPTION_UNAVAILABLE'
  | 'INVALID_SELECTION'
  | 'CART_LIMIT_EXCEEDED'
  | 'PRICE_CHANGED'
  | 'INVALID_TRANSITION'
  | 'ORDER_CANCELLED'
  | 'ORDER_NOT_DELETABLE'
  | 'SLUG_CONFLICT'
  | 'CATEGORY_HAS_PRODUCTS'
  | 'INVALID_SELECTION_RULES'
  | 'INVALID_DEFAULT_OPTION'
  | 'DEFAULT_OPTION_CONFLICT'
  | 'INVALID_IMAGE_URL'
  | 'PROOF_REQUIRED'
  | 'PROOF_INVALID'
  | 'PROOF_UNEXPECTED'
  | 'TOO_MANY_REQUESTS'
  | 'UPLOAD_FAILED'
  | 'INTERNAL_ERROR';

export const ERROR_STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  VALIDATION_ERROR: 422,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  PRODUCT_NOT_FOUND: 404,
  ORDER_NOT_FOUND: 404,
  CATEGORY_NOT_FOUND: 404,
  OPTION_GROUP_NOT_FOUND: 404,
  OPTION_NOT_FOUND: 404,
  STORE_CLOSED: 409,
  DELIVERY_UNAVAILABLE: 409,
  QR_NOT_CONFIGURED: 409,
  ITEM_UNAVAILABLE: 409,
  OPTION_UNAVAILABLE: 409,
  INVALID_SELECTION: 409,
  CART_LIMIT_EXCEEDED: 409,
  PRICE_CHANGED: 409,
  INVALID_TRANSITION: 409,
  ORDER_CANCELLED: 409,
  ORDER_NOT_DELETABLE: 409,
  SLUG_CONFLICT: 409,
  CATEGORY_HAS_PRODUCTS: 409,
  INVALID_SELECTION_RULES: 422,
  INVALID_DEFAULT_OPTION: 422,
  DEFAULT_OPTION_CONFLICT: 422,
  INVALID_IMAGE_URL: 422,
  PROOF_REQUIRED: 422,
  PROOF_INVALID: 422,
  PROOF_UNEXPECTED: 422,
  TOO_MANY_REQUESTS: 429,
  UPLOAD_FAILED: 500,
  INTERNAL_ERROR: 500,
};

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  BAD_REQUEST: 'La solicitud no es válida.',
  VALIDATION_ERROR: 'Revisa los campos marcados.',
  UNAUTHENTICATED: 'Inicia sesión para continuar.',
  INVALID_CREDENTIALS: 'Correo o contraseña incorrectos.',
  FORBIDDEN: 'No tienes permisos para esta acción.',
  NOT_FOUND: 'Recurso no encontrado.',
  PRODUCT_NOT_FOUND: 'Producto no encontrado.',
  ORDER_NOT_FOUND: 'Pedido no encontrado.',
  CATEGORY_NOT_FOUND: 'Categoría no encontrada.',
  OPTION_GROUP_NOT_FOUND: 'Grupo de opciones no encontrado.',
  OPTION_NOT_FOUND: 'Opción no encontrada.',
  STORE_CLOSED: 'La tienda no está recibiendo pedidos en este momento.',
  DELIVERY_UNAVAILABLE: 'El delivery no está disponible en este momento. Elige recojo en tienda.',
  QR_NOT_CONFIGURED: 'El pago por QR no está disponible por ahora. Elige efectivo al recoger.',
  ITEM_UNAVAILABLE: 'Uno de los productos ya no está disponible.',
  OPTION_UNAVAILABLE: 'Una de las opciones seleccionadas ya no está disponible.',
  INVALID_SELECTION: 'Revisa las opciones seleccionadas de tu pedido.',
  CART_LIMIT_EXCEEDED: 'Tu carrito supera el límite permitido.',
  PRICE_CHANGED: 'Los precios del menú cambiaron. Revisa tu pedido antes de confirmar.',
  INVALID_TRANSITION: 'El pedido ya fue actualizado por otra persona.',
  ORDER_CANCELLED: 'No se puede cambiar el pago de un pedido cancelado.',
  ORDER_NOT_DELETABLE:
    'Solo se pueden eliminar pedidos del historial que estén completados y pagados o cancelados.',
  SLUG_CONFLICT: 'Ya existe un elemento con ese slug.',
  CATEGORY_HAS_PRODUCTS:
    'No se puede eliminar la categoría porque tiene productos asociados. Elimínalos o muévelos primero.',
  INVALID_SELECTION_RULES: 'Las reglas de selección de opciones no son válidas.',
  INVALID_DEFAULT_OPTION: 'Una opción por defecto solo es válida en grupos de selección única.',
  DEFAULT_OPTION_CONFLICT: 'Solo puede haber una opción por defecto por grupo.',
  INVALID_IMAGE_URL: 'La URL de la imagen debe ser http o https.',
  PROOF_REQUIRED: 'Adjunta tu comprobante de pago para continuar.',
  PROOF_INVALID: 'El comprobante debe ser una imagen JPG, PNG o WebP de hasta 5 MB.',
  PROOF_UNEXPECTED: 'El pago en efectivo no debe incluir comprobante.',
  TOO_MANY_REQUESTS: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
  UPLOAD_FAILED: 'No se pudo subir la imagen. Inténtalo de nuevo.',
  INTERNAL_ERROR: 'Ocurrió un error inesperado. Inténtalo de nuevo.',
};

export interface ErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    fieldErrors?: Record<string, string[]>;
    details?: Record<string, unknown>;
  };
}

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fieldErrors?: Record<string, string[]>;
  readonly details?: Record<string, unknown>;

  constructor(
    code: ErrorCode,
    message?: string,
    options?: {
      fieldErrors?: Record<string, string[]>;
      details?: Record<string, unknown>;
      status?: number;
    },
  ) {
    super(message ?? ERROR_MESSAGES[code]);
    this.name = 'AppError';
    this.code = code;
    this.status = options?.status ?? ERROR_STATUS[code];
    this.fieldErrors = options?.fieldErrors;
    this.details = options?.details;
  }
}

export function toErrorBody(error: AppError): ErrorBody {
  return {
    error: {
      code: error.code,
      message: error.message,
      ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
      ...(error.details ? { details: error.details } : {}),
    },
  };
}
