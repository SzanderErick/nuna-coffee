import { NextResponse } from 'next/server';
import { getPublicMenu } from '@/modules/catalog/catalog.service';
import { handleApiError } from '@/lib/api/response';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const menu = await getPublicMenu();
    return NextResponse.json(menu, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
