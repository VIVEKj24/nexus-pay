import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';

// GET: fetch all transactions (optionally filtered by user)
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const userId = searchParams.get('userId') || undefined;
  const all = searchParams.get('all');

  const transactions = all === 'true'
    ? mockDb.getTransactions()
    : mockDb.getTransactions(userId || mockDb.getDemoUserId());

  return NextResponse.json(transactions);
}

// POST: create a new transaction
export async function POST(request: NextRequest) {
  const body = await request.json();
  const userId = body.user_id || mockDb.getDemoUserId();
  const points = body.points_awarded || 0;
  const isInternational = body.is_international || false;

  const txn = mockDb.createTransaction({
    user_id: userId,
    biller_name: body.biller_name,
    biller_type: body.biller_type,
    txn_amount: body.txn_amount,
    status: 'pending',
    failure_reason: null,
    points_awarded: points,
    points_settled: false,
    retry_count: 0,
    device_id: body.device_id || `device-${Math.random().toString(36).substring(2, 8)}`,
    ip_address: body.ip_address || '192.168.1.' + Math.floor(Math.random() * 255),
    created_at: new Date().toISOString(),
    settled_at: null,
    is_international: isInternational,
    currency_code: body.currency_code || 'INR',
  });

  // Award Points instantly
  if (points > 0) {
    if (isInternational) {
      // RBI Escrow Path
      mockDb.updateWalletEscrowBalance(userId, points);
      
      const holdTime = new Date();
      const releaseTime = new Date(holdTime.getTime() + 24 * 60 * 60 * 1000); // +24 hours
      
      mockDb.createEscrow({
        user_id: userId,
        transaction_id: txn.id,
        points_held: points,
        status: 'held',
        held_at: holdTime.toISOString(),
        release_at: releaseTime.toISOString(),
      });
    } else {
      // Standard Domestic Path
      mockDb.updateWalletBalance(userId, points);
    }
  }

  return NextResponse.json({ txn, escrowed: isInternational });
}

// PATCH: update an existing transaction
export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const txn = mockDb.updateTransaction(body.id, body.updates);

  if (!txn) {
    return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
  }

  return NextResponse.json(txn);
}
