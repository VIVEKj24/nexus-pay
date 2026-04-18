'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { type Voucher } from '@/lib/types';
import { useWalletStore } from '@/store/useWalletStore';
import { toast } from 'sonner';
import { Gift, Copy, Check, ShoppingBag, Pizza, Truck, ShoppingCart } from 'lucide-react';

interface VoucherCardProps {
  voucher: Voucher;
  onRedeemed?: () => void;
}

const brandIcons: Record<string, React.ReactNode> = {
  Dominos: <Pizza className="w-6 h-6" />,
  Swiggy: <Truck className="w-6 h-6" />,
  Amazon: <ShoppingCart className="w-6 h-6" />,
  Myntra: <ShoppingBag className="w-6 h-6" />,
};

const brandColors: Record<string, string> = {
  Dominos: '#0b6623',
  Swiggy: '#fc8019',
  Amazon: '#ff9900',
  Myntra: '#ff527f',
};

export function VoucherCard({ voucher, onRedeemed }: VoucherCardProps) {
  const { balance, frozen, subtractBalance } = useWalletStore();
  const [showSuccess, setShowSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [voucherCode, setVoucherCode] = useState('');

  const canAfford = balance >= voucher.points_required;
  const color = brandColors[voucher.brand] || '#6C47FF';

  const handleRedeem = async () => {
    if (frozen) {
      toast.error('Wallet frozen due to risk flag');
      return;
    }
    if (!canAfford) {
      toast.error('Insufficient Nexus Points');
      return;
    }

    setRedeeming(true);
    try {
      const res = await fetch('/api/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voucher_id: voucher.id }),
      });
      const data = await res.json();

      if (res.ok) {
        subtractBalance(voucher.points_required);
        setVoucherCode(data.voucher_code);
        setShowSuccess(true);
        toast.success(`🎉 Redeemed ${voucher.title}!`);
        onRedeemed?.();
      } else {
        toast.error(data.error || 'Redemption failed');
      }
    } catch {
      toast.error('Network error. Try again.');
    } finally {
      setRedeeming(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(voucherCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Code copied!');
  };

  return (
    <>
      <Card className="group relative overflow-hidden border border-white/10 bg-white/5 backdrop-blur-sm hover:bg-white/8 transition-all duration-300 hover:shadow-lg">
        <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: color }} />
        <CardContent className="p-5">
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white" style={{ backgroundColor: `${color}20` }}>
              {brandIcons[voucher.brand] || <Gift className="w-6 h-6" />}
            </div>
            <div className="text-right">
              <span className="text-xs text-white/40">Worth</span>
              <p className="text-lg font-bold text-white">₹{voucher.rupee_value}</p>
            </div>
          </div>

          <h3 className="font-semibold text-white mb-1">{voucher.title}</h3>
          <p className="text-sm text-white/40 mb-4">{voucher.brand}</p>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <span className="text-[#A78BFA] text-sm font-semibold">⚡ {voucher.points_required} pts</span>
            </div>
            <Button
              onClick={handleRedeem}
              disabled={!canAfford || frozen || redeeming}
              size="sm"
              className={`transition-all duration-200 ${
                canAfford && !frozen
                  ? 'bg-[#6C47FF] hover:bg-[#5A37EF] text-white shadow-lg shadow-[#6C47FF]/25 hover:scale-105 active:scale-95'
                  : 'bg-white/10 text-white/30 cursor-not-allowed'
              }`}
            >
              {redeeming ? 'Redeeming...' : canAfford ? 'Redeem' : 'Not Enough'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Success Dialog */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="bg-[#0D0B1A] border border-white/10 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-xl text-center">🎉 Voucher Redeemed!</DialogTitle>
            <DialogDescription className="text-white/50 text-center">
              {voucher.title}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center py-6 gap-4">
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${color}20` }}>
              {brandIcons[voucher.brand] || <Gift className="w-10 h-10" />}
            </div>
            <div className="w-full">
              <p className="text-xs text-white/40 text-center mb-2">Your voucher code</p>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-white/5 border border-white/10">
                <code className="flex-1 text-center text-lg font-mono font-bold text-[#A78BFA] tracking-wider">
                  {voucherCode}
                </code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopy}
                  className="text-white/50 hover:text-white hover:bg-white/10"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
