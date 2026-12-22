import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { cleanupCompletedPaidOrders } from '@/modules/admin-orders/admin-orders.service';

export const dynamic = 'force-dynamic';

/** Bulk deletes all COMPLETED + PAID orders from history (and their proofs). */
export async function POST() {
  try {
    const admin = await requireAdmin();
    const result = await cleanupCompletedPaidOrders();
    logEvent('info', 'admin_order_history_cleaned', {
      adminId: admin.id,
      deletedCount: result.deletedCount,
    });
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
