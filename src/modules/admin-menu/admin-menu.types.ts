import type { SelectionType } from '@/lib/supabase/types';

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOption {
  id: string;
  optionGroupId: string;
  name: string;
  priceDeltaCents: number;
  isDefault: boolean;
  isAvailable: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOptionGroup {
  id: string;
  productId: string;
  name: string;
  selectionType: SelectionType;
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  options: AdminOption[];
}

export interface AdminProduct {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  basePriceCents: number;
  imageUrl: string | null;
  displayOrder: number;
  isAvailable: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  optionGroups: AdminOptionGroup[];
}

export interface AdminCategoryWithProducts extends AdminCategory {
  products: AdminProduct[];
}

export interface AdminMenuResponse {
  categories: AdminCategoryWithProducts[];
}

export interface AvailabilityResponse {
  id: string;
  isAvailable: boolean;
  updatedAt: string;
}

export interface DeleteResponse {
  id: string;
  deleted: true;
}
