// NexusPay Type Definitions

export interface UserProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  account_age_days: number;
  created_at: string;
}

export interface NexusWallet {
  id: string;
  user_id: string;
  balance: number;
  escrow_balance: number;
  frozen: boolean;
  risk_tier: RiskTier;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  biller_name: string;
  biller_type: BillerType;
  txn_amount: number;
  status: TransactionStatus;
  failure_reason: FailureReason | null;
  points_awarded: number;
  points_settled: boolean;
  retry_count: number;
  device_id: string | null;
  ip_address: string | null;
  created_at: string;
  settled_at: string | null;
  is_international?: boolean;
  currency_code?: string;
}

export interface EscrowLedger {
  id: string;
  user_id: string;
  transaction_id: string;
  points_held: number;
  status: 'held' | 'released' | 'reversed';
  held_at: string;
  release_at: string;
  released_at?: string;
}

export interface Voucher {
  id: string;
  brand: string;
  title: string;
  points_required: number;
  rupee_value: number;
  code: string;
  stock: number;
}

export interface RewardRedemption {
  id: string;
  user_id: string;
  transaction_id: string;
  voucher_id: string;
  points_spent: number;
  redeemed_at: string;
  time_gap_seconds: number;
}

export interface FraudEvent {
  id: string;
  user_id: string;
  transaction_id: string;
  model_score: number;
  predicted_class: 'fraud' | 'not_fraud';
  risk_tier_assigned: RiskTier;
  flag_count: number;
  features_snapshot: FraudFeatures;
  created_at: string;
}

export interface FraudFeatures {
  same_biller_failures: number;
  amount_deviation: number;
  retry_count: number;
  device_count: number;
  time_gap: number;
  failure_reason_encoded: number;
  txn_amount: number;
  coin_used_before_settlement: boolean | number;
  is_first_transaction: boolean | number;
  account_age_days: number;
  avg_user_amount: number;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: string;
}

export interface AdminSettings {
  id: string;
  setting_key: string;
  setting_value: string;
  updated_at: string;
}

export type RiskTier = 'low_risk' | 'med_risk' | 'high_risk';
export type TransactionStatus = 'pending' | 'success' | 'failed';
export type BillerType = 'credit_card' | 'ott' | 'utility' | 'telecom' | 'broadband';
export type FailureReason = 'insufficient_balance' | 'network_error' | 'bank_timeout' | 'card_expired' | 'daily_limit_exceeded';
export type BankDecisionMode = 'approve_all' | 'fail_next' | 'random';

export interface BillerInfo {
  name: string;
  type: BillerType;
  amount: number;
  icon: string;
  color: string;
  is_international?: boolean;
  currency_code?: string;
}

export const BILLERS: BillerInfo[] = [
  { name: 'HDFC Credit Card', type: 'credit_card', amount: 1000, icon: '💳', color: '#1a56db' },
  { name: 'SBI Credit Card', type: 'credit_card', amount: 2500, icon: '💳', color: '#0070ba' },
  { name: 'ICICI Credit Card', type: 'credit_card', amount: 4500, icon: '💳', color: '#f26522' },
  { name: 'Axis Bank Credit Card', type: 'credit_card', amount: 3200, icon: '💳', color: '#97144d' },
  { name: 'Kotak Credit Card', type: 'credit_card', amount: 1800, icon: '💳', color: '#ed1c24' },
  { name: 'Amex Credit Card', type: 'credit_card', amount: 5500, icon: '💳', color: '#002663' },
  { name: 'Amex Platinum (USD)', type: 'credit_card', amount: 649, icon: '🌐', color: '#8c9196', is_international: true, currency_code: 'USD' },
  { name: 'Chase Sapphire (USD)', type: 'credit_card', amount: 179, icon: '🌐', color: '#117aca', is_international: true, currency_code: 'USD' },
];

export const FAILURE_REASONS: { value: FailureReason; label: string }[] = [
  { value: 'insufficient_balance', label: 'Insufficient Balance' },
  { value: 'network_error', label: 'Network Error' },
  { value: 'bank_timeout', label: 'Bank Timeout' },
  { value: 'card_expired', label: 'Card Expired' },
  { value: 'daily_limit_exceeded', label: 'Daily Limit Exceeded' },
];

export const FAILURE_REASON_ENCODING: Record<string, number> = {
  'none': 0,
  'insufficient_balance': 1,
  'bank_timeout': 2,
  'network_error': 3,
  'card_expired': 4,
  'daily_limit_exceeded': 5,
};
