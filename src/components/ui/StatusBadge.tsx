import { COPY } from '@/lib/copy/es-BO';
import { Badge } from './Badge';

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export function StatusBadge({
  kind,
  value,
}: {
  kind: 'order' | 'payment' | 'paymentMethod' | 'fulfillment';
  value: string;
}) {
  const groups = COPY.statuses[kind] as Record<string, string>;
  const label = groups[value] ?? value;
  let tone: BadgeTone = 'neutral';
  if (value === 'READY' || value === 'PAID' || value === 'COMPLETED') tone = 'success';
  if (value === 'PREPARING' || value === 'PAYMENT_SUBMITTED' || value === 'DELIVERY') tone = 'info';
  if (value === 'UNPAID' || value === 'QR') tone = 'warning';
  if (value === 'CANCELLED') tone = 'danger';
  return <Badge tone={tone}>{label}</Badge>;
}
