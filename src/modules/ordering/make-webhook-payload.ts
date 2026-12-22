export const DEFAULT_PUBLIC_SITE_URL = 'https://nuna-coffee.vercel.app';

export interface MakeWebhookItemInput {
  productName: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  notes: string | null;
  options: Array<{ optionName: string; priceDeltaCents: number }>;
}

export interface MakeWebhookPayloadInput {
  orderId: string;
  orderNumber: string;
  createdAt: string;
  status: 'RECEIVED';
  paymentMethod: 'CASH_ON_PICKUP' | 'QR';
  paymentStatus: 'UNPAID' | 'PAYMENT_SUBMITTED' | 'PAID';
  fulfillmentType: 'PICKUP' | 'DELIVERY';
  pickupTime: string | null;
  deliveryReference: string | null;
  notes: string | null;
  customerName: string;
  customerPhone: string;
  subtotalCents: number;
  totalCents: number;
  currency: 'BOB';
  items: MakeWebhookItemInput[];
  trackingUrl: string;
  whatsappUrl: string;
  hasPaymentProof: boolean;
  paymentProofUrl: string | null;
  siteBaseUrl?: string;
}

export function resolvePublicSiteBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (configured || DEFAULT_PUBLIC_SITE_URL).replace(/\/+$/, '');
}

export function buildItemsSummary(items: MakeWebhookItemInput[]): string {
  return items
    .map((item) => {
      const options = item.options.map((option) => option.optionName).join(', ');
      return `${item.quantity} × ${item.productName}${options ? ` (${options})` : ''}`;
    })
    .join('; ');
}

export function buildAdminOrderUrl(orderId: string, siteBaseUrl?: string): string {
  const base = (siteBaseUrl?.trim() || resolvePublicSiteBaseUrl()).replace(/\/+$/, '');
  return `${base}/admin/orders/${orderId}`;
}

/**
 * Builds the Make.com webhook JSON payload. Top-level convenience fields are
 * included alongside the full nested `order` object for backwards compatibility.
 */
export function buildMakeWebhookPayload(input: MakeWebhookPayloadInput): Record<string, unknown> {
  const totalBs = Number((input.totalCents / 100).toFixed(2));
  const itemsSummary = buildItemsSummary(input.items);
  const adminUrl = buildAdminOrderUrl(input.orderId, input.siteBaseUrl);

  return {
    event: 'order.created',
    sentAt: new Date().toISOString(),
    orderNumber: input.orderNumber,
    orderId: input.orderId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    fulfillmentType: input.fulfillmentType,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
    totalBs,
    totalCents: input.totalCents,
    itemsSummary,
    adminUrl,
    order: {
      id: input.orderId,
      orderId: input.orderId,
      orderNumber: input.orderNumber,
      createdAt: input.createdAt,
      status: input.status,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentStatus,
      fulfillmentType: input.fulfillmentType,
      pickupTime: input.pickupTime,
      deliveryReference: input.deliveryReference,
      notes: input.notes,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      subtotalCents: input.subtotalCents,
      totalCents: input.totalCents,
      totalBs,
      currency: input.currency,
      items: input.items,
      itemsSummary,
      trackingUrl: input.trackingUrl,
      whatsappUrl: input.whatsappUrl,
      hasPaymentProof: input.hasPaymentProof,
      paymentProofUrl: input.paymentProofUrl,
      adminUrl,
    },
  };
}
