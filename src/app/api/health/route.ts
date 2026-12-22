import { NextResponse } from 'next/server';
import { getSupabaseAdminConfig } from '@/lib/env';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  const time = new Date().toISOString();
  if (!getSupabaseAdminConfig()) {
    return NextResponse.json({ status: 'degraded', db: 'error', time }, { status: 200 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('store_settings').select('id').limit(1);
    if (error) {
      return NextResponse.json({ status: 'degraded', db: 'error', time }, { status: 200 });
    }
    return NextResponse.json({ status: 'ok', db: 'ok', time }, { status: 200 });
  } catch {
    return NextResponse.json({ status: 'degraded', db: 'error', time }, { status: 200 });
  }
}
