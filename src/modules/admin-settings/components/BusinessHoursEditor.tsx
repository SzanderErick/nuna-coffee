'use client';

import { useEffect, useMemo, useState } from 'react';
import { Clock, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  BUSINESS_TIMEZONE,
  ADDRESS,
  CITY,
  createDefaultWeeklyBusinessHours,
  formatWeeklyHoursSummary,
  isValidTime,
  parseTimeToMinutes,
  WEEKDAY_LABELS,
  type DayBusinessHours,
  type IsoWeekday,
  type WeeklyBusinessHours,
} from '@/lib/domain/hours';

interface DayEditorState {
  day: IsoWeekday;
  closed: boolean;
  firstOpen: string;
  firstClose: string;
  secondOpen: string;
  secondClose: string;
}

function toEditorState(schedule: WeeklyBusinessHours): DayEditorState[] {
  return schedule.map((day) => ({
    day: day.day,
    closed: day.closed,
    firstOpen: day.intervals[0]?.open ?? '',
    firstClose: day.intervals[0]?.close ?? '',
    secondOpen: day.intervals[1]?.open ?? '',
    secondClose: day.intervals[1]?.close ?? '',
  }));
}

function toPayload(days: DayEditorState[]): DayBusinessHours[] {
  return days.map((day) => {
    if (day.closed) return { day: day.day, closed: true, intervals: [] };
    const intervals: Array<{ open: string; close: string }> = [];
    if (day.firstOpen || day.firstClose) {
      intervals.push({ open: day.firstOpen, close: day.firstClose });
    }
    if (day.secondOpen || day.secondClose) {
      intervals.push({ open: day.secondOpen, close: day.secondClose });
    }
    return { day: day.day, closed: false, intervals };
  });
}

function validateDays(days: DayEditorState[]): string | null {
  for (const day of days) {
    if (day.closed) continue;
    const label = WEEKDAY_LABELS[day.day];
    if (!day.firstOpen || !day.firstClose) {
      return `Completa la apertura y el cierre de ${label} o marca el día como cerrado.`;
    }
    if (!isValidTime(day.firstOpen) || !isValidTime(day.firstClose)) {
      return `Revisa el horario de ${label}: usa horas válidas en formato HH:MM.`;
    }
    const firstOpen = parseTimeToMinutes(day.firstOpen) ?? 0;
    const firstClose = parseTimeToMinutes(day.firstClose) ?? 0;
    if (firstClose <= firstOpen) {
      return `En ${label}, la hora de cierre debe ser mayor que la hora de apertura.`;
    }

    const hasSecondOpen = day.secondOpen.length > 0;
    const hasSecondClose = day.secondClose.length > 0;
    if (hasSecondOpen !== hasSecondClose) {
      return `Completa ambos horarios del segundo turno de ${label} o déjalos vacíos.`;
    }
    if (hasSecondOpen && hasSecondClose) {
      if (!isValidTime(day.secondOpen) || !isValidTime(day.secondClose)) {
        return `Revisa el segundo turno de ${label}: usa horas válidas en formato HH:MM.`;
      }
      const secondOpen = parseTimeToMinutes(day.secondOpen) ?? 0;
      const secondClose = parseTimeToMinutes(day.secondClose) ?? 0;
      if (secondClose <= secondOpen) {
        return `En ${label}, el cierre del segundo turno debe ser mayor que su apertura.`;
      }
      if (secondOpen < firstClose) {
        return `En ${label}, el segundo turno no puede superponerse con el primero.`;
      }
    }
  }
  return null;
}

export function BusinessHoursEditor({
  businessHours,
  pending,
  error,
  success,
  onSave,
}: {
  businessHours: WeeklyBusinessHours;
  pending: boolean;
  error: string | null;
  success: string | null;
  onSave: (businessHours: DayBusinessHours[]) => void;
}) {
  const scheduleKey = JSON.stringify(businessHours);
  const [days, setDays] = useState<DayEditorState[]>(() => toEditorState(businessHours));
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setDays(toEditorState(businessHours));
    setLocalError(null);
    // Reset only when the persisted schedule actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleKey]);

  const preview = useMemo(
    () => formatWeeklyHoursSummary(toPayload(days)),
    [days],
  );

  const updateDay = (day: IsoWeekday, patch: Partial<DayEditorState>) => {
    setDays((prev) => prev.map((item) => (item.day === day ? { ...item, ...patch } : item)));
    setLocalError(null);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateDays(days);
    if (validation) {
      setLocalError(validation);
      return;
    }
    setLocalError(null);
    onSave(toPayload(days));
  };

  const shownError = localError ?? error;

  return (
    <section
      aria-labelledby="business-hours-title"
      className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="business-hours-title" className="flex items-center gap-2 text-lg font-bold">
            <Clock className="h-4 w-4" aria-hidden="true" />
            Horario de atención semanal
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            {BUSINESS_TIMEZONE} · {CITY} · {ADDRESS}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Horario vigente: <strong>{businessHours ? formatWeeklyHoursSummary(businessHours) : preview}</strong>
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => {
            setDays(toEditorState(createDefaultWeeklyBusinessHours()));
            setLocalError(null);
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Restaurar habitual
        </Button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-4">
        {shownError ? (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
            {shownError}
          </p>
        ) : null}
        {success ? (
          <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">
            {success}
          </p>
        ) : null}

        <div className="flex flex-col divide-y divide-[var(--nuna-border)] rounded-xl border border-[var(--nuna-border)]">
          {days.map((day) => {
            const label = WEEKDAY_LABELS[day.day];
            const disabled = pending || day.closed;
            return (
              <div key={day.day} className="grid gap-3 p-3 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                <div className="flex items-center gap-2">
                  <span className="w-20 text-sm font-bold">{label}</span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                    <input
                      type="checkbox"
                      checked={day.closed}
                      disabled={pending}
                      aria-label={`${label} cerrado`}
                      onChange={(event) => updateDay(day.day, { closed: event.target.checked })}
                      className="h-4 w-4"
                    />
                    Cerrado
                  </label>
                </div>

                {day.closed ? (
                  <p className="text-sm font-medium text-stone-500">Cerrado todo el día</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-stone-600">
                      Apertura 1
                      <input
                        type="time"
                        step={300}
                        value={day.firstOpen}
                        disabled={disabled}
                        aria-label={`${label} apertura turno 1`}
                        onChange={(event) => updateDay(day.day, { firstOpen: event.target.value })}
                        className="rounded-lg border border-[var(--nuna-border)] bg-white px-2 py-1.5 text-sm font-normal normal-case text-[#2A1A14] disabled:opacity-60"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-stone-600">
                      Cierre 1
                      <input
                        type="time"
                        step={300}
                        value={day.firstClose}
                        disabled={disabled}
                        aria-label={`${label} cierre turno 1`}
                        onChange={(event) => updateDay(day.day, { firstClose: event.target.value })}
                        className="rounded-lg border border-[var(--nuna-border)] bg-white px-2 py-1.5 text-sm font-normal normal-case text-[#2A1A14] disabled:opacity-60"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-stone-600">
                      Apertura 2
                      <input
                        type="time"
                        step={300}
                        value={day.secondOpen}
                        disabled={disabled}
                        aria-label={`${label} apertura turno 2`}
                        onChange={(event) => updateDay(day.day, { secondOpen: event.target.value })}
                        className="rounded-lg border border-[var(--nuna-border)] bg-white px-2 py-1.5 text-sm font-normal normal-case text-[#2A1A14] disabled:opacity-60"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-stone-600">
                      Cierre 2
                      <input
                        type="time"
                        step={300}
                        value={day.secondClose}
                        disabled={disabled}
                        aria-label={`${label} cierre turno 2`}
                        onChange={(event) => updateDay(day.day, { secondClose: event.target.value })}
                        className="rounded-lg border border-[var(--nuna-border)] bg-white px-2 py-1.5 text-sm font-normal normal-case text-[#2A1A14] disabled:opacity-60"
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-xs text-stone-600">
          Vista previa: <strong>{preview}</strong>
        </p>

        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar horario'}
          </Button>
        </div>
      </form>
    </section>
  );
}
