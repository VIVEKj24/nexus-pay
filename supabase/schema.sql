-- NexusPay Database Schema
-- Run this in your Supabase SQL Editor

-- 1. Users (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name TEXT,
  email TEXT,
  phone TEXT,
  account_age_days INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Nexus Wallet
CREATE TABLE IF NOT EXISTS public.nexus_wallet (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id),
  balance NUMERIC DEFAULT 0,
  frozen BOOLEAN DEFAULT FALSE,
  risk_tier TEXT DEFAULT 'low_risk',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Transactions
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id),
  biller_name TEXT,
  biller_type TEXT,
  txn_amount NUMERIC,
  status TEXT DEFAULT 'pending',
  failure_reason TEXT,
  points_awarded NUMERIC DEFAULT 0,
  points_settled BOOLEAN DEFAULT FALSE,
  retry_count INTEGER DEFAULT 0,
  device_id TEXT,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  settled_at TIMESTAMPTZ
);

-- 5. Vouchers (must be created before reward_redemptions)
CREATE TABLE IF NOT EXISTS public.vouchers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand TEXT,
  title TEXT,
  points_required NUMERIC,
  rupee_value NUMERIC,
  code TEXT,
  stock INTEGER DEFAULT 100
);

-- 4. Reward Redemptions
CREATE TABLE IF NOT EXISTS public.reward_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id),
  transaction_id UUID REFERENCES transactions(id),
  voucher_id UUID REFERENCES vouchers(id),
  points_spent NUMERIC,
  redeemed_at TIMESTAMPTZ DEFAULT NOW(),
  time_gap_seconds INTEGER
);

-- 6. Fraud Events
CREATE TABLE IF NOT EXISTS public.fraud_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id),
  transaction_id UUID REFERENCES transactions(id),
  model_score NUMERIC,
  predicted_class TEXT,
  risk_tier_assigned TEXT,
  flag_count INTEGER,
  features_snapshot JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Fraud Feature Log
CREATE TABLE IF NOT EXISTS public.fraud_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id),
  transaction_id UUID REFERENCES transactions(id),
  same_biller_failures INTEGER DEFAULT 0,
  amount_deviation NUMERIC DEFAULT 0,
  retry_count INTEGER DEFAULT 0,
  device_count INTEGER DEFAULT 1,
  time_gap INTEGER DEFAULT 0,
  failure_reason_encoded INTEGER DEFAULT 0,
  txn_amount NUMERIC DEFAULT 0,
  coin_used_before_settlement BOOLEAN DEFAULT FALSE,
  is_first_transaction BOOLEAN DEFAULT FALSE,
  account_age_days INTEGER DEFAULT 0,
  avg_user_amount NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Admin Users
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE,
  password_hash TEXT,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Admin Settings (for bank simulation controls)
CREATE TABLE IF NOT EXISTS public.admin_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- SEED: Default admin user
INSERT INTO admin_users (email, name, password_hash) VALUES
  ('admin@nexuspay.in', 'NexusPay Admin', 'hashed_admin123')
ON CONFLICT (email) DO NOTHING;

-- SEED: Default admin settings
INSERT INTO admin_settings (setting_key, setting_value) VALUES
  ('bank_decision_mode', 'approve_all'),
  ('failure_reason', 'network_error')
ON CONFLICT (setting_key) DO NOTHING;

-- SEED: Vouchers
INSERT INTO vouchers (brand, title, points_required, rupee_value, code) VALUES
  ('Dominos', 'Dominos ₹100 Off', 200, 100, 'DOMINOS100'),
  ('Dominos', 'Dominos ₹200 Off', 380, 200, 'DOMINOS200'),
  ('Swiggy', 'Swiggy ₹150 Off', 280, 150, 'SWIGGY150'),
  ('Amazon', 'Amazon ₹100 Gift Card', 210, 100, 'AMZN100NEXUS'),
  ('Myntra', 'Myntra ₹250 Off', 460, 250, 'MYNTRA250NX');

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE nexus_wallet;
