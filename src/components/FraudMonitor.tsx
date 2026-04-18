'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { type FraudEvent, type RiskTier } from '@/lib/types';
import { toast } from 'sonner';
import { Shield, ChevronDown, ChevronUp, AlertTriangle, Lock, Eye } from 'lucide-react';

export function FraudMonitor() {
  const [events, setEvents] = useState<FraudEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 5000); // poll every 5s
    return () => clearInterval(interval);
  }, []);

  const fetchEvents = async () => {
    try {
      const res = await fetch('/api/fraud-events');
      const data = await res.json();
      setEvents(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleOverrideRisk = async (userId: string) => {
    await fetch('/api/wallet', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, risk_tier: 'low_risk', frozen: false }),
    });
    toast.success('Risk tier overridden to Low Risk');
    fetchEvents();
  };

  const handleFreezeWallet = async (userId: string) => {
    await fetch('/api/wallet', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, frozen: true }),
    });
    toast.success('Wallet frozen');
    fetchEvents();
  };

  if (loading) {
    return (
      <Card className="border-white/10 bg-white/5">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-white/10 rounded w-48" />
            <div className="h-20 bg-white/10 rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-white text-lg">
          <Shield className="w-5 h-5 text-red-400" />
          Fraud Monitor
          {events.length > 0 && (
            <Badge variant="outline" className="bg-red-500/10 text-red-400 border-red-500/20 ml-2">
              {events.length} flags
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {events.length === 0 ? (
          <div className="text-center py-8 text-white/30">
            <Shield className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No fraud events detected</p>
          </div>
        ) : (
          events.map((event) => (
            <div
              key={event.id}
              className="rounded-lg border border-white/10 bg-white/5 overflow-hidden"
            >
              <div
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5"
                onClick={() => setExpandedId(expandedId === event.id ? null : event.id)}
              >
                <div className="flex items-center gap-3">
                  <AlertTriangle className={`w-4 h-4 ${
                    event.risk_tier_assigned === 'high_risk' ? 'text-red-400' : 'text-amber-400'
                  }`} />
                  <div>
                    <p className="text-sm font-medium text-white">
                      User: {event.user_id.substring(0, 12)}...
                    </p>
                    <p className="text-xs text-white/40">
                      Flag #{event.flag_count} · Score: {(event.model_score * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className={
                      event.risk_tier_assigned === 'high_risk'
                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    }
                  >
                    {event.risk_tier_assigned === 'high_risk' ? '🔴 High' : '🟡 Med'}
                  </Badge>
                  {expandedId === event.id ? (
                    <ChevronUp className="w-4 h-4 text-white/40" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-white/40" />
                  )}
                </div>
              </div>

              {expandedId === event.id && (
                <div className="border-t border-white/10 p-4 space-y-3">
                  <div>
                    <p className="text-xs text-white/40 mb-1">Features Snapshot</p>
                    <pre className="text-xs text-white/60 bg-black/30 p-3 rounded-lg overflow-x-auto">
                      {JSON.stringify(event.features_snapshot, null, 2)}
                    </pre>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOverrideRisk(event.user_id)}
                      className="bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 text-xs"
                    >
                      Override Risk to Low
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleFreezeWallet(event.user_id)}
                      className="bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20 text-xs"
                    >
                      <Lock className="w-3 h-3 mr-1" /> Freeze Wallet
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="bg-white/5 border-white/10 text-white/50 hover:bg-white/10 text-xs"
                    >
                      <Eye className="w-3 h-3 mr-1" /> View Profile
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
