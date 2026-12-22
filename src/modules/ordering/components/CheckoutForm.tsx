'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import {
  isValidFullName,
  normalizeFullName,
  normalizePhone,
} from '@/lib/domain/normalizers';
import { ApiError } from '@/lib/api/client';
import type { PublicStoreStatus } from '@/modules/catalog/catalog.types';
import type { CartLine } from '@/modules/cart/cart.logic';
import { getLineTotalCents, MAX_CART_LINES } from '@/modules/cart/cart.logic';
import { Field, inputClasses } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import type { OrderCreatePayload } from '../ordering.schemas';
import type { OrderCreatedResponse } from '../ordering.types';
import { PaymentMethodSelector } from './PaymentMethodSelector';
import { QrPaymentPanel } from './QrPaymentPanel';

interface CheckoutFormValues {
  customerName: string;
  customerPhone: string;
  fulfillmentType: 'PICKUP' | 'DELIVERY';
  deliveryReference: string;
  notes: string;
  paymentMethod: 'CASH_ON_PICKUP' | 'QR';
}

const baseSchema = z.object({
  customerName: z.string(),
  customerPhone: z.string(),
  fulfillmentType: z.enum(['PICKUP', 'DELIVERY']),
  deliveryReference: z.string(),
  notes: z.string(),
  paymentMethod: z.enum(['CASH_ON_PICKUP', 'QR']),
});

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function CheckoutForm({
  store,
  lines,
  totalCents,
  isPending,
  serverError,
  onSubmit,
  onUpdateItemNote,
}: {
  store: PublicStoreStatus;
  lines: CartLine[];
  totalCents: number;
  isPending: boolean;
  serverError: ApiError | null;
  onSubmit: (payload: OrderCreatePayload, proof: File | null) => Promise<OrderCreatedResponse | null>;
  onUpdateItemNote: (lineId: string, note: string) => void;
}) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    defaultValues: {
      customerName: '',
      customerPhone: '',
      fulfillmentType: 'PICKUP',
      deliveryReference: '',
      notes: '',
      paymentMethod: 'CASH_ON_PICKUP',
    },
  });

  const fulfillmentType = watch('fulfillmentType');
  const paymentMethod = watch('paymentMethod');
  const [proof, setProof] = useState<File | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [dataConfirmed, setDataConfirmed] = useState(false);
  const [dataConfirmError, setDataConfirmError] = useState<string | null>(null);
  const qrAvailable = Boolean(store.paymentQrImageUrl);

  const handleProofSelect = (file: File | null) => {
    if (!file) {
      setProof(null);
      setProofError(null);
      return;
    }
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type) || file.size < 1 || file.size > MAX_IMAGE_BYTES) {
      setProof(null);
      setProofError(COPY.checkout.proofInvalidClient);
      return;
    }
    setProof(file);
    setProofError(null);
  };

  const onValid = async (values: CheckoutFormValues) => {
    setFormMessage(null);
    setDataConfirmError(null);
    clearErrors();
    const parsed = baseSchema.safeParse(values);
    if (!parsed.success) {
      setFormMessage(COPY.checkout.errorGeneric);
      return;
    }
    const data = parsed.data;
    const customerName = normalizeFullName(data.customerName);
    const phone = normalizePhone(data.customerPhone);
    let hasError = false;

    if (!isValidFullName(customerName)) {
      setError('customerName', { message: COPY.checkout.invalidName });
      hasError = true;
    }
    if (!phone) {
      setError('customerPhone', { message: COPY.checkout.invalidPhone });
      hasError = true;
    }
    if (data.fulfillmentType === 'DELIVERY' && !store.deliveryEnabled) {
      setFormMessage(COPY.checkout.deliveryUnavailable);
      hasError = true;
    }
    const deliveryReference = data.deliveryReference.trim();
    if (
      data.fulfillmentType === 'DELIVERY' &&
      (deliveryReference.length < 1 || deliveryReference.length > 200)
    ) {
      setError('deliveryReference', { message: COPY.checkout.invalidDeliveryReference });
      hasError = true;
    }
    const notes = data.notes.trim();
    if (notes.length > 300) {
      setError('notes', { message: COPY.checkout.invalidNotes });
      hasError = true;
    }
    if (data.paymentMethod === 'QR') {
      if (!qrAvailable) {
        setFormMessage(COPY.checkout.qrUnavailable);
        hasError = true;
      }
      if (!proof) {
        setProofError(COPY.errors.code.PROOF_REQUIRED ?? COPY.checkout.proofInvalidClient);
        hasError = true;
      }
    }
    if (!dataConfirmed) {
      setDataConfirmError(COPY.checkout.dataConfirmationRequired);
      hasError = true;
    }
    if (hasError || !phone) return;

    const payload: OrderCreatePayload = {
      items: lines.map((line) => ({
        productId: line.productId,
        quantity: line.quantity,
        optionIds: line.optionIds,
        notes: line.notes,
        expectedUnitPriceCents: line.unitPriceCents,
      })),
      customerName,
      customerPhone: data.customerPhone.trim(),
      fulfillmentType: data.fulfillmentType,
      ...(data.fulfillmentType === 'DELIVERY'
        ? { deliveryReference, pickupTime: null }
        : { pickupTime: null }),
      notes: notes.length > 0 ? notes : null,
      paymentMethod: data.paymentMethod,
      expectedTotalCents: totalCents,
    };

    await onSubmit(payload, data.paymentMethod === 'QR' ? proof : null);
  };

  const serverErrorMessage = serverError
    ? (COPY.errors.code[serverError.code] ?? serverError.message)
    : null;

  return (
    <form onSubmit={(event) => void handleSubmit(onValid)(event)} noValidate className="flex flex-col gap-5">
      {serverErrorMessage ? (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverErrorMessage}</span>
        </div>
      ) : null}
      {formMessage ? (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {formMessage}
        </div>
      ) : null}

      <section className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 sm:p-5">
        <h2 className="mb-4 text-lg font-bold">Tus datos</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={COPY.checkout.fullName} htmlFor="customerName" error={errors.customerName?.message} required>
            <input
              id="customerName"
              autoComplete="name"
              className={inputClasses}
              placeholder={COPY.checkout.fullNamePlaceholder}
              aria-invalid={Boolean(errors.customerName)}
              aria-describedby={errors.customerName ? 'customerName-error' : undefined}
              {...register('customerName')}
            />
          </Field>
          <Field
            label={COPY.checkout.phone}
            htmlFor="customerPhone"
            error={errors.customerPhone?.message}
            hint={COPY.checkout.phoneHint}
            required
          >
            <input
              id="customerPhone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              className={inputClasses}
              placeholder={COPY.checkout.phonePlaceholder}
              aria-invalid={Boolean(errors.customerPhone)}
              aria-describedby={errors.customerPhone ? 'customerPhone-error' : 'customerPhone-hint'}
              {...register('customerPhone')}
            />
          </Field>
        </div>

        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-semibold">{COPY.checkout.fulfillment}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${
                fulfillmentType === 'PICKUP'
                  ? 'border-[var(--nuna-espresso)] bg-stone-50'
                  : 'border-[var(--nuna-border)] bg-white'
              }`}
            >
              <input type="radio" value="PICKUP" className="h-4 w-4" {...register('fulfillmentType')} />
              <span className="font-semibold">{COPY.checkout.pickup}</span>
            </label>
            <label
              className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${
                fulfillmentType === 'DELIVERY'
                  ? 'border-[var(--nuna-espresso)] bg-stone-50'
                  : 'border-[var(--nuna-border)] bg-white'
              } ${store.deliveryEnabled ? '' : 'cursor-not-allowed opacity-55'}`}
            >
              <input
                type="radio"
                value="DELIVERY"
                disabled={!store.deliveryEnabled}
                className="h-4 w-4"
                {...register('fulfillmentType')}
              />
              <span className="font-semibold">{COPY.checkout.delivery}</span>
            </label>
          </div>
          {!store.deliveryEnabled ? (
            <p className="mt-2 text-xs text-stone-600">{COPY.store.pickupOnly}</p>
          ) : null}
        </fieldset>

        {fulfillmentType === 'PICKUP' ? (
          <div className="mt-4">
            <div
              role="note"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              <p className="font-bold">{COPY.checkout.pickupTime}</p>
              <p className="mt-0.5">{COPY.checkout.pickupTimeNotice}</p>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <Field
              label={COPY.checkout.deliveryReference}
              htmlFor="deliveryReference"
              error={errors.deliveryReference?.message}
              required
            >
              <input
                id="deliveryReference"
                className={inputClasses}
                placeholder={COPY.checkout.deliveryReferencePlaceholder}
                aria-invalid={Boolean(errors.deliveryReference)}
                aria-describedby={errors.deliveryReference ? 'deliveryReference-error' : undefined}
                {...register('deliveryReference')}
              />
            </Field>
          </div>
        )}

        <div className="mt-4">
          <Field label={COPY.checkout.notes} htmlFor="notes" error={errors.notes?.message}>
            <textarea
              id="notes"
              rows={3}
              className={inputClasses}
              placeholder={COPY.checkout.notesPlaceholder}
              {...register('notes')}
            />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 sm:p-5">
        <h2 className="mb-3 text-lg font-bold">Productos del pedido</h2>
        <ul className="flex flex-col gap-3">
          {lines.map((line) => (
            <li key={line.lineId} className="rounded-xl border border-[var(--nuna-border)] p-3">
              <div className="flex items-start justify-between gap-2 text-sm">
                <div>
                  <p className="font-bold">
                    {line.quantity} × {line.productName}
                  </p>
                  {line.options.length > 0 ? (
                    <p className="mt-0.5 text-xs text-stone-600">
                      {line.options.map((option) => option.name).join(' · ')}
                    </p>
                  ) : null}
                </div>
                <p className="shrink-0 font-semibold">{formatBs(getLineTotalCents(line))}</p>
              </div>
              <div className="mt-2">
                <label htmlFor={`item-note-${line.lineId}`} className="sr-only">
                  {COPY.checkout.itemNotes}
                </label>
                <input
                  id={`item-note-${line.lineId}`}
                  className={`${inputClasses} py-2 text-xs`}
                  maxLength={200}
                  placeholder={COPY.checkout.itemNotes}
                  defaultValue={line.notes ?? ''}
                  onChange={(event) => onUpdateItemNote(line.lineId, event.target.value)}
                />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-stone-600">
          Máximo {MAX_CART_LINES} productos distintos. Total: <strong>{formatBs(totalCents)}</strong>
        </p>
      </section>

      <section className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 sm:p-5">
        <PaymentMethodSelector
          value={paymentMethod}
          qrAvailable={qrAvailable}
          onChange={(value) => setValue('paymentMethod', value)}
        />
        {paymentMethod === 'QR' && qrAvailable ? (
          <div className="mt-4">
            <QrPaymentPanel
              qrImageUrl={store.paymentQrImageUrl}
              totalCents={totalCents}
              proof={proof}
              proofError={proofError}
              onProofSelect={handleProofSelect}
            />
          </div>
        ) : null}
      </section>

      <section
        aria-label="Declaración de datos reales"
        className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 shadow-sm sm:p-5"
      >
        <label htmlFor="data-confirmation" className="flex items-start gap-3 text-sm text-amber-950">
          <input
            id="data-confirmation"
            type="checkbox"
            checked={dataConfirmed}
            onChange={(event) => {
              setDataConfirmed(event.target.checked);
              if (event.target.checked) setDataConfirmError(null);
            }}
            aria-describedby={dataConfirmError ? 'data-confirmation-error' : undefined}
            className="mt-0.5 h-4 w-4 shrink-0"
          />
          <span className="font-medium">{COPY.checkout.dataConfirmation}</span>
        </label>
        {dataConfirmError ? (
          <p
            id="data-confirmation-error"
            role="alert"
            className="mt-2 text-sm font-semibold text-red-800"
          >
            {dataConfirmError}
          </p>
        ) : null}
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-center text-sm font-semibold text-[var(--nuna-caramel-dark)] underline underline-offset-2">
          {COPY.confirmation.backToMenu}
        </Link>
        <Button type="submit" size="lg" disabled={isPending || !store.orderingAvailable}>
          {isPending ? COPY.checkout.submitting : COPY.checkout.submit}
        </Button>
      </div>
    </form>
  );
}
