'use client';

export function AvailabilityToggle({
  isAvailable,
  onChange,
  disabled = false,
  itemLabel,
}: {
  isAvailable: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  itemLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isAvailable}
      aria-label={`Disponibilidad de ${itemLabel}`}
      disabled={disabled}
      onClick={() => onChange(!isAvailable)}
      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        isAvailable
          ? 'border-green-300 bg-green-50 text-green-900'
          : 'border-red-300 bg-red-50 text-red-900'
      }`}
    >
      <span
        className={`relative inline-flex h-4 w-7 items-center rounded-full ${
          isAvailable ? 'bg-green-600' : 'bg-red-400'
        }`}
        aria-hidden="true"
      >
        <span
          className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
            isAvailable ? 'translate-x-3.5' : 'translate-x-0.5'
          }`}
        />
      </span>
      {isAvailable ? 'Disponible' : 'Agotado'}
    </button>
  );
}
