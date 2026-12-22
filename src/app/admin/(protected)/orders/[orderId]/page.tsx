import { OrderDetailPage } from '@/modules/admin-orders/components/OrderDetailPage';

export default async function AdminOrderDetailRoutePage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  return <OrderDetailPage orderId={orderId} />;
}
