import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';

// GET: get admin settings
export async function GET() {
  const bankMode = mockDb.getAdminSetting('bank_decision_mode') || 'approve_all';
  const failureReason = mockDb.getAdminSetting('failure_reason') || 'network_error';

  return NextResponse.json({
    bank_decision_mode: bankMode,
    failure_reason: failureReason,
  });
}

// POST: update admin settings
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { bank_decision_mode, failure_reason } = body;

  if (bank_decision_mode) {
    mockDb.setAdminSetting('bank_decision_mode', bank_decision_mode);
  }
  if (failure_reason) {
    mockDb.setAdminSetting('failure_reason', failure_reason);
  }

  return NextResponse.json({ success: true });
}
