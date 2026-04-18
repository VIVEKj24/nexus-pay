'use client';

import { create } from 'zustand';
import { type Transaction } from '@/lib/types';

interface TransactionState {
  transactions: Transaction[];
  loading: boolean;
  setTransactions: (txns: Transaction[]) => void;
  addTransaction: (txn: Transaction) => void;
  updateTransaction: (id: string, updates: Partial<Transaction>) => void;
  setLoading: (loading: boolean) => void;
  fetchTransactions: (background?: boolean) => Promise<void>;
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  loading: true,
  setTransactions: (txns) => set({ transactions: txns }),
  addTransaction: (txn) => set((state) => ({ transactions: [txn, ...state.transactions] })),
  updateTransaction: (id, updates) =>
    set((state) => ({
      transactions: state.transactions.map((t) =>
        t.id === id ? { ...t, ...updates } : t
      ),
    })),
  setLoading: (loading) => set({ loading }),
  fetchTransactions: async (background = false) => {
    if (!background) set({ loading: true });
    try {
      const res = await fetch('/api/transactions');
      if (res.ok) {
        const data = await res.json();
        set({ transactions: data, loading: false });
      } else {
        set({ loading: false });
      }
    } catch {
      set({ loading: false });
    }
  },
}));
