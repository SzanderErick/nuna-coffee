'use client';

import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import { Badge } from '@/components/ui/Badge';
import type { PublicOptionGroup } from '../catalog.types';

export function OptionGroupSelector({
  group,
  selectedIds,
  onChange,
}: {
  group: PublicOptionGroup;
  selectedIds: string[];
  onChange: (next: string[]) => void;
}) {
  const availableOptions = group.options;
  const atMax = selectedIds.length >= group.maxSelections;

  const toggle = (optionId: string) => {
    if (group.selectionType === 'SINGLE') {
      onChange([optionId]);
      return;
    }
    if (selectedIds.includes(optionId)) {
      onChange(selectedIds.filter((id) => id !== optionId));
    } else if (!atMax) {
      onChange([...selectedIds, optionId]);
    }
  };

  return (
    <fieldset className="rounded-xl border border-[var(--nuna-border)] bg-[#F6EFE6] p-3">
      <legend className="flex flex-wrap items-center gap-2 px-1 text-sm font-bold text-[var(--nuna-espresso)]">
        {group.name}
        {group.isRequired ? <Badge tone="warning">{COPY.menu.required}</Badge> : null}
      </legend>
      <p className="mb-2 text-xs text-stone-600">
        {group.selectionType === 'SINGLE'
          ? group.isRequired
            ? COPY.menu.chooseRequired
            : null
          : COPY.menu.chooseUpTo(group.maxSelections)}
      </p>
      <div className="flex flex-col gap-2">
        {availableOptions.map((option) => {
          const checked = selectedIds.includes(option.id);
          const disabled =
            !option.isAvailable ||
            (group.selectionType === 'MULTI' && !checked && atMax);
          return (
            <label
              key={option.id}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${
                checked
                  ? 'border-[var(--nuna-espresso)] bg-[#E6D8C7]'
                  : 'border-[var(--nuna-border)] bg-[#F6EFE6]'
              } ${disabled ? 'cursor-not-allowed opacity-55' : ''}`}
            >
              <span className="flex items-center gap-2">
                <input
                  type={group.selectionType === 'SINGLE' ? 'radio' : 'checkbox'}
                  name={`group-${group.id}`}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => toggle(option.id)}
                  className="h-4 w-4"
                />
                <span className="font-medium">{option.name}</span>
                {!option.isAvailable ? <Badge tone="danger">{COPY.menu.soldOut}</Badge> : null}
              </span>
              <span className="text-xs font-semibold text-stone-700">
                {option.priceDeltaCents > 0 ? `+ ${formatBs(option.priceDeltaCents)}` : COPY.menu.included}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
