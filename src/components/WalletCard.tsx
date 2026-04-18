'use client';

import { useEffect, useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { RiskBadge } from './RiskBadge';
import { EscrowCountdown } from './EscrowCountdown';
import { useWalletStore } from '@/store/useWalletStore';
import { Zap, AlertTriangle, TrendingUp, Lock } from 'lucide-react';

function AnimatedNumber({ value, duration = 800 }: { value: number; duration?: number }) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValue = useRef(value);

  useEffect(() => {
    const startValue = prevValue.current;
    const endValue = value;
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (endValue - startValue) * eased;
      setDisplayValue(Math.round(current * 10) / 10);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setDisplayValue(endValue);
        prevValue.current = endValue;
      }
    };

    requestAnimationFrame(animate);
  }, [value, duration]);

  return <>{displayValue.toLocaleString('en-IN', { maximumFractionDigits: 1 })}</>;
}

export function WalletCard() {
  const { balance, escrow_balance, riskTier, frozen, loading } = useWalletStore();

  if (loading) {
    return (
      <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-[#6C47FF]/90 via-[#8B6AFF] to-[#A78BFA] text-white">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-white/20 rounded w-32" />
            <div className="h-10 bg-white/20 rounded w-48" />
            <div className="h-4 bg-white/20 rounded w-24" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-[#6C47FF]/90 via-[#8B6AFF] to-[#A78BFA] text-white shadow-2xl shadow-[#6C47FF]/25">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-32 translate-x-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full translate-y-24 -translate-x-24" />
      </div>

      {frozen && (
        <div className="relative z-10 bg-red-500/90 px-4 py-2 flex items-center gap-2 text-sm font-medium">
          <AlertTriangle className="w-4 h-4" />
          Your wallet is frozen. Contact support.
        </div>
      )}

      <CardContent className="relative z-10 p-6 md:p-8">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-white/80 text-sm font-medium uppercase tracking-wider">
            <Zap className="w-4 h-4 text-yellow-300" />
            Nexus Points Balance
          </div>
          <RiskBadge tier={riskTier} />
        </div>

        <div className="flex items-baseline gap-3 mb-2">
          <span className="text-5xl md:text-6xl font-bold tracking-tight">
            <AnimatedNumber value={balance} />
          </span>
          <span className="text-lg text-white/60 font-medium">pts</span>
        </div>

        {escrow_balance > 0 && (
          <div className="mt-2 mb-4 flex items-center gap-2 text-sm text-amber-300 bg-amber-500/20 shadow-inner rounded-lg px-3 py-2 border border-amber-500/30">
            <Lock className="w-4 h-4 flex-shrink-0" />
            <span>
              <strong className="text-amber-200">{escrow_balance} pts</strong> in RBI Escrow
            </span>
            <EscrowCountdown />
          </div>
        )}

        <div className="flex items-center gap-4 text-sm text-white/70">
          <div className="flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Earn 0.5 pts per ₹1 spent</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
