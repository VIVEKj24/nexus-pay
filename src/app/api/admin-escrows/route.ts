import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';

export async function GET(request: NextRequest) {
  // Check auth
  const authCookie = request.cookies.get('admin_token');
  if (!authCookie || authCookie.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const allEscrows = mockDb.getEscrowLedger();
  
  // optionally join user info if needed
  const enrichedEscrows = allEscrows.map(escrow => {
    const user = mockDb.getUserProfile(escrow.user_id);
    return {
      ...escrow,
      user_name: user?.full_name || 'Unknown',
      user_email: user?.email || 'Unknown'
    };
  });

  return NextResponse.json(enrichedEscrows);
}
