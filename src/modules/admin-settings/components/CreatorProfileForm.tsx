'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, inputClasses } from '@/components/ui/Field';
import type { StoreSettingsUpdatePayload } from '../admin-settings.api';

export function CreatorProfileForm({
  creatorName,
  creatorBio,
  pending,
  error,
  success,
  onSubmit,
}: {
  creatorName: string;
  creatorBio: string;
  pending: boolean;
  error: string | null;
  success: string | null;
  onSubmit: (payload: StoreSettingsUpdatePayload) => void;
}) {
  const [name, setName] = useState(creatorName);
  const [bio, setBio] = useState(creatorBio);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setName(creatorName);
    setBio(creatorBio);
  }, [creatorName, creatorBio]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedBio = bio.trim();
    if (trimmedName.length < 1 || trimmedName.length > 80) {
      setLocalError('El nombre del creador debe tener entre 1 y 80 caracteres.');
      return;
    }
    if (trimmedBio.length < 1 || trimmedBio.length > 600) {
      setLocalError('La biografía debe tener entre 1 y 600 caracteres.');
      return;
    }
    setLocalError(null);
    onSubmit({ creatorName: trimmedName, creatorBio: trimmedBio });
  };

  const shownError = localError ?? error;

  return (
    <section
      aria-labelledby="creator-profile-title"
      className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm"
    >
      <h2 id="creator-profile-title" className="text-lg font-bold">
        Nosotros / Perfil del Creador
      </h2>
      <p className="mt-1 text-sm text-stone-600">
        Este contenido aparece en la sección pública <strong>/nosotros</strong>.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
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
        <Field label="Nombre del creador" htmlFor="creator-name" required>
          <input
            id="creator-name"
            className={inputClasses}
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <Field label="Biografía del creador" htmlFor="creator-bio" hint={`${bio.trim().length}/600 caracteres`} required>
          <textarea
            id="creator-bio"
            rows={4}
            maxLength={600}
            className={inputClasses}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
          />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar perfil del creador'}
          </Button>
        </div>
      </form>
    </section>
  );
}
