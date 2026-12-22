import { formatBs } from './money';
import { toWhatsAppDigits } from './normalizers';

export type FulfillmentType = 'PICKUP' | 'DELIVERY';
export type PaymentMethod = 'CASH_ON_PICKUP' | 'QR';
export type PaymentStatus = 'UNPAID' | 'PAYMENT_SUBMITTED' | 'PAID';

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
  QR: 'Pago por QR - comprobante enviado',
};

export function buildWhatsAppMessage(input: WhatsAppOrderMessageInput): string {
  const fulfillment =
    input.fulfillmentType === 'PICKUP'
      ? `Lo recogeré a las ${input.pickupTime ?? ''}.`.trim()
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
