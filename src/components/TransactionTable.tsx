'use client';

import { useEffect, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { useTransactionStore } from '@/store/useTransactionStore';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { type TransactionStatus } from '@/lib/types';
import { Clock, CheckCircle2, XCircle } from 'lucide-react';

function StatusPill({ status }: { status: TransactionStatus }) {
  const config = {
    pending: {
      label: '⏳ Pending',
      className: 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse',
      icon: <Clock className="w-3 h-3" />,
    },
    success: {
      label: '✅ Approved',
      className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    failed: {
      label: '❌ Rejected',
      className: 'bg-red-500/10 text-red-400 border-red-500/20',
      icon: <XCircle className="w-3 h-3" />,
    },
  };
  const c = config[status] || config.pending;
  return (
    <Badge variant="outline" className={`${c.className} font-medium text-xs gap-1`}>
      {c.icon}
      {c.label}
    </Badge>
  );
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function TransactionTable() {
  const { transactions, loading, fetchTransactions } = useTransactionStore();
  const prevStatusRef = useRef<Record<string, string>>({});

  // Real-time polling — check for status changes every second (background to prevent flickering)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchTransactions(true);
    }, 1000);

    return () => clearInterval(interval);
  }, [fetchTransactions]);

  // Track status changes for visual feedback
  useEffect(() => {
    const newStatuses: Record<string, string> = {};
    transactions.forEach((txn) => {
      newStatuses[txn.id] = txn.status;
    });
    prevStatusRef.current = newStatuses;
  }, [transactions]);

  if (loading && transactions.length === 0) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-14 bg-white/5 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-white/30">
        <p className="text-lg font-medium">No transactions yet</p>
        <p className="text-sm mt-1">Pay a bill to see your history here</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-white/10 hover:bg-transparent">
              <TableHead className="text-white/50">Biller</TableHead>
              <TableHead className="text-white/50 text-right">Amount</TableHead>
              <TableHead className="text-white/50 text-right">Points</TableHead>
              <TableHead className="text-white/50">Status</TableHead>
              <TableHead className="text-white/50">Time</TableHead>
              <TableHead className="text-white/50">Failure Reason</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((txn) => {
              // Highlight row based on status
              const rowBg =
                txn.status === 'pending'
                  ? 'hover:bg-amber-500/5 border-l-2 border-l-amber-500/30'
                  : txn.status === 'success'
                  ? 'hover:bg-emerald-500/5'
                  : 'hover:bg-red-500/5';

              return (
                <TableRow key={txn.id} className={`border-white/5 transition-colors duration-500 ${rowBg}`}>
                  <TableCell className="text-white font-medium">{txn.biller_name}</TableCell>
                  <TableCell className="text-white text-right">₹{txn.txn_amount.toLocaleString('en-IN')}</TableCell>
                  <TableCell className="text-right">
                    {txn.status === 'pending' ? (
                      <span className="text-amber-400">⚡ {txn.points_awarded} <span className="text-xs opacity-50">(unsettled)</span></span>
                    ) : txn.points_awarded > 0 ? (
                      <span className="text-emerald-400">⚡ {txn.points_awarded} <span className="text-xs opacity-50">(settled)</span></span>
                    ) : (
                      <span className="text-red-400/60 text-xs">reversed</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusPill status={txn.status} />
                  </TableCell>
                  <TableCell className="text-white/50 text-sm">{formatTime(txn.created_at)}</TableCell>
                  <TableCell className="text-white/40 text-sm capitalize">
                    {txn.failure_reason ? txn.failure_reason.replace(/_/g, ' ') : '—'}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
