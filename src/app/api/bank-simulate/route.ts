import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';
import { type FailureReason, type BankDecisionMode } from '@/lib/types';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { transaction_id } = body;

  // Read admin bank decision setting
  const mode = (mockDb.getAdminSetting('bank_decision_mode') || 'approve_all') as BankDecisionMode;
  const configuredFailureReason = (mockDb.getAdminSetting('failure_reason') || 'network_error') as FailureReason;

  // Simulate bank processing delay (2-4 seconds)
  const delay = 2000 + Math.random() * 2000;
  await new Promise((resolve) => setTimeout(resolve, delay));

  let success = true;
  let failure_reason: FailureReason | null = null;

  switch (mode) {
    case 'approve_all':
      success = true;
      break;
    case 'fail_next':
      success = false;
      failure_reason = configuredFailureReason;
      // After failing one, reset to approve_all
      mockDb.setAdminSetting('bank_decision_mode', 'approve_all');
      break;
    case 'random':
      // 70% success, 30% failure
      success = Math.random() < 0.7;
      if (!success) {
        const reasons: FailureReason[] = ['insufficient_balance', 'network_error', 'bank_timeout', 'card_expired', 'daily_limit_exceeded'];
        failure_reason = reasons[Math.floor(Math.random() * reasons.length)];
      }
      break;
  }

  return NextResponse.json({
    success,
    failure_reason,
    transaction_id,
    processing_time_ms: Math.round(delay),
  });
}
