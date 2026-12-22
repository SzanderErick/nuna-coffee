'use client';

import type { ReactNode } from 'react';
import { AdminNav } from './AdminNav';
import { DeliveryReminderBanner } from './DeliveryReminderBanner';

export function AdminLayout({
  adminEmail,
  children,
}: {
  adminEmail: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      <AdminNav adminEmail={adminEmail} />
      <main id="contenido" className="mx-auto max-w-6xl px-4 py-5">
        <DeliveryReminderBanner />
        {children}
      </main>
    </div>
  );
}
