'use client';

import { useState } from 'react';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAdminSettings, useUpdateAdminSettings, useUploadPaymentQr } from '../admin-settings.hooks';
import type { StoreSettingsUpdatePayload } from '../admin-settings.api';
import { adminSettingsErrorMessage } from '../error-message';
import { CreatorProfileForm } from './CreatorProfileForm';
import { DeliveryToggle } from './DeliveryToggle';
import { PaymentQrUpload } from './PaymentQrUpload';
import { StoreSettingsForm } from './StoreSettingsForm';

type Section = 'store' | 'delivery' | 'creator';

export function AdminSettingsPage() {
  const { data: settings, isLoading, isError, refetch } = useAdminSettings();
  const updateSettings = useUpdateAdminSettings();
  const uploadQr = useUploadPaymentQr();

  const [errors, setErrors] = useState<Partial<Record<Section | 'qr', string | null>>>({});
  const [successes, setSuccesses] = useState<Partial<Record<Section | 'qr', string | null>>>({});
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrSuccess, setQrSuccess] = useState<string | null>(null);

  const setSectionMessage = (section: Section, error: string | null, success: string | null) => {
    setErrors((prev) => ({ ...prev, [section]: error }));
    setSuccesses((prev) => ({ ...prev, [section]: success }));
  };

  const handleSettingsUpdate = async (
    section: Section,
    payload: StoreSettingsUpdatePayload,
    successMessage: string,
  ) => {
    setSectionMessage(section, null, null);
    try {
      await updateSettings.mutateAsync(payload);
      setSectionMessage(section, null, successMessage);
    } catch (error) {
      setSectionMessage(section, adminSettingsErrorMessage(error), null);
    }
  };

  const handleQrUpload = async (file: File) => {
    setQrError(null);
    setQrSuccess(null);
    try {
      await uploadQr.mutateAsync(file);
      setQrSuccess('Imagen QR actualizada. Los clientes verán la nueva imagen en el checkout.');
    } catch (error) {
      setQrError(adminSettingsErrorMessage(error));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-black tracking-tight">Configuración de la tienda</h1>
        <p className="text-sm text-stone-600">
          Horario: 09:00–12:00 y 16:00–21:00 (America/La_Paz). El recordatorio de delivery aparece en todas
          las pantallas de administración cuando corresponde.
        </p>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      ) : isError || !settings ? (
        <ErrorState
          message="No pudimos cargar la configuración de la tienda."
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <StoreSettingsForm
            settings={settings}
            pending={updateSettings.isPending}
            error={errors.store ?? null}
            success={successes.store ?? null}
            onSubmit={(payload) =>
              void handleSettingsUpdate('store', payload, 'Datos de la tienda guardados.')
            }
          />

          <div className="flex flex-col gap-3">
            <DeliveryToggle
              deliveryEnabled={settings.deliveryEnabled}
              deliveryEnabledAt={settings.deliveryEnabledAt}
              warnings={settings.deliveryWarnings}
              pending={updateSettings.isPending}
              onChange={(next) =>
                void handleSettingsUpdate(
                  'delivery',
                  { deliveryEnabled: next },
                  next ? 'Delivery activado.' : 'Delivery desactivado. Solo se ofrece recojo en tienda.',
                )
              }
            />
            {errors.delivery ? (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
                {errors.delivery}
              </p>
            ) : null}
            {successes.delivery ? (
              <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">
                {successes.delivery}
              </p>
            ) : null}
          </div>

          <PaymentQrUpload
            currentUrl={settings.paymentQrImageUrl}
            pending={uploadQr.isPending}
            error={qrError}
            success={qrSuccess}
            onUpload={(file) => void handleQrUpload(file)}
          />

          <CreatorProfileForm
            creatorName={settings.creatorName}
            creatorBio={settings.creatorBio}
            pending={updateSettings.isPending}
            error={errors.creator ?? null}
            success={successes.creator ?? null}
            onSubmit={(payload) =>
              void handleSettingsUpdate('creator', payload, 'Perfil del creador guardado.')
            }
          />
        </>
      )}
    </div>
  );
}
