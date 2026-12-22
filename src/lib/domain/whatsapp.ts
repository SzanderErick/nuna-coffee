import { formatBs } from './money';
import { toWhatsAppDigits } from './normalizers';

export type FulfillmentType = 'PICKUP' | 'DELIVERY';
export type PaymentMethod = 'CASH_ON_PICKUP' | 'QR';
export type PaymentStatus = 'UNPAID' | 'PAYMENT_SUBMITTED' | 'PAID';

export const PICKUP_TIME_PENDING = 'Por confirmar';

export const STORE_CONTACT_MESSAGE =
  'Hola Nuna Coffee, tengo una consulta sobre el menú o los pedidos.';

export interface WhatsAppOrderMessageInput {
  customerName: string;
  orderNumber: string;
  totalCents: number;
  fulfillmentType: FulfillmentType;
  pickupTime?: string | null;
  deliveryReference?: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  trackingUrl: string;
}

const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  UNPAID: 'Pendiente de pago',
  PAYMENT_SUBMITTED: 'Comprobante enviado',
  PAID: 'Pagado',
};

const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH_ON_PICKUP: 'Efectivo al recoger',
  QR: 'Pago por QR',
};

export function buildWhatsAppMessage(input: WhatsAppOrderMessageInput): string {
  const pickupPending =
    !input.pickupTime || input.pickupTime.trim().length === 0 || input.pickupTime === PICKUP_TIME_PENDING;
  const fulfillment =
    input.fulfillmentType === 'PICKUP'
      ? pickupPending
        ? 'Pasaré a recogerlo al local (hora por confirmar por el local).'
        : `Lo recogeré a las ${input.pickupTime}.`
      : `Delivery a: ${input.deliveryReference ?? ''}.`.trim();
  const payment = `${PAYMENT_METHOD_LABEL[input.paymentMethod]} (${PAYMENT_STATUS_LABEL[input.paymentStatus]}).`;
  return [
    `Hola Nuna Coffee, soy ${input.customerName}. Acabo de realizar el pedido ${input.orderNumber} por ${formatBs(input.totalCents)}.`,
    fulfillment,
    `Pago: ${payment}`,
    `Seguimiento: ${input.trackingUrl}`,
  ].join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = toWhatsAppDigits(whatsappNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Generic store contact URL (Hero, Footer, About, store banner, etc.). */
export function buildStoreContactWhatsAppUrl(whatsappNumber: string): string {
  return buildWhatsAppUrl(whatsappNumber, STORE_CONTACT_MESSAGE);
}

export interface TrackingWhatsAppInput {
  customerName: string;
  orderNumber: string;
  totalCents: number;
  fulfillmentType: FulfillmentType;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  trackingUrl: string;
}

export interface SummaryItemInput {
  productName: string;
  quantity: number;
  options?: Array<{ optionName: string }>;
}

export function buildItemsSummary(items: SummaryItemInput[]): string {
  return items
    .map((item) => {
      const options = (item.options ?? []).map((option) => option.optionName).join(', ');
      return `${item.quantity} × ${item.productName}${options ? ` (${options})` : ''}`;
    })
    .join(', ');
}

export function buildTrackingWhatsAppMessage(input: TrackingWhatsAppInput): string {
  const totalBs = (input.totalCents / 100).toFixed(2);
  const fulfillmentLine =
    input.fulfillmentType === 'PICKUP'
      ? 'Pasaré a recogerlo al local (hora por confirmar por el local).'
      : 'Lo pedí a domicilio (hora de entrega por confirmar por el local).';
  return `Hola Nuna Coffee, soy ${input.customerName}. Acabo de realizar el pedido ${input.orderNumber} por Bs ${totalBs}. ${fulfillmentLine} Pago: ${PAYMENT_METHOD_LABEL[input.paymentMethod]} (${PAYMENT_STATUS_LABEL[input.paymentStatus]}). Seguimiento: ${input.trackingUrl}`;
}

export function buildTrackingWhatsAppUrl(
  whatsappNumber: string,
  input: TrackingWhatsAppInput,
): string {
  const digits = toWhatsAppDigits(whatsappNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(buildTrackingWhatsAppMessage(input))}`;
}
