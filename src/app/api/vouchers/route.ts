import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';

// GET: get vouchers
export async function GET() {
  const vouchers = mockDb.getVouchers();
  return NextResponse.json(vouchers);
}

// POST: redeem a voucher
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { voucher_id } = body;
  const userId = mockDb.getDemoUserId();

  // Get voucher
  const vouchers = mockDb.getVouchers();
  const voucher = vouchers.find((v) => v.id === voucher_id);
  if (!voucher) {
    return NextResponse.json({ error: 'Voucher not found' }, { status: 404 });
  }

  // Check wallet
  const wallet = mockDb.getWallet(userId);
  if (!wallet) {
    return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
  }

  // Check frozen
  if (wallet.frozen) {
    return NextResponse.json({ error: 'Wallet is frozen due to high risk. Cannot redeem rewards.' }, { status: 403 });
  }

  // Check risk tier — high_risk users cannot redeem until bank confirms payments
  if (wallet.risk_tier === 'high_risk') {
    return NextResponse.json(
      { error: 'Your account is flagged as high risk. Rewards are locked until pending payments are confirmed by the bank.' },
      { status: 403 }
    );
  }

  // Check balance
  if (wallet.balance < voucher.points_required) {
    return NextResponse.json({ error: 'Insufficient points' }, { status: 400 });
  }

  // Check for pending (unsettled) transactions
  const transactions = mockDb.getTransactions(userId);
  const pendingTxns = transactions.filter((t) => t.status === 'pending');

  // Find the most recent transaction for time_gap calculation
  const lastTxn = transactions[0];
  let timeGapSeconds = 0;
  if (lastTxn) {
    timeGapSeconds = Math.round(
      (Date.now() - new Date(lastTxn.created_at).getTime()) / 1000
    );
  }

  // Deduct points
  mockDb.updateWalletBalance(userId, -voucher.points_required);

  // Create redemption record
  // This is key for fraud detection: if the user redeems while a payment is pending,
  // and that payment later gets rejected, coin_used_before_settlement = 1
  const redemption = mockDb.createRedemption({
    user_id: userId,
    transaction_id: pendingTxns.length > 0 ? pendingTxns[0].id : (lastTxn?.id || ''),
    voucher_id: voucher.id,
    points_spent: voucher.points_required,
    redeemed_at: new Date().toISOString(),
    time_gap_seconds: timeGapSeconds,
  });

  return NextResponse.json({
    success: true,
    redemption,
    voucher_code: voucher.code,
    new_balance: mockDb.getWallet(userId)?.balance || 0,
    has_pending_payments: pendingTxns.length > 0,
  });
}
