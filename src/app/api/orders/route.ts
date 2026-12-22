import { enforceRateLimit, getClientIp } from '@/lib/api/rate-limit';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseMultipartOrderRequest } from '@/lib/api/validation';
import { createOrder } from '@/modules/ordering/orders.service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    enforceRateLimit(`orders:${getClientIp(request)}`, 10, 60_000);
    const { payload, proof } = await parseMultipartOrderRequest(request);
    const order = await createOrder({ payload, proof, request });
    return jsonOk(order, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
