import { AppError } from '@/lib/domain/errors';
import { generateUuid } from '@/lib/domain/ids';
import {
  assertValidImageUrl,
  assertValidOptionDefault,
  assertValidOptionGroupRules,
} from '@/lib/domain/menu-rules';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import {
  deleteProductImageByUrl,
  deleteStorageObject,
  PRODUCT_IMAGES_BUCKET,
  uploadProductImage,
  validateImageFile,
} from '@/lib/supabase/storage';
import type { CategoryRow, OptionGroupRow, OptionRow, ProductRow, SelectionType } from '@/lib/supabase/types';
import type {
  AdminCategory,
  AdminCategoryWithProducts,
  AdminMenuResponse,
  AdminOption,
  AdminOptionGroup,
  AdminProduct,
  AvailabilityResponse,
  DeleteResponse,
} from './admin-menu.types';
import type {
  CategoryCreateInput,
  CategoryUpdateInput,
  OptionCreateInput,
  OptionGroupCreateInput,
  OptionGroupUpdateInput,
  OptionUpdateInput,
  ProductCreateInput,
  ProductUpdateInput,
} from './admin-menu.schemas';

function mapCategory(row: CategoryRow): AdminCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    displayOrder: row.display_order,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapOption(row: OptionRow): AdminOption {
  return {
    id: row.id,
    optionGroupId: row.option_group_id,
    name: row.name,
    priceDeltaCents: row.price_delta_cents,
    isDefault: row.is_default,
    isAvailable: row.is_available,
    isActive: row.is_active,
    displayOrder: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapOptionGroup(row: OptionGroupRow, options: OptionRow[]): AdminOptionGroup {
  return {
    id: row.id,
    productId: row.product_id,
    name: row.name,
    selectionType: row.selection_type,
    isRequired: row.is_required,
    minSelections: row.min_selections,
    maxSelections: row.max_selections,
    displayOrder: row.display_order,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    options: options.map(mapOption),
  };
}

function mapProduct(row: ProductRow, groups: AdminOptionGroup[]): AdminProduct {
  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    basePriceCents: row.base_price_cents,
    imageUrl: row.image_url,
    displayOrder: row.display_order,
    isAvailable: row.is_available,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    optionGroups: groups,
  };
}

function throwDbError(error: { code?: string } | null): never {
  if (error?.code === '23505') {
    throw new AppError('SLUG_CONFLICT', undefined, {
      fieldErrors: { slug: ['Este slug ya está en uso.'] },
    });
  }
  throw new AppError('INTERNAL_ERROR');
}

function resolveGroupLimits(input: OptionGroupCreateInput): {
  minSelections: number;
  maxSelections: number;
} {
  const maxSelections = input.maxSelections ?? (input.selectionType === 'SINGLE' ? 1 : 1);
  const minSelections = input.minSelections ?? (input.isRequired ? 1 : 0);
  return { minSelections, maxSelections };
}

function validateGroupInput(input: OptionGroupCreateInput): {
  minSelections: number;
  maxSelections: number;
} {
  const limits = resolveGroupLimits(input);
  assertValidOptionGroupRules({
    selectionType: input.selectionType,
    isRequired: input.isRequired,
    minSelections: limits.minSelections,
    maxSelections: limits.maxSelections,
  });
  const options = input.options ?? [];
  const defaults = options.filter((option) => option.isDefault).length;
  if (defaults > 1) throw new AppError('DEFAULT_OPTION_CONFLICT');
  for (const option of options) {
    if (option.isDefault) assertValidOptionDefault(input.selectionType, true, 0);
  }
  return limits;
}

export async function getAdminMenu(): Promise<AdminMenuResponse> {
  const supabase = getSupabaseAdmin();
  const [categoriesRes, productsRes, groupsRes, optionsRes] = await Promise.all([
    supabase.from('categories').select('*'),
    supabase.from('products').select('*'),
    supabase.from('option_groups').select('*'),
    supabase.from('options').select('*'),
  ]);
  if (categoriesRes.error || productsRes.error || groupsRes.error || optionsRes.error) {
    throw new AppError('INTERNAL_ERROR');
  }
  const orderKey = (row: { display_order: number; created_at: string; id: string }): [number, number, string] => [
    row.display_order,
    new Date(row.created_at).getTime(),
    row.id,
  ];
  const compare = (
    a: { display_order: number; created_at: string; id: string },
    b: { display_order: number; created_at: string; id: string },
  ): number => {
    const [aOrder, aCreated, aId] = orderKey(a);
    const [bOrder, bCreated, bId] = orderKey(b);
    if (aOrder !== bOrder) return aOrder - bOrder;
    if (aCreated !== bCreated) return aCreated - bCreated;
    return aId.localeCompare(bId);
  };

  const options = ((optionsRes.data ?? []) as OptionRow[]).sort(compare);
  const optionsByGroup = new Map<string, OptionRow[]>();
  for (const option of options) {
    const list = optionsByGroup.get(option.option_group_id) ?? [];
    list.push(option);
    optionsByGroup.set(option.option_group_id, list);
  }
  const groups = ((groupsRes.data ?? []) as OptionGroupRow[]).sort(compare);
  const groupsByProduct = new Map<string, AdminOptionGroup[]>();
  for (const group of groups) {
    const mapped = mapOptionGroup(group, optionsByGroup.get(group.id) ?? []);
    const list = groupsByProduct.get(group.product_id) ?? [];
    list.push(mapped);
    groupsByProduct.set(group.product_id, list);
  }
  const products = ((productsRes.data ?? []) as ProductRow[]).sort(compare);
  const productsByCategory = new Map<string, AdminProduct[]>();
  for (const product of products) {
    const mapped = mapProduct(product, groupsByProduct.get(product.id) ?? []);
    const list = productsByCategory.get(product.category_id) ?? [];
    list.push(mapped);
    productsByCategory.set(product.category_id, list);
  }
  const categories = ((categoriesRes.data ?? []) as CategoryRow[])
    .sort(compare)
    .map<AdminCategoryWithProducts>((category) => ({
      ...mapCategory(category),
      products: productsByCategory.get(category.id) ?? [],
    }));

  return { categories };
}

async function fetchCategoryById(id: string): Promise<CategoryRow> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from('categories').select('*').eq('id', id).maybeSingle();
  if (error) throwDbError(error);
  if (!data) throw new AppError('CATEGORY_NOT_FOUND');
  return data as CategoryRow;
}

export async function createCategory(input: CategoryCreateInput): Promise<AdminCategory> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('categories')
    .insert({
      id: generateUuid(),
      name: input.name,
      slug: input.slug,
      display_order: input.displayOrder,
      is_active: input.isActive,
    })
    .select('*')
    .single();
  if (error || !data) throwDbError(error);
  return mapCategory(data as CategoryRow);
}

export async function updateCategory(id: string, input: CategoryUpdateInput): Promise<AdminCategory> {
  await fetchCategoryById(id);
  const supabase = getSupabaseAdmin();
  const update: Record<string, unknown> = {};
  if (input.name !== undefined) update.name = input.name;
  if (input.slug !== undefined) update.slug = input.slug;
  if (input.displayOrder !== undefined) update.display_order = input.displayOrder;
  if (input.isActive !== undefined) update.is_active = input.isActive;
  const { data, error } = await supabase
    .from('categories')
    .update(update)
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) throwDbError(error);
  return mapCategory(data as CategoryRow);
}

export async function deleteCategory(id: string): Promise<DeleteResponse> {
  await fetchCategoryById(id);
  const supabase = getSupabaseAdmin();

  const { count, error: productsError } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id);
  if (productsError) throw new AppError('INTERNAL_ERROR');
  if ((count ?? 0) > 0) throw new AppError('CATEGORY_HAS_PRODUCTS');

  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') throw new AppError('CATEGORY_HAS_PRODUCTS');
    throw new AppError('INTERNAL_ERROR');
  }
  return { id, deleted: true };
}

async function fetchProductRow(productId: string): Promise<ProductRow> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from('products').select('*').eq('id', productId).maybeSingle();
  if (error) throwDbError(error);
  if (!data) throw new AppError('PRODUCT_NOT_FOUND');
  return data as ProductRow;
}

async function fetchAdminProduct(productId: string): Promise<AdminProduct> {
  const product = await fetchProductRow(productId);
  const supabase = getSupabaseAdmin();
  const { data: groupsData, error: groupsError } = await supabase
    .from('option_groups')
    .select('*')
    .eq('product_id', productId);
  if (groupsError) throwDbError(groupsError);
  const groups = ((groupsData ?? []) as OptionGroupRow[]).sort((a, b) => {
    if (a.display_order !== b.display_order) return a.display_order - b.display_order;
    const c = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    return c !== 0 ? c : a.id.localeCompare(b.id);
  });
  const groupIds = groups.map((group) => group.id);
  let options: OptionRow[] = [];
  if (groupIds.length > 0) {
    const { data: optionsData, error: optionsError } = await supabase
      .from('options')
      .select('*')
      .in('option_group_id', groupIds);
    if (optionsError) throwDbError(optionsError);
    options = ((optionsData ?? []) as OptionRow[]).sort((a, b) => {
      if (a.display_order !== b.display_order) return a.display_order - b.display_order;
      const c = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return c !== 0 ? c : a.id.localeCompare(b.id);
    });
  }
  return mapProduct(
    product,
    groups.map((group) =>
      mapOptionGroup(
        group,
        options.filter((option) => option.option_group_id === group.id),
      ),
    ),
  );
}

async function fetchAdminGroup(groupId: string): Promise<AdminOptionGroup> {
  const supabase = getSupabaseAdmin();
  const { data: groupData, error: groupError } = await supabase
    .from('option_groups')
    .select('*')
    .eq('id', groupId)
    .maybeSingle();
  if (groupError) throwDbError(groupError);
  if (!groupData) throw new AppError('OPTION_GROUP_NOT_FOUND');
  const { data: optionsData, error: optionsError } = await supabase
    .from('options')
    .select('*')
    .eq('option_group_id', groupId);
  if (optionsError) throwDbError(optionsError);
  const groupRow = groupData as OptionGroupRow;
  const options = ((optionsData ?? []) as OptionRow[]).sort((a, b) => {
    if (a.display_order !== b.display_order) return a.display_order - b.display_order;
    const c = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    return c !== 0 ? c : a.id.localeCompare(b.id);
  });
  return mapOptionGroup(groupRow, options);
}

export async function createProduct(input: ProductCreateInput): Promise<AdminProduct> {
  await fetchCategoryById(input.categoryId);
  assertValidImageUrl(input.imageUrl ?? null);
  const groupsInput = input.optionGroups ?? [];
  const validatedGroups = groupsInput.map((group) => ({
    group,
    limits: validateGroupInput(group),
  }));
  const supabase = getSupabaseAdmin();
  const productId = generateUuid();
  const { error } = await supabase.from('products').insert({
    id: productId,
    category_id: input.categoryId,
    name: input.name,
    slug: input.slug,
    description: input.description ?? null,
    base_price_cents: input.basePriceCents,
    image_url: input.imageUrl ?? null,
    display_order: input.displayOrder,
    is_available: input.isAvailable,
    is_active: input.isActive,
  });
  if (error) throwDbError(error);

  try {
    for (const { group, limits } of validatedGroups) {
      const groupId = generateUuid();
      const { error: groupError } = await supabase.from('option_groups').insert({
        id: groupId,
        product_id: productId,
        name: group.name,
        selection_type: group.selectionType,
        is_required: group.isRequired,
        min_selections: limits.minSelections,
        max_selections: limits.maxSelections,
        display_order: group.displayOrder,
        is_active: group.isActive,
      });
      if (groupError) throwDbError(groupError);
      for (const option of group.options ?? []) {
        const { error: optionError } = await supabase.from('options').insert({
          id: generateUuid(),
          option_group_id: groupId,
          name: option.name,
          price_delta_cents: option.priceDeltaCents,
          is_default: option.isDefault,
          is_available: option.isAvailable,
          is_active: true,
          display_order: option.displayOrder,
        });
        if (optionError) throwDbError(optionError);
      }
    }
  } catch (error) {
    await supabase.from('products').delete().eq('id', productId);
    throw error;
  }
  return fetchAdminProduct(productId);
}

export async function updateProduct(productId: string, input: ProductUpdateInput): Promise<AdminProduct> {
  await fetchProductRow(productId);
  if (input.categoryId !== undefined) await fetchCategoryById(input.categoryId);
  if (input.imageUrl !== undefined) assertValidImageUrl(input.imageUrl);
  const supabase = getSupabaseAdmin();
  const update: Record<string, unknown> = {};
  if (input.categoryId !== undefined) update.category_id = input.categoryId;
  if (input.name !== undefined) update.name = input.name;
  if (input.slug !== undefined) update.slug = input.slug;
  if (input.description !== undefined) update.description = input.description;
  if (input.basePriceCents !== undefined) update.base_price_cents = input.basePriceCents;
  if (input.imageUrl !== undefined) update.image_url = input.imageUrl;
  if (input.displayOrder !== undefined) update.display_order = input.displayOrder;
  if (input.isAvailable !== undefined) update.is_available = input.isAvailable;
  if (input.isActive !== undefined) update.is_active = input.isActive;
  const { error } = await supabase.from('products').update(update).eq('id', productId).select('id').single();
  if (error) throwDbError(error);
  return fetchAdminProduct(productId);
}

export async function deleteProduct(productId: string): Promise<DeleteResponse> {
  const existing = await fetchProductRow(productId);
  const supabase = getSupabaseAdmin();
  // option_groups/options cascade; historical order_items keep snapshots via ON DELETE SET NULL.
  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) throw new AppError('INTERNAL_ERROR');
  // Best-effort cleanup of the uploaded image; never blocks deletion.
  await deleteProductImageByUrl(existing.image_url);
  return { id: productId, deleted: true };
}

/**
 * Uploads a client-compressed product image to the public `product-images`
 * bucket, updates products.image_url, and best-effort removes the previous
 * uploaded image when it belonged to our bucket.
 */
export async function updateProductImage(
  productId: string,
  file: File | null,
  imageId: string,
): Promise<AdminProduct> {
  if (!file) throw new AppError('PROOF_INVALID');
  const existing = await fetchProductRow(productId);
  const validated = validateImageFile(file, true);
  const { path, publicUrl } = await uploadProductImage(productId, imageId, file, validated);
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('products')
    .update({ image_url: publicUrl })
    .eq('id', productId)
    .select('id')
    .single();
  if (error) {
    await deleteStorageObject(PRODUCT_IMAGES_BUCKET, path);
    throw new AppError('INTERNAL_ERROR');
  }
  if (existing.image_url && existing.image_url !== publicUrl) {
    await deleteProductImageByUrl(existing.image_url);
  }
  return fetchAdminProduct(productId);
}

export async function updateProductAvailability(
  productId: string,
  isAvailable: boolean,
): Promise<AvailabilityResponse> {
  await fetchProductRow(productId);
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('products')
    .update({ is_available: isAvailable })
    .eq('id', productId)
    .select('id, is_available, updated_at')
    .single();
  if (error || !data) throwDbError(error);
  const row = data as { id: string; is_available: boolean; updated_at: string };
  return { id: row.id, isAvailable: row.is_available, updatedAt: row.updated_at };
}

export async function createOptionGroup(
  productId: string,
  input: OptionGroupCreateInput,
): Promise<AdminOptionGroup> {
  await fetchProductRow(productId);
  const limits = validateGroupInput(input);
  const supabase = getSupabaseAdmin();
  const groupId = generateUuid();
  const { error } = await supabase.from('option_groups').insert({
    id: groupId,
    product_id: productId,
    name: input.name,
    selection_type: input.selectionType,
    is_required: input.isRequired,
    min_selections: limits.minSelections,
    max_selections: limits.maxSelections,
    display_order: input.displayOrder,
    is_active: input.isActive,
  });
  if (error) throwDbError(error);
  try {
    for (const option of input.options ?? []) {
      const { error: optionError } = await supabase.from('options').insert({
        id: generateUuid(),
        option_group_id: groupId,
        name: option.name,
        price_delta_cents: option.priceDeltaCents,
        is_default: option.isDefault,
        is_available: option.isAvailable,
        is_active: true,
        display_order: option.displayOrder,
      });
      if (optionError) throwDbError(optionError);
    }
  } catch (error) {
    await supabase.from('option_groups').delete().eq('id', groupId);
    throw error;
  }
  return fetchAdminGroup(groupId);
}

export async function updateOptionGroup(
  groupId: string,
  input: OptionGroupUpdateInput,
): Promise<AdminOptionGroup> {
  const existing = await fetchAdminGroup(groupId);
  const selectionType: SelectionType = input.selectionType ?? existing.selectionType;
  const isRequired = input.isRequired ?? existing.isRequired;
  const minSelections = input.minSelections ?? (input.isRequired !== undefined ? (isRequired ? 1 : 0) : existing.minSelections);
  const maxSelections = input.maxSelections ?? existing.maxSelections;
  assertValidOptionGroupRules({ selectionType, isRequired, minSelections, maxSelections });
  const activeDefaults = existing.options.filter((option) => option.isDefault && option.isActive);
  if (selectionType === 'MULTI' && activeDefaults.length > 0) {
    throw new AppError('INVALID_DEFAULT_OPTION');
  }
  const supabase = getSupabaseAdmin();
  const update: Record<string, unknown> = {
    selection_type: selectionType,
    is_required: isRequired,
    min_selections: minSelections,
    max_selections: maxSelections,
  };
  if (input.name !== undefined) update.name = input.name;
  if (input.displayOrder !== undefined) update.display_order = input.displayOrder;
  if (input.isActive !== undefined) update.is_active = input.isActive;
  const { error } = await supabase
    .from('option_groups')
    .update(update)
    .eq('id', groupId)
    .select('id')
    .single();
  if (error) throwDbError(error);
  return fetchAdminGroup(groupId);
}

export async function deleteOptionGroup(groupId: string): Promise<DeleteResponse> {
  await fetchAdminGroup(groupId);
  const supabase = getSupabaseAdmin();
  // options cascade; order_item_options.option_id becomes NULL (snapshots preserved).
  const { error } = await supabase.from('option_groups').delete().eq('id', groupId);
  if (error) throw new AppError('INTERNAL_ERROR');
  return { id: groupId, deleted: true };
}

async function fetchOptionWithGroup(optionId: string): Promise<{ option: OptionRow; group: OptionGroupRow }> {
  const supabase = getSupabaseAdmin();
  const { data: optionData, error: optionError } = await supabase
    .from('options')
    .select('*')
    .eq('id', optionId)
    .maybeSingle();
  if (optionError) throwDbError(optionError);
  if (!optionData) throw new AppError('OPTION_NOT_FOUND');
  const option = optionData as OptionRow;
  const { data: groupData, error: groupError } = await supabase
    .from('option_groups')
    .select('*')
    .eq('id', option.option_group_id)
    .maybeSingle();
  if (groupError) throwDbError(groupError);
  if (!groupData) throw new AppError('OPTION_GROUP_NOT_FOUND');
  return { option, group: groupData as OptionGroupRow };
}

async function countOtherDefaults(groupId: string, excludeOptionId?: string): Promise<number> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('options')
    .select('id')
    .eq('option_group_id', groupId)
    .eq('is_default', true);
  if (error) throwDbError(error);
  return ((data ?? []) as Array<{ id: string }>).filter((row) => row.id !== excludeOptionId).length;
}

export async function createOption(groupId: string, input: OptionCreateInput): Promise<AdminOption> {
  const group = await fetchAdminGroup(groupId);
  if (input.isDefault) {
    const existingDefaults = await countOtherDefaults(groupId);
    assertValidOptionDefault(group.selectionType, true, existingDefaults);
  }
  const supabase = getSupabaseAdmin();
  const optionId = generateUuid();
  const { data, error } = await supabase
    .from('options')
    .insert({
      id: optionId,
      option_group_id: groupId,
      name: input.name,
      price_delta_cents: input.priceDeltaCents,
      is_default: input.isDefault,
      is_available: input.isAvailable,
      is_active: true,
      display_order: input.displayOrder,
    })
    .select('*')
    .single();
  if (error || !data) throwDbError(error);
  return mapOption(data as OptionRow);
}

export async function updateOption(optionId: string, input: OptionUpdateInput): Promise<AdminOption> {
  const { option, group } = await fetchOptionWithGroup(optionId);
  const nextIsDefault = input.isDefault ?? option.is_default;
  if (input.isDefault === true) {
    const otherDefaults = await countOtherDefaults(option.option_group_id, optionId);
    assertValidOptionDefault(group.selection_type, nextIsDefault, otherDefaults);
  }
  const supabase = getSupabaseAdmin();
  const update: Record<string, unknown> = {};
  if (input.name !== undefined) update.name = input.name;
  if (input.priceDeltaCents !== undefined) update.price_delta_cents = input.priceDeltaCents;
  if (input.isDefault !== undefined) update.is_default = input.isDefault;
  if (input.isAvailable !== undefined) update.is_available = input.isAvailable;
  if (input.isActive !== undefined) update.is_active = input.isActive;
  if (input.displayOrder !== undefined) update.display_order = input.displayOrder;
  const { data, error } = await supabase
    .from('options')
    .update(update)
    .eq('id', optionId)
    .select('*')
    .single();
  if (error || !data) throwDbError(error);
  return mapOption(data as OptionRow);
}

export async function deleteOption(optionId: string): Promise<DeleteResponse> {
  await fetchOptionWithGroup(optionId);
  const supabase = getSupabaseAdmin();
  // order_item_options.option_id becomes NULL (snapshots preserved).
  const { error } = await supabase.from('options').delete().eq('id', optionId);
  if (error) throw new AppError('INTERNAL_ERROR');
  return { id: optionId, deleted: true };
}

export async function updateOptionAvailability(
  optionId: string,
  isAvailable: boolean,
): Promise<AvailabilityResponse> {
  await fetchOptionWithGroup(optionId);
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('options')
    .update({ is_available: isAvailable })
    .eq('id', optionId)
    .select('id, is_available, updated_at')
    .single();
  if (error || !data) throwDbError(error);
  const row = data as { id: string; is_available: boolean; updated_at: string };
  return { id: row.id, isAvailable: row.is_available, updatedAt: row.updated_at };
}
