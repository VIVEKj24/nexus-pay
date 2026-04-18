import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';

// GET: fetch wallet for the demo user
export async function GET() {
  const userId = mockDb.getDemoUserId();
  const wallet = mockDb.getWallet(userId);
  if (!wallet) {
    return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
  }
  return NextResponse.json(wallet);
}

// PATCH: update wallet balance
export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { user_id, delta, risk_tier, frozen } = body;
  const userId = user_id || mockDb.getDemoUserId();

  if (delta !== undefined) {
    mockDb.updateWalletBalance(userId, delta);
  }
  if (risk_tier !== undefined) {
    mockDb.setWalletRiskTier(userId, risk_tier);
  }
  if (frozen !== undefined) {
    if (frozen) {
      mockDb.freezeWallet(userId);
    } else {
      mockDb.unfreezeWallet(userId);
    }
  }

  const wallet = mockDb.getWallet(userId);
  return NextResponse.json(wallet);
}
