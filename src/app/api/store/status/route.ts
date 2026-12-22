import { NextResponse } from 'next/server';
import { getPublicStoreStatus } from '@/modules/catalog/catalog.service';
import { handleApiError } from '@/lib/api/response';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const status = await getPublicStoreStatus();
    return NextResponse.json(status, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
