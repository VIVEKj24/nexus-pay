'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { type BillerInfo } from '@/lib/types';
import { calculatePoints } from '@/lib/points';

interface BillCardProps {
  biller: BillerInfo;
  onPayClick: (biller: BillerInfo) => void;
  disabled?: boolean;
}

export function BillCard({ biller, onPayClick, disabled }: BillCardProps) {
  const points = calculatePoints(biller.amount);

  return (
    <Card className="group relative overflow-hidden border border-white/10 bg-white/5 backdrop-blur-sm hover:bg-white/10 hover:border-[#6C47FF]/30 transition-all duration-300 hover:shadow-lg hover:shadow-[#6C47FF]/5 cursor-pointer">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-lg"
              style={{ backgroundColor: `${biller.color}20`, boxShadow: `0 4px 12px ${biller.color}15` }}
            >
              {biller.icon}
            </div>
            <div>
              <h3 className="font-semibold text-sm text-white">{biller.name}</h3>
              <p className="text-xs text-white/50 capitalize">{biller.type.replace('_', ' ')}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-2xl font-bold text-white">₹{biller.amount.toLocaleString('en-IN')}</p>
            <p className="text-xs text-[#A78BFA] mt-0.5">⚡ Earn {points} pts</p>
          </div>
          <Button
            onClick={() => onPayClick(biller)}
            disabled={disabled}
            className="bg-[#6C47FF] hover:bg-[#5A37EF] text-white shadow-lg shadow-[#6C47FF]/25 transition-all duration-200 hover:scale-105 active:scale-95"
            size="sm"
          >
            Pay Now
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
