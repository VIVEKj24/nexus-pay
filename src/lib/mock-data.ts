// Mock Data Store — In-memory data for local development / demo mode
// Uses globalThis to ensure a single shared instance across all API routes
// (Next.js dev mode/Turbopack can create separate module instances)

import {
  type UserProfile,
  type NexusWallet,
  type Transaction,
  type Voucher,
  type RewardRedemption,
  type FraudEvent,
  type FraudFeatures,
  type AdminSettings,
  type AdminUser,
  type RiskTier,
  type EscrowLedger,
} from './types';

// Generate simple UUIDs for demo
let counter = 0;
export function mockUUID(): string {
  counter++;
  return `mock-${Date.now()}-${counter}-${Math.random().toString(36).substring(2, 9)}`;
}

// ==================== SHARED STORE VIA globalThis ====================
interface MockStore {
  users: UserProfile[];
  wallets: NexusWallet[];
  transactions: Transaction[];
  vouchers: Voucher[];
  redemptions: RewardRedemption[];
  fraudEvents: FraudEvent[];
  escrow_ledger: EscrowLedger[];
  adminUsers: AdminUser[];
  adminSettings: AdminSettings[];
  initialized: boolean;
}

const DEMO_USER_ID = 'demo-user-001';

function createInitialStore(): MockStore {
  return {
    users: [
      {
        id: DEMO_USER_ID,
        full_name: 'Demo User',
        email: 'demo@nexuspay.in',
        phone: '+91 98765 43210',
        account_age_days: 45,
        created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
    wallets: [
      {
        id: 'wallet-001',
        user_id: DEMO_USER_ID,
        balance: 1250,
        escrow_balance: 0,
        frozen: false,
        risk_tier: 'low_risk',
        updated_at: new Date().toISOString(),
      },
    ],
    transactions: [],
    vouchers: [
      { id: 'v-1', brand: 'Dominos', title: 'Dominos ₹100 Off', points_required: 200, rupee_value: 100, code: 'DOMINOS100', stock: 100 },
      { id: 'v-2', brand: 'Dominos', title: 'Dominos ₹200 Off', points_required: 380, rupee_value: 200, code: 'DOMINOS200', stock: 100 },
      { id: 'v-3', brand: 'Swiggy', title: 'Swiggy ₹150 Off', points_required: 280, rupee_value: 150, code: 'SWIGGY150', stock: 100 },
      { id: 'v-4', brand: 'Amazon', title: 'Amazon ₹100 Gift Card', points_required: 210, rupee_value: 100, code: 'AMZN100NEXUS', stock: 100 },
      { id: 'v-5', brand: 'Myntra', title: 'Myntra ₹250 Off', points_required: 460, rupee_value: 250, code: 'MYNTRA250NX', stock: 100 },
    ],
    redemptions: [],
    fraudEvents: [],
    escrow_ledger: [],
    adminUsers: [
      {
        id: 'admin-001',
        email: 'admin@nexuspay.in',
        name: 'NexusPay Admin',
        password_hash: 'hashed_admin123',
        created_at: new Date().toISOString(),
      },
    ],
    adminSettings: [
      { id: 'as-1', setting_key: 'bank_decision_mode', setting_value: 'approve_all', updated_at: new Date().toISOString() },
      { id: 'as-2', setting_key: 'failure_reason', setting_value: 'network_error', updated_at: new Date().toISOString() },
    ],
    initialized: true,
  };
}

// Use globalThis to share state across all module instances in dev mode
function getStore(): MockStore {
  const g = globalThis as unknown as { __nexuspay_store?: MockStore };
  if (!g.__nexuspay_store || !g.__nexuspay_store.initialized) {
    g.__nexuspay_store = createInitialStore();
  }
  
  // Defensively initialize fields that might be missing locally due to Next.js HMR keeping the old globalThis object
  if (!g.__nexuspay_store.escrow_ledger) {
    g.__nexuspay_store.escrow_ledger = [];
  }
  if (!g.__nexuspay_store.wallets[0].escrow_balance && g.__nexuspay_store.wallets[0].escrow_balance !== 0) {
    g.__nexuspay_store.wallets[0].escrow_balance = 0;
  }

  return g.__nexuspay_store;
}

// ==================== PUBLIC API ====================

export function getDemoUserId(): string {
  return DEMO_USER_ID;
}

export function getWallet(userId: string): NexusWallet | undefined {
  return getStore().wallets.find((w) => w.user_id === userId);
}

export function updateWalletBalance(userId: string, delta: number): NexusWallet | undefined {
  const wallet = getWallet(userId);
  if (wallet) {
    wallet.balance = Math.max(0, wallet.balance + delta);
    wallet.updated_at = new Date().toISOString();
  }
  return wallet;
}

export function updateWalletEscrowBalance(userId: string, delta: number): NexusWallet | undefined {
  const wallet = getWallet(userId);
  if (wallet) {
    wallet.escrow_balance = Math.max(0, wallet.escrow_balance + delta);
    wallet.updated_at = new Date().toISOString();
  }
  return wallet;
}

export function setWalletRiskTier(userId: string, tier: RiskTier): void {
  const wallet = getWallet(userId);
  if (wallet) {
    wallet.risk_tier = tier;
    wallet.updated_at = new Date().toISOString();
  }
}

export function freezeWallet(userId: string): void {
  const wallet = getWallet(userId);
  if (wallet) {
    wallet.frozen = true;
    wallet.updated_at = new Date().toISOString();
  }
}

export function unfreezeWallet(userId: string): void {
  const wallet = getWallet(userId);
  if (wallet) {
    wallet.frozen = false;
    wallet.risk_tier = 'low_risk';
    wallet.updated_at = new Date().toISOString();
  }
}

export function createTransaction(txn: Omit<Transaction, 'id'>): Transaction {
  const newTxn: Transaction = { id: mockUUID(), ...txn };
  getStore().transactions.unshift(newTxn);
  return newTxn;
}

export function updateTransaction(txnId: string, updates: Partial<Transaction>): Transaction | undefined {
  const store = getStore();
  const txn = store.transactions.find((t) => t.id === txnId);
  if (txn) {
    Object.assign(txn, updates);
  }
  return txn;
}

export function getTransactions(userId?: string): Transaction[] {
  const store = getStore();
  if (userId) {
    return store.transactions.filter((t) => t.user_id === userId);
  }
  return store.transactions;
}

export function getVouchers(): Voucher[] {
  return getStore().vouchers;
}

export function createRedemption(redemption: Omit<RewardRedemption, 'id'>): RewardRedemption {
  const newRedemption: RewardRedemption = { id: mockUUID(), ...redemption };
  getStore().redemptions.unshift(newRedemption);
  return newRedemption;
}

// Expose redemptions for fraud pipeline
export function getRedemptions(userId?: string): RewardRedemption[] {
  const store = getStore();
  if (userId) {
    return store.redemptions.filter((r) => r.user_id === userId);
  }
  return store.redemptions;
}

export function createEscrow(escrow: Omit<EscrowLedger, 'id'>): EscrowLedger {
  const newEscrow: EscrowLedger = { id: mockUUID(), ...escrow };
  getStore().escrow_ledger.push(newEscrow);
  return newEscrow;
}

export function getEscrowLedger(userId?: string): EscrowLedger[] {
  const store = getStore();
  if (userId) {
    return store.escrow_ledger.filter((e) => e.user_id === userId);
  }
  return store.escrow_ledger;
}

export function updateEscrow(escrowId: string, updates: Partial<EscrowLedger>): EscrowLedger | undefined {
  const store = getStore();
  const escrow = store.escrow_ledger.find((e) => e.id === escrowId);
  if (escrow) {
    Object.assign(escrow, updates);
  }
  return escrow;
}

export function releaseEscrowPoints(userId: string, points: number): void {
  const wallet = getWallet(userId);
  if (wallet) {
    wallet.balance += points;
    wallet.escrow_balance = Math.max(0, wallet.escrow_balance - points);
    wallet.updated_at = new Date().toISOString();
  }
}

export function getAdminSetting(key: string): string | undefined {
  return getStore().adminSettings.find((s) => s.setting_key === key)?.setting_value;
}

export function setAdminSetting(key: string, value: string): void {
  const store = getStore();
  const setting = store.adminSettings.find((s) => s.setting_key === key);
  if (setting) {
    setting.setting_value = value;
    setting.updated_at = new Date().toISOString();
  } else {
    store.adminSettings.push({
      id: mockUUID(),
      setting_key: key,
      setting_value: value,
      updated_at: new Date().toISOString(),
    });
  }
}

export function validateAdminLogin(email: string, password: string): AdminUser | null {
  const admin = getStore().adminUsers.find((a) => a.email === email);
  if (admin && (password === 'admin123' || admin.password_hash === password)) {
    return admin;
  }
  return null;
}

export function addFraudEvent(event: Omit<FraudEvent, 'id'>): FraudEvent {
  const newEvent: FraudEvent = { id: mockUUID(), ...event };
  getStore().fraudEvents.unshift(newEvent);
  return newEvent;
}

export function getFraudEvents(): FraudEvent[] {
  return getStore().fraudEvents;
}

export function getFraudFlagCount(userId: string): number {
  return getStore().fraudEvents.filter((e) => e.user_id === userId).length;
}

export function getUserProfile(userId: string): UserProfile | undefined {
  return getStore().users.find((u) => u.id === userId);
}

// Reset a user: clear all their data and reset wallet
export function resetUser(userId: string): void {
  const store = getStore();
  // Clear transactions
  store.transactions = store.transactions.filter((t) => t.user_id !== userId);
  // Clear redemptions
  store.redemptions = store.redemptions.filter((r) => r.user_id !== userId);
  // Clear fraud events
  store.fraudEvents = store.fraudEvents.filter((e) => e.user_id !== userId);
  // Clear escrow
  store.escrow_ledger = store.escrow_ledger.filter((e) => e.user_id !== userId);
  // Reset wallet
  const wallet = store.wallets.find((w) => w.user_id === userId);
  if (wallet) {
    wallet.balance = 0;
    wallet.escrow_balance = 0;
    wallet.frozen = false;
    wallet.risk_tier = 'low_risk';
    wallet.updated_at = new Date().toISOString();
  }
}

