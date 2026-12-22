import { AppError } from '@/lib/domain/errors';
import { getBusinessDateKey } from '@/lib/domain/time';
import {
  computeStoreOpenState,
  normalizeWeeklyBusinessHours,
  resolveStoreStatus,
} from '@/lib/domain/hours';
import { normalizeFullName, normalizePhone, cleanOptionalText } from '@/lib/domain/normalizers';
import { generateTrackingToken, generateUuid } from '@/lib/domain/ids';
import { computeLineTotalCents, computeUnitPriceCents } from '@/lib/domain/pricing';
import { buildWhatsAppMessage, buildWhatsAppUrl, type FulfillmentType, type PaymentMethod, type PaymentStatus } from '@/lib/domain/whatsapp';
import { getSiteUrl } from '@/lib/env';
import { logEvent } from '@/lib/api/log';
import { sendMakeWebhook, type WebhookDeps } from '@/lib/api/webhook';
import { parseWithSchema } from '@/lib/api/validation';
import {
  createProofSignedUrl,
  deleteStorageObject,
  PAYMENT_PROOFS_BUCKET,
  uploadPaymentProof,
  validateImageFile,
} from '@/lib/supabase/storage';
import type { CategoryRow, OptionGroupRow, OptionRow, ProductRow } from '@/lib/supabase/types';
import {
  orderCreatePayloadSchema,
  resolvePickupTimeForOrder,
  type OrderCreatePayload,
} from './ordering.schemas';
import type {
  OrderCreatedResponse,
  OrderItemOptionSnapshot,
  OrderItemSnapshot,
  OrderPublic,
} from './ordering.types';
import {
  createOrderAtomic,
  fetchOrderableMenuRows,
  fetchOrderByTrackingToken,
  fetchOrderChildren,
  fetchStoreSettingsForOrder,
} from './orders.repository';
import { toOrderPublic } from './order.mappers';
import { buildMakeWebhookPayload } from './make-webhook-payload';
import { TRACKING_TOKEN_REGEX } from '@/lib/domain/ids';

export interface CreateOrderInput {
  payload: unknown;
  proof: File | null;
  request?: Request;
  now?: Date;
  webhook?: WebhookDeps;
}

interface SelectedOptionSnapshot extends OrderItemOptionSnapshot {
  option: OptionRow;
  group: OptionGroupRow;
}

export async function createOrder(input: CreateOrderInput): Promise<OrderCreatedResponse> {
  const now = input.now ?? new Date();
  const payload: OrderCreatePayload = parseWithSchema(orderCreatePayloadSchema, input.payload);

  const settings = await fetchStoreSettingsForOrder().catch(() => {
    throw new AppError('INTERNAL_ERROR');
  });

  // Store gating: live DB state, weekly schedule, manual override and test mode in America/La_Paz.
  const availability = computeStoreOpenState(
    {
      acceptingOrders: settings.accepting_orders,
      storeStatus: resolveStoreStatus(settings.store_status),
      businessHours: normalizeWeeklyBusinessHours(settings.business_hours),
      testModeForceOpen: settings.test_mode_force_open === true,
    },
    now,
  );
  if (!availability.orderingAvailable) {
    throw new AppError('STORE_CLOSED');
  }

  // Delivery gating.
  if (payload.fulfillmentType === 'DELIVERY' && !settings.delivery_enabled) {
    throw new AppError('DELIVERY_UNAVAILABLE');
  }

  // Payment gating: QR configuration + proof validation.
  let validatedProof: ReturnType<typeof validateImageFile> | null = null;
  if (payload.paymentMethod === 'QR') {
    if (!settings.payment_qr_image_path) {
      throw new AppError('QR_NOT_CONFIGURED');
    }
    if (!input.proof) {
      throw new AppError('PROOF_REQUIRED');
    }
    validatedProof = validateImageFile(input.proof, true);
  } else if (input.proof) {
    throw new AppError('PROOF_UNEXPECTED');
  }

  const customerPhone = normalizePhone(payload.customerPhone);
  if (!customerPhone) {
    throw new AppError('VALIDATION_ERROR', undefined, {
      fieldErrors: { customerPhone: ['Ingresa un número boliviano válido (7 u 8 dígitos).'] },
    });
  }

  const rows = await fetchOrderableMenuRows().catch(() => {
    throw new AppError('INTERNAL_ERROR');
  });
  const categoryById = new Map<string, CategoryRow>(rows.categories.map((c) => [c.id, c]));
  const productById = new Map<string, ProductRow>(rows.products.map((p) => [p.id, p]));
  const optionById = new Map<string, OptionRow>(rows.options.map((o) => [o.id, o]));
  const groupsByProduct = new Map<string, OptionGroupRow[]>();
  const groupById = new Map<string, OptionGroupRow>();
  for (const group of rows.optionGroups) {
    groupById.set(group.id, group);
    const list = groupsByProduct.get(group.product_id) ?? [];
    list.push(group);
    groupsByProduct.set(group.product_id, list);
  }
  const optionsByGroup = new Map<string, OptionRow[]>();
  for (const option of rows.options) {
    const list = optionsByGroup.get(option.option_group_id) ?? [];
    list.push(option);
    optionsByGroup.set(option.option_group_id, list);
  }

  const snapshots: OrderItemSnapshot[] = [];
  const rpcItems: Array<Record<string, unknown>> = [];
  const priceMismatches: Array<{
    index: number;
    expectedUnitPriceCents: number;
    currentUnitPriceCents: number;
  }> = [];
  let subtotalCents = 0;

  payload.items.forEach((item, index) => {
    const product = productById.get(item.productId);
    const category = product ? categoryById.get(product.category_id) : undefined;
    if (!product || !category || !product.is_available) {
      throw new AppError('ITEM_UNAVAILABLE', undefined, { details: { index, productId: item.productId } });
    }

    const productGroups = groupsByProduct.get(product.id) ?? [];
    const productGroupIds = new Set(productGroups.map((group) => group.id));
    const requestedOptions = new Map<string, OptionRow>();

    for (const optionId of item.optionIds) {
      const option = optionById.get(optionId);
      if (!option) {
        throw new AppError('OPTION_UNAVAILABLE', undefined, { details: { index, optionId } });
      }
      const group = groupById.get(option.option_group_id);
      if (!group || !productGroupIds.has(group.id)) {
        throw new AppError('INVALID_SELECTION', undefined, {
          details: { index, optionId, rule: 'wrong_product' },
        });
      }
      if (!option.is_available) {
        throw new AppError('OPTION_UNAVAILABLE', undefined, { details: { index, optionId } });
      }
      requestedOptions.set(option.id, option);
    }

    const selectedByGroup = new Map<string, OptionRow[]>();
    for (const option of requestedOptions.values()) {
      const list = selectedByGroup.get(option.option_group_id) ?? [];
      list.push(option);
      selectedByGroup.set(option.option_group_id, list);
    }

    // Apply defaults only when the group was omitted and a default option exists.
    for (const group of productGroups) {
      const selected = selectedByGroup.get(group.id) ?? [];
      if (selected.length === 0) {
        const defaultOption = (optionsByGroup.get(group.id) ?? []).find(
          (option) => option.is_default && option.is_available,
        );
        if (defaultOption && group.max_selections >= 1) {
          selectedByGroup.set(group.id, [defaultOption]);
        }
      }
    }

    const selectedSnapshotOptions: SelectedOptionSnapshot[] = [];
    for (const group of productGroups) {
      const selected = selectedByGroup.get(group.id) ?? [];
      if (selected.length < group.min_selections || selected.length > group.max_selections) {
        throw new AppError('INVALID_SELECTION', undefined, {
          details: { index, groupId: group.id, rule: 'selection_count' },
        });
      }
      if (group.selection_type === 'SINGLE' && selected.length > 1) {
        throw new AppError('INVALID_SELECTION', undefined, {
          details: { index, groupId: group.id, rule: 'single' },
        });
      }
      for (const option of selected) {
        selectedSnapshotOptions.push({
          id: generateUuid(),
          optionId: option.id,
          optionName: option.name,
          priceDeltaCents: option.price_delta_cents,
          option,
          group,
        });
      }
    }

    const unitPriceCents = computeUnitPriceCents(
      product.base_price_cents,
      selectedSnapshotOptions.map((option) => option.priceDeltaCents),
    );
    const lineTotalCents = computeLineTotalCents(unitPriceCents, item.quantity);
    subtotalCents += lineTotalCents;

    if (
      item.expectedUnitPriceCents !== undefined &&
      item.expectedUnitPriceCents !== unitPriceCents
    ) {
      priceMismatches.push({
        index,
        expectedUnitPriceCents: item.expectedUnitPriceCents,
        currentUnitPriceCents: unitPriceCents,
      });
    }

    const itemNote = cleanOptionalText(item.notes);
    const snapshot: OrderItemSnapshot = {
      id: generateUuid(),
      productId: product.id,
      productName: product.name,
      unitPriceCents,
      quantity: item.quantity,
      lineTotalCents,
      notes: itemNote,
      options: selectedSnapshotOptions.map((option) => ({
        id: option.id,
        optionId: option.optionId,
        optionName: option.optionName,
        priceDeltaCents: option.priceDeltaCents,
      })),
    };
    snapshots.push(snapshot);
    rpcItems.push({
      id: snapshot.id,
      productId: snapshot.productId,
      productName: snapshot.productName,
      unitPriceCents: snapshot.unitPriceCents,
      quantity: snapshot.quantity,
      lineTotalCents: snapshot.lineTotalCents,
      notes: snapshot.notes,
      options: snapshot.options,
    });
  });

  const totalCents = subtotalCents;
  if (priceMismatches.length > 0 || (payload.expectedTotalCents !== undefined && payload.expectedTotalCents !== totalCents)) {
    throw new AppError('PRICE_CHANGED', undefined, {
      details: {
        expectedTotalCents: payload.expectedTotalCents ?? totalCents,
        currentTotalCents: totalCents,
        items: priceMismatches,
      },
    });
  }

  const orderId = generateUuid();
  const trackingToken = generateTrackingToken();
  const initialEventId = generateUuid();
  const paymentStatus: PaymentStatus =
    payload.paymentMethod === 'QR' ? 'PAYMENT_SUBMITTED' : 'UNPAID';
  let proofPath: string | null = null;
  let proofMime: string | null = null;
  let proofSize: number | null = null;
  let proofUploadedAt: string | null = null;

  if (payload.paymentMethod === 'QR' && input.proof && validatedProof) {
    try {
      proofPath = await uploadPaymentProof(orderId, generateUuid(), input.proof, validatedProof);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('UPLOAD_FAILED');
    }
    proofMime = validatedProof.mime;
    proofSize = validatedProof.size;
    proofUploadedAt = now.toISOString();
  }

  // Pickup time is confirmed by the store: always store "Por confirmar" for PICKUP.
  const pickupTime = resolvePickupTimeForOrder(payload.fulfillmentType);
  const deliveryReference =
    payload.fulfillmentType === 'DELIVERY' ? cleanOptionalText(payload.deliveryReference) : null;
  const notes = cleanOptionalText(payload.notes);
  const customerName = normalizeFullName(payload.customerName);
  const businessDateKey = getBusinessDateKey(now);

  let rpcResult;
  try {
    rpcResult = await createOrderAtomic({
      id: orderId,
      businessDateKey,
      trackingToken,
      customerName,
      customerPhone,
      fulfillmentType: payload.fulfillmentType,
      pickupTime,
      deliveryReference,
      notes,
      paymentMethod: payload.paymentMethod,
      paymentStatus,
      subtotalCents,
      totalCents,
      paymentProofPath: proofPath,
      paymentProofMimeType: proofMime,
      paymentProofSizeBytes: proofSize,
      paymentProofUploadedAt: proofUploadedAt,
      initialEventId,
      items: rpcItems,
    });
  } catch (error) {
    if (proofPath) await deleteStorageObject(PAYMENT_PROOFS_BUCKET, proofPath);
    logEvent('error', 'order_create_failed', {
      reason: error instanceof Error ? error.message : 'unknown',
    });
    throw new AppError('INTERNAL_ERROR');
  }

  const trackingUrl = `${getSiteUrl(input.request)}/order/${trackingToken}`;
  const whatsappMessage = buildWhatsAppMessage({
    customerName,
    orderNumber: rpcResult.orderNumber,
    totalCents,
    fulfillmentType: payload.fulfillmentType as FulfillmentType,
    pickupTime,
    deliveryReference,
    paymentMethod: payload.paymentMethod as PaymentMethod,
    paymentStatus,
    trackingUrl,
  });
  const whatsappUrl = buildWhatsAppUrl(settings.whatsapp_number, whatsappMessage);

  const response: OrderCreatedResponse = {
    id: orderId,
    orderNumber: rpcResult.orderNumber,
    status: 'RECEIVED',
    paymentMethod: payload.paymentMethod,
    paymentStatus,
    fulfillmentType: payload.fulfillmentType,
    pickupTime,
    deliveryReference,
    notes,
    currency: 'BOB',
    subtotalCents,
    totalCents,
    createdAt: rpcResult.createdAt,
    updatedAt: rpcResult.updatedAt,
    statusUpdatedAt: rpcResult.statusUpdatedAt,
    items: snapshots,
    statusEvents: [
      {
        id: initialEventId,
        fromStatus: null,
        toStatus: 'RECEIVED',
        reason: null,
        createdAt: rpcResult.createdAt,
      },
    ],
    trackingToken,
    trackingUrl,
    whatsappUrl,
  };

  logEvent('info', 'order_created', {
    orderId,
    orderNumber: rpcResult.orderNumber,
    totalCents,
    paymentMethod: payload.paymentMethod,
    paymentStatus,
    fulfillmentType: payload.fulfillmentType,
  });

  // Best-effort Make webhook: never fails or rolls back the committed order.
  const proofUrlForWebhook =
    proofPath && payload.paymentMethod === 'QR'
      ? await createProofSignedUrl(proofPath, 86400)
      : null;
  const webhookPayload = buildMakeWebhookPayload({
    orderId,
    orderNumber: rpcResult.orderNumber,
    createdAt: rpcResult.createdAt,
    status: 'RECEIVED',
    paymentMethod: payload.paymentMethod,
    paymentStatus,
    fulfillmentType: payload.fulfillmentType,
    pickupTime,
    deliveryReference,
    notes,
    customerName,
    customerPhone,
    subtotalCents,
    totalCents,
    currency: 'BOB',
    items: snapshots.map((item) => ({
      productName: item.productName,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.lineTotalCents,
      notes: item.notes,
      options: item.options.map((option) => ({
        optionName: option.optionName,
        priceDeltaCents: option.priceDeltaCents,
      })),
    })),
    trackingUrl,
    whatsappUrl,
    hasPaymentProof: Boolean(proofPath),
    paymentProofUrl: proofUrlForWebhook,
  });
  // Awaited before returning so Vercel serverless does not cut the fetch short.
  // sendMakeWebhook catches all errors internally and never throws.
  await sendMakeWebhook(webhookPayload, {
    ...input.webhook,
    orderId,
    orderNumber: rpcResult.orderNumber,
  });

  return response;
}

export async function getOrderByTrackingToken(token: string): Promise<OrderPublic> {
  if (!TRACKING_TOKEN_REGEX.test(token)) {
    throw new AppError('ORDER_NOT_FOUND');
  }
  let order;
  try {
    order = await fetchOrderByTrackingToken(token);
  } catch {
    throw new AppError('INTERNAL_ERROR');
  }
  if (!order) throw new AppError('ORDER_NOT_FOUND');
  try {
    const [children, settings] = await Promise.all([
      fetchOrderChildren(order.id),
      fetchStoreSettingsForOrder(),
    ]);
    return toOrderPublic(
      order,
      children.items,
      children.optionsByItem,
      children.events,
      settings.whatsapp_number,
    );
  } catch {
    throw new AppError('INTERNAL_ERROR');
  }
}
