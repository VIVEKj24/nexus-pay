import { NextRequest, NextResponse } from 'next/server';
import { runFraudPipeline } from '@/lib/fraud-pipeline';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { user_id, transaction_id } = body;

    if (!user_id || !transaction_id) {
      return NextResponse.json(
        { error: 'user_id and transaction_id are required' },
        { status: 400 }
      );
    }

    const result = await runFraudPipeline(user_id, transaction_id);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Fraud check error:', error);
    return NextResponse.json(
      { error: 'Fraud check failed', details: String(error) },
      { status: 500 }
    );
  }
}
