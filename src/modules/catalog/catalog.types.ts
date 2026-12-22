import type { SelectionType } from '@/lib/supabase/types';
import type { DayBusinessHours } from '@/lib/domain/hours';

export interface BusinessHoursDto {
  morning: { open: string; close: string };
  afternoon: { open: string; close: string };
  timezone: string;
  utcOffset: string;
}

export interface CreatorProfileDto {
  name: string;
  bio: string;
}

export interface PublicStoreStatus {
  storeName: string;
  address: string;
  whatsappNumber: string;
  hours: BusinessHoursDto;
  weeklyHours?: DayBusinessHours[];
  hoursSummary?: string;
  isOpenNow: boolean;
  acceptingOrders: boolean;
  orderingAvailable: boolean;
  deliveryEnabled: boolean;
  paymentQrImageUrl: string | null;
  paymentQrUpdatedAt: string | null;
  creator: CreatorProfileDto;
}

export interface PublicOption {
  id: string;
  name: string;
  priceDeltaCents: number;
  isDefault: boolean;
  isAvailable: boolean;
  displayOrder: number;
}

export interface PublicOptionGroup {
  id: string;
  name: string;
  selectionType: SelectionType;
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
  displayOrder: number;
  options: PublicOption[];
}

export interface PublicProduct {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  basePriceCents: number;
  imageUrl: string | null;
  displayOrder: number;
  isAvailable: boolean;
  optionGroups: PublicOptionGroup[];
}

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  displayOrder: number;
  products: PublicProduct[];
}

export interface MenuResponse {
  store: PublicStoreStatus;
  categories: PublicCategory[];
}
