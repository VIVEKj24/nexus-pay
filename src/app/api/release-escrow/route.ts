import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';

// GET / POST: Trigger escrow release cron
export async function GET(request: NextRequest) {
  return handleRelease(request);
}

export async function POST(request: NextRequest) {
  return handleRelease(request);
}

async function handleRelease(request: NextRequest) {
  const url = new URL(request.url);
  const forceEscrowId = url.searchParams.get('id');

  // get all escrows
  const store = (globalThis as any).__nexuspay_store;
  if (!store || !store.escrow_ledger) {
    return NextResponse.json({ success: true, released_count: 0 });
  }

  const allEscrows: Array<any> = store.escrow_ledger;
  const now = new Date();

  let maturedEscrows = allEscrows.filter((e) => e.status === 'held');

  if (forceEscrowId) {
    // Admin force release
    maturedEscrows = maturedEscrows.filter((e) => e.id === forceEscrowId);
  } else {
    // Normal cron release
    maturedEscrows = maturedEscrows.filter((e) => new Date(e.release_at) <= now);
  }

  let releasedCount = 0;

  for (const row of maturedEscrows) {
    // Release points (move from escrow_balance to balance)
    mockDb.releaseEscrowPoints(row.user_id, row.points_held);
    
    // Update escrow ledger row
    mockDb.updateEscrow(row.id, {
      status: 'released',
      released_at: new Date().toISOString()
    });

    releasedCount++;
  }

  return NextResponse.json({
    success: true,
    released_count: releasedCount,
    timestamp: new Date().toISOString()
  });
}
