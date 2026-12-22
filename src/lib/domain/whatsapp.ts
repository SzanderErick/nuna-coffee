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

export interface TrackingWhatsAppInput {
  customerName: string;
  orderNumber: string;
  items: Array<{
    productName: string;
    quantity: number;
    options?: Array<{ optionName: string }>;
  }>;
  totalCents: number;
}

export function buildItemsSummary(
  items: TrackingWhatsAppInput['items'],
): string {
  return items
    .map((item) => {
      const options = (item.options ?? []).map((option) => option.optionName).join(', ');
      return `${item.quantity} × ${item.productName}${options ? ` (${options})` : ''}`;
    })
    .join(', ');
}

export function buildTrackingWhatsAppMessage(input: TrackingWhatsAppInput): string {
  const itemsSummary = buildItemsSummary(input.items);
  const totalBs = (input.totalCents / 100).toFixed(2);
  const summaryPart = itemsSummary ? ` (${itemsSummary})` : '';
  return `Hola, soy ${input.customerName}. Hice el pedido ${input.orderNumber}${summaryPart} por un total de ${totalBs} Bs. Te escribo porque tengo una consulta o inconveniente con mi pedido.`;
}

export function buildTrackingWhatsAppUrl(
  whatsappNumber: string,
  input: TrackingWhatsAppInput,
): string {
  const digits = toWhatsAppDigits(whatsappNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(buildTrackingWhatsAppMessage(input))}`;
}
