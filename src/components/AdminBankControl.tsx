'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { type BankDecisionMode, type FailureReason, FAILURE_REASONS } from '@/lib/types';
import { toast } from 'sonner';
import { CheckCircle2, XCircle, Shuffle, Settings2 } from 'lucide-react';

export function AdminBankControl() {
  const [mode, setMode] = useState<BankDecisionMode>('approve_all');
  const [failureReason, setFailureReason] = useState<FailureReason>('network_error');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/admin-settings');
      const data = await res.json();
      setMode(data.bank_decision_mode);
      setFailureReason(data.failure_reason);
    } catch {
      // use defaults
    } finally {
      setLoading(false);
    }
  };

  const updateMode = async (newMode: BankDecisionMode) => {
    setMode(newMode);
    await fetch('/api/admin-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bank_decision_mode: newMode }),
    });
    toast.success(`Bank mode set to: ${newMode.replace(/_/g, ' ')}`);
  };

  const updateFailureReason = async (reason: FailureReason) => {
    setFailureReason(reason);
    await fetch('/api/admin-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ failure_reason: reason }),
    });
    toast.success(`Failure reason set to: ${reason.replace(/_/g, ' ')}`);
  };

  if (loading) {
    return (
      <Card className="border-white/10 bg-white/5">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-white/10 rounded w-48" />
            <div className="h-12 bg-white/10 rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-white text-lg">
          <Settings2 className="w-5 h-5 text-[#6C47FF]" />
          Bank Decision Control
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Button
            variant="outline"
            onClick={() => updateMode('approve_all')}
            className={`h-auto py-4 flex flex-col gap-2 transition-all ${
              mode === 'approve_all'
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'
            }`}
          >
            <CheckCircle2 className="w-6 h-6" />
            <span className="text-xs font-medium">Approve All</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => updateMode('fail_next')}
            className={`h-auto py-4 flex flex-col gap-2 transition-all ${
              mode === 'fail_next'
                ? 'bg-red-500/20 border-red-500/40 text-red-400'
                : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'
            }`}
          >
            <XCircle className="w-6 h-6" />
            <span className="text-xs font-medium">Fail Next</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => updateMode('random')}
            className={`h-auto py-4 flex flex-col gap-2 transition-all ${
              mode === 'random'
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'
            }`}
          >
            <Shuffle className="w-6 h-6" />
            <span className="text-xs font-medium">Random 70/30</span>
          </Button>
        </div>

        {mode === 'fail_next' && (
          <div className="space-y-2">
            <label className="text-sm text-white/50">Failure Reason</label>
            <Select value={failureReason} onValueChange={(v) => updateFailureReason(v as FailureReason)}>
              <SelectTrigger className="bg-white/5 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#1A1830] border-white/10">
                {FAILURE_REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value} className="text-white hover:bg-white/10">
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
