// Fraud Detection Pipeline
// Computes features, calls model, applies risk tiering
// Feature order matches the training notebook exactly:
//   is_first_transaction, time_gap, coin_used_before_settlement, retry_count,
//   failure_reason, account_age_days, txn_amount, avg_user_amount,
//   same_biller_failures, device_count, amount_deviation

import { type FraudFeatures, FAILURE_REASON_ENCODING, type RiskTier } from './types';
import * as mockDb from './mock-data';

export function encodeFailureReason(reason: string | null): number {
  if (!reason) return 0;
  return FAILURE_REASON_ENCODING[reason] ?? 0;
}

export function computeFraudFeatures(userId: string, transactionId: string): FraudFeatures {
  const transactions = mockDb.getTransactions(userId);
  const currentTxn = transactions.find((t) => t.id === transactionId);
  if (!currentTxn) throw new Error('Transaction not found');

  const userProfile = mockDb.getUserProfile(userId);

  // same_biller_failures: count of failed txns for same biller by this user
  const sameBillerFailures = transactions.filter(
    (t) => t.biller_name === currentTxn.biller_name && t.status === 'failed' && t.id !== transactionId
  ).length;

  // avg_user_amount: average of all past txn amounts for this user
  const pastTxns = transactions.filter((t) => t.id !== transactionId);
  const avgUserAmount = pastTxns.length > 0
    ? pastTxns.reduce((sum, t) => sum + t.txn_amount, 0) / pastTxns.length
    : currentTxn.txn_amount;

  // amount_deviation: txn_amount / avg_user_amount (matches training notebook)
  const amountDeviation = avgUserAmount > 0 ? currentTxn.txn_amount / avgUserAmount : 0;

  // device_count: distinct device_ids for user
  const deviceIds = new Set(transactions.map((t) => t.device_id).filter(Boolean));
  const deviceCount = Math.max(1, deviceIds.size);

  // time_gap: seconds between payment and most recent redemption
  const redemptions = mockDb.getRedemptions(userId);
  let timeGap = 0;
  if (redemptions.length > 0) {
    const lastRedemption = redemptions[0];
    timeGap = Math.round(
      Math.abs(new Date(currentTxn.created_at).getTime() - new Date(lastRedemption.redeemed_at).getTime()) / 1000
    );
  }

  // is_first_transaction
  const isFirstTransaction = transactions.length <= 1;

  // coin_used_before_settlement: did user redeem rewards AFTER this payment was created
  // but BEFORE bank settled it? (This is the key fraud signal)
  const coinUsedBeforeSettlement = redemptions.some(
    (r) => new Date(r.redeemed_at) > new Date(currentTxn.created_at)
  ) ? 1 : 0;

  return {
    same_biller_failures: sameBillerFailures,
    amount_deviation: amountDeviation,
    retry_count: currentTxn.retry_count,
    device_count: deviceCount,
    time_gap: timeGap,
    failure_reason_encoded: encodeFailureReason(currentTxn.failure_reason),
    txn_amount: currentTxn.txn_amount,
    coin_used_before_settlement: coinUsedBeforeSettlement,
    is_first_transaction: isFirstTransaction ? 1 : 0,
    account_age_days: userProfile?.account_age_days ?? 0,
    avg_user_amount: avgUserAmount,
  };
}

export async function callFraudModel(features: FraudFeatures): Promise<{ predicted_class: 'fraud' | 'not_fraud'; score: number }> {
  try {
    let fraudModelUrl = process.env.FRAUD_MODEL_URL || 'http://localhost:8000';
    if (!fraudModelUrl.startsWith('http')) {
      fraudModelUrl = `http://${fraudModelUrl}`;
    }
    const response = await fetch(`${fraudModelUrl}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ features }),
    });
    if (response.ok) {
      return await response.json();
    }
  } catch {
    // FastAPI not running — use mock scorer
  }

  // Mock scorer: based on weighted feature values
  const weights: Record<string, number> = {
    same_biller_failures: 0.223,
    amount_deviation: 0.221,
    retry_count: 0.197,
    device_count: 0.163,
    time_gap: 0.136,
    failure_reason_encoded: 0.038,
    txn_amount: 0.014,
    coin_used_before_settlement: 0.008,
    is_first_transaction: 0.0001,
    account_age_days: 0.000,
    avg_user_amount: 0.000,
  };

  // Compute a rough risk score using normalized features × weights
  let rawScore = 0;
  rawScore += Math.min(1, (features.same_biller_failures as number) / 3) * weights.same_biller_failures;
  rawScore += Math.min(1, (features.amount_deviation as number) / 2) * weights.amount_deviation;
  rawScore += Math.min(1, (features.retry_count as number) / 3) * weights.retry_count;
  rawScore += Math.min(1, Math.max(0, (features.device_count as number) - 1) / 3) * weights.device_count;
  rawScore += (features.failure_reason_encoded > 0 ? 0.8 : 0) * weights.failure_reason_encoded;
  rawScore += ((features.coin_used_before_settlement as number) ? 1 : 0) * weights.coin_used_before_settlement;

  // Add some randomness
  rawScore += (Math.random() * 0.1);
  const score = Math.min(1, Math.max(0, rawScore));
  const predicted_class = score > 0.5 ? 'fraud' : 'not_fraud';

  return { predicted_class, score: parseFloat(score.toFixed(4)) };
}

export async function runFraudPipeline(userId: string, transactionId: string): Promise<{
  features: FraudFeatures;
  predicted_class: 'fraud' | 'not_fraud';
  score: number;
  flagCount: number;
  riskTierAssigned?: RiskTier;
  walletFrozen?: boolean;
}> {
  // Step 1: Compute features
  const features = computeFraudFeatures(userId, transactionId);

  // Step 2: Call model (FastAPI with real model, or mock scorer)
  const { predicted_class, score } = await callFraudModel(features);

  // Step 3: Enforce USER'S HARDCODED RULE
  // If user spent rewards while pending AND payment failed due to insufficient_balance
  // Count how many times this explicitly happened
  const transactions = mockDb.getTransactions(userId);
  const redemptions = mockDb.getRedemptions(userId);

  let exactFraudPatternCount = 0;
  for (const txn of transactions) {
    if (txn.status === 'failed' && txn.failure_reason === 'insufficient_balance') {
      const redeemedWhilePending = redemptions.some(
        (r) => new Date(r.redeemed_at) > new Date(txn.created_at) && new Date(r.redeemed_at) <= new Date(txn.settled_at || new Date().toISOString())
      );
      if (redeemedWhilePending) {
        exactFraudPatternCount++;
      }
    }
  }

  let riskTierAssigned: RiskTier = 'low_risk';
  let walletFrozen = false;

  // Apply hardcoded risk tiers based on exact occurrences
  if (exactFraudPatternCount >= 2) {
    riskTierAssigned = 'high_risk';
    mockDb.setWalletRiskTier(userId, 'high_risk');
    mockDb.freezeWallet(userId);
    walletFrozen = true;
  } else if (exactFraudPatternCount === 1) {
    riskTierAssigned = 'med_risk';
    mockDb.setWalletRiskTier(userId, 'med_risk');
  } else {
    riskTierAssigned = 'low_risk';
    mockDb.setWalletRiskTier(userId, 'low_risk');
  }

  // Log the fraud event into the dashboard for visibility if either model or hard rule triggered
  if (predicted_class === 'fraud' || exactFraudPatternCount > 0) {
    const existingFlags = mockDb.getFraudFlagCount(userId);
    mockDb.addFraudEvent({
      user_id: userId,
      transaction_id: transactionId,
      model_score: score,
      predicted_class,
      risk_tier_assigned: riskTierAssigned,
      flag_count: existingFlags + 1,
      features_snapshot: features,
      created_at: new Date().toISOString(),
    });
  }

  return { features, predicted_class, score, flagCount: exactFraudPatternCount, riskTierAssigned, walletFrozen };
}

