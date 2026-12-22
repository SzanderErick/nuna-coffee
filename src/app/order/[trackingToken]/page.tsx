import { TrackingPage } from '@/modules/tracking/components/TrackingPage';

export default async function OrderTrackingRoutePage({
  params,
}: {
  params: Promise<{ trackingToken: string }>;
}) {
  const { trackingToken } = await params;
  return <TrackingPage trackingToken={trackingToken} />;
}
