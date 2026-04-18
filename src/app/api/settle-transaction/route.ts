import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';
import { runFraudPipeline } from '@/lib/fraud-pipeline';

// POST: Admin manually settles a pending transaction (approve or reject)
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { transaction_id, action, failure_reason } = body;
  // action: 'approve' | 'reject'
  // failure_reason: only needed if action === 'reject'

  if (!transaction_id || !action) {
    return NextResponse.json(
      { error: 'transaction_id and action (approve|reject) are required' },
      { status: 400 }
    );
  }

  // Find the transaction
  const allTxns = mockDb.getTransactions();
  const txn = allTxns.find((t) => t.id === transaction_id);
  if (!txn) {
    return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
  }

  if (txn.status !== 'pending') {
    return NextResponse.json({ error: 'Transaction is already settled' }, { status: 400 });
  }

  // Check if user spent the points before settlement (redeemed a voucher)
  const redemptions = mockDb.getRedemptions(txn.user_id);
  const redeemedWhilePending = redemptions.some(
    (r) => new Date(r.redeemed_at) > new Date(txn.created_at)
  );

  let fraudResult = null;

  if (action === 'approve') {
    // ─── APPROVE: Mark as success, settle points ───
    mockDb.updateTransaction(transaction_id, {
      status: 'success',
      points_settled: true,
      settled_at: new Date().toISOString(),
    });

    // Run fraud pipeline (still useful to track patterns)
    try {
      fraudResult = await runFraudPipeline(txn.user_id, transaction_id);
    } catch (e) {
      console.error('Fraud pipeline error on approve:', e);
    }

    return NextResponse.json({
      success: true,
      action: 'approved',
      transaction_id,
      fraud: fraudResult,
    });

  } else if (action === 'reject') {
    // ─── REJECT: Mark as failed, reverse points ───
    const reason = failure_reason || 'network_error';

    mockDb.updateTransaction(transaction_id, {
      status: 'failed',
      failure_reason: reason,
      settled_at: new Date().toISOString(),
    });

    // Reverse the points
    if (txn.is_international) {
      mockDb.updateWalletEscrowBalance(txn.user_id, -txn.points_awarded);
      // Mark the escrow ledger row as reversed
      const allEscrows = mockDb.getEscrowLedger(txn.user_id);
      const targetEscrow = allEscrows.find((e) => e.transaction_id === transaction_id);
      if (targetEscrow) {
        mockDb.updateEscrow(targetEscrow.id, { status: 'reversed' });
      }
    } else {
      mockDb.updateWalletBalance(txn.user_id, -txn.points_awarded);
    }

    // Set the points_awarded to 0 on the transaction
    mockDb.updateTransaction(transaction_id, { points_awarded: 0 });

    // ─── KEY FRAUD SIGNAL: Did user spend points before settlement? ───
    // If yes, this is suspicious — coin_used_before_settlement = true
    if (redeemedWhilePending) {
      console.log(`⚠️ FRAUD SIGNAL: User ${txn.user_id} redeemed rewards while payment ${transaction_id} was pending!`);
    }

    // Run fraud pipeline — this is where the ML model kicks in
    try {
      // Temporarily set the transaction back so fraud pipeline can read it
      // The pipeline will see: failed status + coin_used_before_settlement
      fraudResult = await runFraudPipeline(txn.user_id, transaction_id);
    } catch (e) {
      console.error('Fraud pipeline error on reject:', e);
    }

    return NextResponse.json({
      success: true,
      action: 'rejected',
      transaction_id,
      failure_reason: reason,
      coin_used_before_settlement: redeemedWhilePending,
      points_reversed: txn.points_awarded,
      fraud: fraudResult,
    });
  }

  return NextResponse.json({ error: 'Invalid action. Use approve or reject.' }, { status: 400 });
}
