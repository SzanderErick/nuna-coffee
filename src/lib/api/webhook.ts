import { getMakeWebhookUrl } from '@/lib/env';
import { logEvent } from './log';

export type WebhookOutcome = 'sent' | 'skipped' | 'failed';

export interface WebhookDeps {
  url?: string | null;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  orderNumber?: string;
  orderId?: string;
}

/**
 * Server-only Make webhook sender. Callers MUST await this function before the
 * serverless route responds. It never throws and never blocks an order outcome:
 * - empty MAKE_WEBHOOK_URL in development is skipped cleanly;
 * - timeout/network/non-2xx are caught, logged clearly with console.error for
 *   Vercel Logs, and never break order creation.
 */
export async function sendMakeWebhook(
  payload: Record<string, unknown>,
  deps: WebhookDeps = {},
): Promise<WebhookOutcome> {
  const url = deps.url === undefined ? getMakeWebhookUrl() : deps.url?.trim() || null;
  const context = { orderId: deps.orderId, orderNumber: deps.orderNumber };

  if (!url) {
    logEvent('info', 'make_webhook_skipped', { reason: 'not_configured', ...context });
    return 'skipped';
  }

  const fetchImpl = deps.fetchImpl ?? fetch;
  const timeoutMs = deps.timeoutMs ?? 3000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error('[make-webhook] Make respondió con error', {
        ...context,
        status: response.status,
      });
      return 'failed';
    }
    logEvent('info', 'make_webhook_sent', { ...context });
    return 'sent';
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    console.error('[make-webhook] No se pudo enviar el webhook a Make', {
      ...context,
      reason: aborted ? 'timeout' : 'network_error',
      errorName: error instanceof Error ? error.name : 'unknown',
    });
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}
