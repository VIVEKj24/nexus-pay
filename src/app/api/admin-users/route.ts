import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';

// GET: Get all users and their wallet info
export async function GET() {
  const userId = mockDb.getDemoUserId();
  const profile = mockDb.getUserProfile(userId);
  const wallet = mockDb.getWallet(userId);
  const transactions = mockDb.getTransactions(userId);
  const fraudFlags = mockDb.getFraudFlagCount(userId);

  return NextResponse.json({
    users: [
      {
        ...profile,
        wallet: wallet,
        transaction_count: transactions.length,
        pending_count: transactions.filter((t) => t.status === 'pending').length,
        fraud_flags: fraudFlags,
      },
    ],
  });
}

// PATCH: Update user's wallet points
export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { user_id, action, amount } = body;
  // action: 'set_points' | 'add_points' | 'subtract_points' | 'unfreeze' | 'reset_risk'

  if (!user_id || !action) {
    return NextResponse.json({ error: 'user_id and action are required' }, { status: 400 });
  }

  const wallet = mockDb.getWallet(user_id);
  if (!wallet) {
    return NextResponse.json({ error: 'User wallet not found' }, { status: 404 });
  }

  switch (action) {
    case 'set_points':
      if (amount === undefined || amount < 0) {
        return NextResponse.json({ error: 'Valid amount required' }, { status: 400 });
      }
      // Set balance to exact amount
      const delta = amount - wallet.balance;
      mockDb.updateWalletBalance(user_id, delta);
      return NextResponse.json({
        success: true,
        action: 'set_points',
        new_balance: amount,
      });

    case 'add_points':
      if (!amount || amount <= 0) {
        return NextResponse.json({ error: 'Positive amount required' }, { status: 400 });
      }
      mockDb.updateWalletBalance(user_id, amount);
      return NextResponse.json({
        success: true,
        action: 'add_points',
        added: amount,
        new_balance: mockDb.getWallet(user_id)?.balance || 0,
      });

    case 'subtract_points':
      if (!amount || amount <= 0) {
        return NextResponse.json({ error: 'Positive amount required' }, { status: 400 });
      }
      mockDb.updateWalletBalance(user_id, -amount);
      return NextResponse.json({
        success: true,
        action: 'subtract_points',
        subtracted: amount,
        new_balance: mockDb.getWallet(user_id)?.balance || 0,
      });

    case 'unfreeze':
      mockDb.unfreezeWallet(user_id);
      return NextResponse.json({
        success: true,
        action: 'unfreeze',
        risk_tier: 'low_risk',
        frozen: false,
      });

    case 'reset_risk':
      mockDb.setWalletRiskTier(user_id, 'low_risk');
      return NextResponse.json({
        success: true,
        action: 'reset_risk',
        risk_tier: 'low_risk',
      });

    default:
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  }
}

// DELETE: Delete a user (reset their data)
export async function DELETE(request: NextRequest) {
  const body = await request.json();
  const { user_id } = body;

  if (!user_id) {
    return NextResponse.json({ error: 'user_id is required' }, { status: 400 });
  }

  // Reset user: clear transactions, reset wallet, clear fraud events
  mockDb.resetUser(user_id);

  return NextResponse.json({
    success: true,
    message: `User ${user_id} data has been reset`,
  });
}
