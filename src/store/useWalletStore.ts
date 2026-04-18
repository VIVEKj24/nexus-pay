'use client';

import { create } from 'zustand';
import { type RiskTier } from '@/lib/types';

interface WalletState {
  balance: number;
  escrow_balance: number;
  riskTier: RiskTier;
  frozen: boolean;
  loading: boolean;
  userId: string;
  setUserId: (id: string) => void;
  setBalance: (balance: number) => void;
  addBalance: (amount: number) => void;
  subtractBalance: (amount: number) => void;
  setRiskTier: (tier: RiskTier) => void;
  setFrozen: (frozen: boolean) => void;
  setLoading: (loading: boolean) => void;
  fetchWallet: (background?: boolean) => Promise<void>;
}

export const useWalletStore = create<WalletState>((set, get) => ({
  balance: 0,
  escrow_balance: 0,
  riskTier: 'low_risk',
  frozen: false,
  loading: true,
  userId: '',
  setUserId: (id) => set({ userId: id }),
  setBalance: (balance) => set({ balance }),
  addBalance: (amount) => set((state) => ({ balance: state.balance + amount })),
  subtractBalance: (amount) => set((state) => ({ balance: Math.max(0, state.balance - amount) })),
  setRiskTier: (tier) => set({ riskTier: tier }),
  setFrozen: (frozen) => set({ frozen }),
  setLoading: (loading) => set({ loading }),
  fetchWallet: async (background = false) => {
    if (!background) set({ loading: true });
    try {
      const res = await fetch('/api/wallet');
      if (res.ok) {
        const data = await res.json();
        set({
          balance: data.balance,
          escrow_balance: data.escrow_balance || 0,
          riskTier: data.risk_tier,
          frozen: data.frozen,
          userId: data.user_id,
          loading: false,
        });
      } else {
        set({ loading: false });
      }
    } catch {
      set({ loading: false });
    }
  },
}));
