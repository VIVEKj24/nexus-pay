'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FraudMonitor } from '@/components/FraudMonitor';
import { UserManagement } from '@/components/UserManagement';
import { EscrowMonitor } from '@/components/EscrowMonitor';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { type Transaction } from '@/lib/types';
import { toast } from 'sonner';
import {
  Shield,
  Activity,
  LogOut,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
} from 'lucide-react';

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

const FAILURE_REASONS = [
  { value: 'insufficient_balance', label: 'Insufficient Balance' },
  { value: 'network_error', label: 'Network Error' },
  { value: 'bank_timeout', label: 'Bank Timeout' },
  { value: 'card_expired', label: 'Card Expired' },
  { value: 'daily_limit_exceeded', label: 'Daily Limit Exceeded' },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [settlementLoading, setSettlementLoading] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<Record<string, string>>({});

  useEffect(() => {
    checkAuth();
    fetchTransactions();

    // Aggressive polling
    const interval = setInterval(fetchTransactions, 1000);
    return () => clearInterval(interval);
  }, []);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/admin-auth');
      if (!res.ok) router.push('/admin/login');
    } catch {
      router.push('/admin/login');
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await fetch('/api/transactions?all=true');
      const data = await res.json();
      setTransactions(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleSettle = async (txnId: string, action: 'approve' | 'reject') => {
    setSettlementLoading(txnId);
    try {
      const body: Record<string, string> = { transaction_id: txnId, action };
      if (action === 'reject') {
        body.failure_reason = rejectReason[txnId] || 'network_error';
      }

      const res = await fetch('/api/settle-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await res.json();

      if (result.success) {
        if (action === 'approve') {
          toast.success(`✅ Payment ${txnId.substring(0, 8)} approved`);
        } else {
          toast.warning(`❌ Payment ${txnId.substring(0, 8)} rejected — ${result.points_reversed} pts reversed`);
          if (result.coin_used_before_settlement) {
            toast.error(`⚠️ FRAUD SIGNAL: User spent rewards before settlement!`, { duration: 6000 });
          }
          if (result.fraud?.predicted_class === 'fraud') {
            toast.error(`🚨 ML Model flagged as FRAUD! Score: ${(result.fraud.score * 100).toFixed(1)}%`, { duration: 8000 });
          }
        }
        fetchTransactions();
      } else {
        toast.error(result.error || 'Settlement failed');
      }
    } catch {
      toast.error('Network error during settlement');
    } finally {
      setSettlementLoading(null);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin-auth', { method: 'DELETE' });
    router.push('/admin/login');
  };

  const pendingTxns = transactions.filter((t) => t.status === 'pending');
  const settledTxns = transactions.filter((t) => t.status !== 'pending');

  return (
    <div className="min-h-screen bg-[#06050E] text-white">
      {/* Admin Header */}
      <header className="border-b border-white/10 bg-white/[0.02] px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-red-600 to-[#6C47FF] flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg">NexusPay Admin</h1>
              <p className="text-xs text-white/30">Settlement & Fraud Control Panel</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={fetchTransactions}
              className="text-white/40 hover:text-white/70"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-white/30 hover:text-red-400"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-4 gap-4">
          <Card className="border-white/10 bg-white/5">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-white">{transactions.length}</p>
              <p className="text-xs text-white/40">Total Txns</p>
            </CardContent>
          </Card>
          <Card className="border-amber-500/20 bg-amber-500/5">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-amber-400">{pendingTxns.length}</p>
              <p className="text-xs text-amber-400/60">⏳ Pending</p>
            </CardContent>
          </Card>
          <Card className="border-emerald-500/20 bg-emerald-500/5">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-emerald-400">
                {transactions.filter((t) => t.status === 'success').length}
              </p>
              <p className="text-xs text-emerald-400/60">✅ Approved</p>
            </CardContent>
          </Card>
          <Card className="border-red-500/20 bg-red-500/5">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-red-400">
                {transactions.filter((t) => t.status === 'failed').length}
              </p>
              <p className="text-xs text-red-400/60">❌ Rejected</p>
            </CardContent>
          </Card>
        </div>

        {/* User Management */}
        <UserManagement />

        {/* ════════════ PENDING PAYMENTS — Admin must act ════════════ */}
        <Card className="border-amber-500/20 bg-amber-500/[0.03] backdrop-blur-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-white text-lg">
              <Clock className="w-5 h-5 text-amber-400" />
              Pending Payments — Awaiting Your Decision
              {pendingTxns.length > 0 && (
                <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 ml-2 animate-pulse">
                  {pendingTxns.length} pending
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[0, 1].map((i) => (
                  <div key={i} className="h-16 bg-white/5 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : pendingTxns.length === 0 ? (
              <div className="text-center py-12 text-white/30">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No pending payments. All caught up!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingTxns.map((txn) => (
                  <div
                    key={txn.id}
                    className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 flex flex-col md:flex-row md:items-center gap-4"
                  >
                    {/* Transaction info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-white">{txn.biller_name}</span>
                        <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-xs">
                          pending
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-white/40">
                        <span>₹{txn.txn_amount.toLocaleString('en-IN')}</span>
                        <span>⚡ {txn.points_awarded} pts awarded</span>
                        <span>{formatTime(txn.created_at)}</span>
                      </div>
                      <div className="text-xs text-white/20 font-mono mt-1">
                        ID: {txn.id} | User: {txn.user_id.substring(0, 12)}...
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Select
                        value={rejectReason[txn.id] || 'network_error'}
                        onValueChange={(val) =>
                          val && setRejectReason((prev) => ({ ...prev, [txn.id]: val }))
                        }
                      >
                        <SelectTrigger className="w-44 bg-white/5 border-white/10 text-white/60 text-xs h-9">
                          <SelectValue placeholder="Reject reason" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1A1825] border-white/10">
                          {FAILURE_REASONS.map((r) => (
                            <SelectItem
                              key={r.value}
                              value={r.value}
                              className="text-white/80 focus:bg-white/10 focus:text-white text-xs"
                            >
                              {r.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSettle(txn.id, 'reject')}
                        disabled={settlementLoading === txn.id}
                        className="border-red-500/30 text-red-400 bg-red-500/10 hover:bg-red-500/20 hover:text-red-300 gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleSettle(txn.id, 'approve')}
                        disabled={settlementLoading === txn.id}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ════════════ SETTLED TRANSACTIONS ════════════ */}
        <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-white text-lg">
              <Activity className="w-5 h-5 text-[#6C47FF]" />
              Settled Transactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {settledTxns.length === 0 ? (
              <div className="text-center py-12 text-white/30">
                <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No settled transactions yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10 hover:bg-transparent">
                      <TableHead className="text-white/50">Biller</TableHead>
                      <TableHead className="text-white/50 text-right">Amount</TableHead>
                      <TableHead className="text-white/50">Status</TableHead>
                      <TableHead className="text-white/50 text-right">Points</TableHead>
                      <TableHead className="text-white/50">Failure</TableHead>
                      <TableHead className="text-white/50">Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {settledTxns.map((txn) => (
                      <TableRow
                        key={txn.id}
                        className={`border-white/5 ${
                          txn.status === 'success' ? 'hover:bg-emerald-500/5' : 'hover:bg-red-500/5'
                        }`}
                      >
                        <TableCell className="text-white font-medium text-sm">
                          {txn.biller_name}
                        </TableCell>
                        <TableCell className="text-white text-right text-sm">
                          ₹{txn.txn_amount.toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              txn.status === 'success'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-red-500/10 text-red-400 border-red-500/20'
                            }
                          >
                            {txn.status === 'success' ? '✅ Approved' : '❌ Rejected'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {txn.points_awarded > 0 ? (
                            <span className="text-[#A78BFA]">⚡ {txn.points_awarded}</span>
                          ) : (
                            <span className="text-red-400/50">reversed</span>
                          )}
                        </TableCell>
                        <TableCell className="text-white/30 text-xs capitalize">
                          {txn.failure_reason?.replace(/_/g, ' ') || '—'}
                        </TableCell>
                        <TableCell className="text-white/40 text-xs">
                          {formatTime(txn.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Fraud Monitor */}
        <FraudMonitor />

        {/* Escrow Monitor */}
        <EscrowMonitor />
      </main>
    </div>
  );
}
