import { formatBs } from '@/lib/domain/money';

export function Money({ cents, className = '' }: { cents: number; className?: string }) {
  return <span className={className}>{formatBs(cents)}</span>;
}
