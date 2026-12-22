import { NextResponse } from 'next/server';
import { enforceRateLimit, getClientIp } from '@/lib/api/rate-limit';
import { handleApiError } from '@/lib/api/response';
import { getOrderByTrackingToken } from '@/modules/ordering/orders.service';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ trackingToken: string }> },
) {
  try {
    enforceRateLimit(`tracking:${getClientIp(request)}`, 60, 60_000);
    const { trackingToken } = await context.params;
    const order = await getOrderByTrackingToken(trackingToken);
    return NextResponse.json(order, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return handleApiError(error);
  }
}
