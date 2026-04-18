'use client';

import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Lock, Unlock, PlayCircle, Loader2 } from 'lucide-react';

interface EscrowRow {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  transaction_id: string;
  points_held: number;
  status: 'held' | 'released' | 'reversed';
  held_at: string;
  release_at: string;
  released_at?: string;
}

export function EscrowMonitor() {
  const [escrows, setEscrows] = useState<EscrowRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'held' | 'released' | 'reversed'>('all');
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const fetchEscrows = async (bg = false) => {
    try {
      const res = await fetch('/api/admin-escrows');
      if (res.ok) {
        const data = await res.json();
        setEscrows(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const triggerCron = async () => {
    try {
      const res = await fetch('/api/release-escrow', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.released_count > 0) {
          toast.success(`Cron executed. Released ${data.released_count} matured escrows!`);
          fetchEscrows();
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const releaseEarly = async (id: string, points: number) => {
    setLoadingId(id);
    try {
      const res = await fetch(`/api/release-escrow?id=${id}`, { method: 'POST' });
      if (res.ok) {
        toast.success(`Forced release of ${points} pts`);
        fetchEscrows();
      }
    } catch (e) {
      toast.error('Failed to release');
    }
    setLoadingId(null);
  };

  useEffect(() => {
    fetchEscrows();
    // Aggressive polling for demo + automatic cron trigger
    const interval = setInterval(() => {
      fetchEscrows(true);
      triggerCron();
    }, 2000); // every 2 seconds we fetch and also silently trigger the cron
    return () => clearInterval(interval);
  }, []);

  const filtered = escrows.filter(e => filter === 'all' ? true : e.status === filter);
  
  const totalHeld = escrows.filter(e => e.status === 'held').reduce((acc, curr) => acc + curr.points_held, 0);

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-6 shadow-xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Lock className="w-5 h-5 text-amber-400" />
            Escrow Monitor (RBI Mandate)
          </h2>
          <p className="text-sm text-white/50 mt-1">
            Tracks international reward points held for 24-hours.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-amber-500/20 px-4 py-2 rounded-lg border border-amber-500/30">
            <p className="text-amber-400 font-bold text-lg">{totalHeld} pts Held</p>
          </div>
          <Button onClick={() => triggerCron()} className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
            <PlayCircle className="w-4 h-4" /> Run Cron Now
          </Button>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        {['all', 'held', 'released', 'reversed'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f as any)}
            className={`px-3 py-1 text-xs font-medium rounded-full border ${
              filter === f 
                ? 'bg-white text-black border-white' 
                : 'bg-transparent text-white/60 border-white/20 hover:bg-white/10'
            } capitalize`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-white/10">
        <table className="w-full text-left text-sm text-white/80">
          <thead className="bg-white/5 text-xs uppercase text-white/50">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Points Held</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Held At</th>
              <th className="px-4 py-3">Release Target</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-white/40">
                  No escrow records found.
                </td>
              </tr>
            ) : null}
            {filtered.map((e) => (
              <tr key={e.id} className="hover:bg-white/5 transition-colors">
                <td className="px-4 py-3">
                  <div className="font-medium text-white">{e.user_name}</div>
                  <div className="text-xs text-white/40 font-mono mt-0.5">{e.transaction_id.slice(0,8)}...</div>
                </td>
                <td className="px-4 py-3">
                  <span className="font-bold text-amber-400">{e.points_held} pts</span>
                </td>
                <td className="px-4 py-3">
                  {e.status === 'held' && <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">Held</Badge>}
                  {e.status === 'released' && <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">Released</Badge>}
                  {e.status === 'reversed' && <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30">Reversed</Badge>}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-white/60">
                  {new Date(e.held_at).toLocaleTimeString()}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-white/60">
                  {e.status !== 'held' ? '-' : new Date(e.release_at).toLocaleTimeString() }
                </td>
                <td className="px-4 py-3 text-right">
                  {e.status === 'held' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => releaseEarly(e.id, e.points_held)}
                      disabled={loadingId === e.id}
                      className="border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
                    >
                      {loadingId === e.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Unlock className="w-3 h-3 mr-1" />}
                      Release Early
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
