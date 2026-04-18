import { NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';

export async function GET() {
  const events = mockDb.getFraudEvents();
  return NextResponse.json(events);
}
