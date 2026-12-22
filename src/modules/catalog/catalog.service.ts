import { AppError } from '@/lib/domain/errors';
import {
  ADDRESS,
  BUSINESS_HOURS,
  computeStoreOpenState,
  formatWeeklyHoursSummary,
  normalizeWeeklyBusinessHours,
  resolveStoreStatus,
} from '@/lib/domain/hours';
import { getSiteUrl } from '@/lib/env';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { withStoreControls } from '@/lib/supabase/store-controls';
import type {
  CategoryRow,
  OptionGroupRow,
  OptionRow,
  ProductRow,
  StoreSettingsRow,
} from '@/lib/supabase/types';
import type {
  MenuResponse,
  PublicCategory,
  PublicProduct,
  PublicStoreStatus,
} from './catalog.types';

export async function fetchStoreSettingsRow(): Promise<StoreSettingsRow> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (error || !data) {
    throw new AppError('INTERNAL_ERROR', 'No se pudo cargar la configuración de la tienda.');
  }
  return withStoreControls(data as StoreSettingsRow);
}

export function buildPublicStoreStatus(
  settings: StoreSettingsRow,
  now: Date = new Date(),
): PublicStoreStatus {
  const businessHours = normalizeWeeklyBusinessHours(settings.business_hours);
  const state = computeStoreOpenState(
    {
      acceptingOrders: settings.accepting_orders,
      storeStatus: resolveStoreStatus(settings.store_status),
      businessHours,
      testModeForceOpen: settings.test_mode_force_open === true,
    },
    now,
  );
  let qrUrl = settings.payment_qr_image_url;
  if (qrUrl && settings.payment_qr_updated_at) {
    const version = new Date(settings.payment_qr_updated_at).getTime();
    const separator = qrUrl.includes('?') ? '&' : '?';
    qrUrl = `${qrUrl}${separator}v=${version}`;
  }
  return {
    storeName: settings.store_name,
    address: ADDRESS,
    whatsappNumber: settings.whatsapp_number,
    hours: {
      morning: { ...BUSINESS_HOURS.morning },
      afternoon: { ...BUSINESS_HOURS.afternoon },
      timezone: BUSINESS_HOURS.timezone,
      utcOffset: BUSINESS_HOURS.utcOffset,
    },
    weeklyHours: businessHours,
    hoursSummary: formatWeeklyHoursSummary(businessHours),
    isOpenNow: state.isOpenNow,
    acceptingOrders: settings.accepting_orders,
    orderingAvailable: state.orderingAvailable,
    deliveryEnabled: settings.delivery_enabled,
    paymentQrImageUrl: qrUrl,
    paymentQrUpdatedAt: settings.payment_qr_updated_at,
    creator: {
      name: settings.creator_name,
      bio: settings.creator_bio,
    },
  };
}

export async function getPublicStoreStatus(now: Date = new Date()): Promise<PublicStoreStatus> {
  const settings = await fetchStoreSettingsRow();
  return buildPublicStoreStatus(settings, now);
}

export async function getPublicMenu(now: Date = new Date()): Promise<MenuResponse> {
  const supabase = getSupabaseAdmin();
  const [settingsRes, categoriesRes, productsRes, groupsRes, optionsRes] = await Promise.all([
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('option_groups')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('options')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true })
      .order('id', { ascending: true }),
  ]);

  if (settingsRes.error || categoriesRes.error || productsRes.error || groupsRes.error || optionsRes.error) {
    throw new AppError('INTERNAL_ERROR', 'No se pudo cargar el menú.');
  }
  if (!settingsRes.data) {
    throw new AppError('INTERNAL_ERROR', 'No se pudo cargar la configuración de la tienda.');
  }

  const settingsRow = await withStoreControls(settingsRes.data as StoreSettingsRow);
  const categories = (categoriesRes.data ?? []) as CategoryRow[];
  const products = (productsRes.data ?? []) as ProductRow[];
  const groups = (groupsRes.data ?? []) as OptionGroupRow[];
  const options = (optionsRes.data ?? []) as OptionRow[];
  const activeCategoryIds = new Set(categories.map((category) => category.id));

  const optionsByGroup = new Map<string, OptionRow[]>();
  for (const option of options) {
    const list = optionsByGroup.get(option.option_group_id) ?? [];
    list.push(option);
    optionsByGroup.set(option.option_group_id, list);
  }

  const groupsByProduct = new Map<string, OptionGroupRow[]>();
  for (const group of groups) {
    const list = groupsByProduct.get(group.product_id) ?? [];
    list.push(group);
    groupsByProduct.set(group.product_id, list);
  }

  const productsByCategory = new Map<string, PublicProduct[]>();
  for (const product of products) {
    if (!activeCategoryIds.has(product.category_id)) continue;
    const publicProduct: PublicProduct = {
      id: product.id,
      categoryId: product.category_id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      basePriceCents: product.base_price_cents,
      imageUrl: product.image_url,
      displayOrder: product.display_order,
      isAvailable: product.is_available,
      optionGroups: (groupsByProduct.get(product.id) ?? []).map((group) => ({
        id: group.id,
        name: group.name,
        selectionType: group.selection_type,
        isRequired: group.is_required,
        minSelections: group.min_selections,
        maxSelections: group.max_selections,
        displayOrder: group.display_order,
        options: (optionsByGroup.get(group.id) ?? []).map((option) => ({
          id: option.id,
          name: option.name,
          priceDeltaCents: option.price_delta_cents,
          isDefault: option.is_default,
          isAvailable: option.is_available,
          displayOrder: option.display_order,
        })),
      })),
    };
    const list = productsByCategory.get(product.category_id) ?? [];
    list.push(publicProduct);
    productsByCategory.set(product.category_id, list);
  }

  const publicCategories: PublicCategory[] = categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    displayOrder: category.display_order,
    products: productsByCategory.get(category.id) ?? [],
  }));

  return {
    store: buildPublicStoreStatus(settingsRow, now),
    categories: publicCategories,
  };
}

export async function getPublicProductBySlug(slug: string, now: Date = new Date()): Promise<PublicProduct> {
  const menu = await getPublicMenu(now);
  for (const category of menu.categories) {
    const found = category.products.find((product) => product.slug === slug);
    if (found) return found;
  }
  throw new AppError('PRODUCT_NOT_FOUND');
}

export function getPublicTrackingUrl(token: string, request?: Request): string {
  return `${getSiteUrl(request)}/order/${token}`;
}
