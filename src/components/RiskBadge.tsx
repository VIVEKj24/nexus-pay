'use client';

import { Badge } from '@/components/ui/badge';
import { type RiskTier } from '@/lib/types';

interface RiskBadgeProps {
  tier: RiskTier;
  className?: string;
}

const tierConfig = {
  low_risk: {
    label: '🟢 Low Risk',
    className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20',
  },
  med_risk: {
    label: '🟡 Med Risk',
    className: 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20',
  },
  high_risk: {
    label: '🔴 High Risk',
    className: 'bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/20',
  },
};

export function RiskBadge({ tier, className = '' }: RiskBadgeProps) {
  const config = tierConfig[tier] || tierConfig.low_risk;

  return (
    <Badge variant="outline" className={`${config.className} ${className} font-medium text-xs`}>
      {config.label}
    </Badge>
  );
}
