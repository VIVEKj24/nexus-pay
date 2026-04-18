import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';

export async function GET(request: NextRequest) {
  const userId = mockDb.getDemoUserId();
  const userEscrows = mockDb.getEscrowLedger(userId);
  return NextResponse.json(userEscrows);
}
