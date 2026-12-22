import { AppError } from './errors';
import type { SelectionType } from '@/lib/supabase/types';

export interface OptionGroupRuleInput {
  selectionType: SelectionType;
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
}

/**
 * Validates OptionGroup invariants from data-model.md:
 * - SINGLE => maxSelections = 1; minSelections = isRequired ? 1 : 0
 * - MULTI => minSelections <= maxSelections; isRequired => minSelections >= 1
 * - isRequired <=> minSelections >= 1
 */
export function assertValidOptionGroupRules(group: OptionGroupRuleInput): void {
  const { selectionType, isRequired, minSelections, maxSelections } = group;
  const basicRangesValid =
    Number.isInteger(minSelections) &&
    Number.isInteger(maxSelections) &&
    minSelections >= 0 &&
    minSelections <= 10 &&
    maxSelections >= 1 &&
    maxSelections <= 10;
  const requiredConsistent = isRequired === minSelections >= 1;

  let valid = basicRangesValid && requiredConsistent;
  if (selectionType === 'SINGLE') {
    valid = valid && maxSelections === 1 && minSelections === (isRequired ? 1 : 0);
  } else {
    valid = valid && minSelections <= maxSelections;
  }

  if (!valid) {
    throw new AppError('INVALID_SELECTION_RULES');
  }
}

export function assertValidOptionDefault(
  selectionType: SelectionType,
  isDefault: boolean,
  existingDefaults: number,
): void {
  if (!isDefault) return;
  if (selectionType !== 'SINGLE') {
    throw new AppError('INVALID_DEFAULT_OPTION');
  }
  if (existingDefaults > 0) {
    throw new AppError('DEFAULT_OPTION_CONFLICT');
  }
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && value.length <= 500;
  } catch {
    return false;
  }
}

export function assertValidImageUrl(value: string | null | undefined): void {
  if (value === null || value === undefined) return;
  if (!isValidHttpUrl(value)) {
    throw new AppError('INVALID_IMAGE_URL');
  }
}
