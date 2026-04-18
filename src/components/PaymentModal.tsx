'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { type BillerInfo } from '@/lib/types';
import { calculatePoints } from '@/lib/points';
import { useWalletStore } from '@/store/useWalletStore';
import { useTransactionStore } from '@/store/useTransactionStore';
import { CheckCircle2, Zap, ArrowRight, Clock } from 'lucide-react';
import { toast } from 'sonner';

interface PaymentModalProps {
  biller: BillerInfo | null;
  open: boolean;
  onClose: () => void;
}

type PaymentStage = 'confirm' | 'processing' | 'pending_done';

export function PaymentModal({ biller, open, onClose }: PaymentModalProps) {
  const [stage, setStage] = useState<PaymentStage>('confirm');
  const [useNexusUpi, setUseNexusUpi] = useState(false);
  const { frozen, fetchWallet } = useWalletStore();
  const { addTransaction, fetchTransactions } = useTransactionStore();

  if (!biller) return null;

  // Add 100 extra points if using NexusPay UPI
  const points = calculatePoints(biller.amount) + (useNexusUpi ? 100 : 0);

  const handleConfirmPay = async () => {
    if (frozen) {
      toast.error('Wallet frozen! Contact support.');
      return;
    }

    setStage('processing');

    try {
      // ──────────────────────────────────────────────
      // Step 1: Create transaction with status 'pending'
      // ──────────────────────────────────────────────
      const txnRes = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          biller_name: biller.name,
          biller_type: biller.type,
          txn_amount: biller.amount,
          points_awarded: points,
          is_international: biller.is_international,
          currency_code: biller.currency_code,
        }),
      });
      const data = await txnRes.json();
      addTransaction(data.txn);

      // Points awarded via backend instantly (either to balance or escrow_balance)
      await fetchWallet(true);
      
      if (data.escrowed) {
        toast.success(`⚡ ${points} pts held in RBI Escrow! Waiting for bank confirmation...`);
      } else {
        toast.success(`⚡ ${points} Nexus Points awarded! Waiting for bank confirmation...`);
      }

      // ──────────────────────────────────────────────
      // Step 3: Payment stays PENDING
      //   Admin will manually approve/reject from admin dashboard
      // ──────────────────────────────────────────────
      setStage('pending_done');
      await fetchTransactions(true);

    } catch (error) {
      toast.error('Failed to create payment. Try again.');
      setStage('confirm');
    }
  };

  const handleClose = () => {
    setStage('confirm');
    setUseNexusUpi(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="bg-[#0D0B1A] border border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {stage === 'confirm' && 'Confirm Payment'}
            {stage === 'processing' && 'Processing...'}
            {stage === 'pending_done' && 'Payment Submitted!'}
          </DialogTitle>
          <DialogDescription className="text-white/50">
            {stage === 'confirm' && `Pay your ${biller.name} bill`}
            {stage === 'processing' && 'Creating your payment...'}
            {stage === 'pending_done' && 'Waiting for bank confirmation'}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-6">
          {/* Biller info */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center text-3xl"
              style={{ backgroundColor: `${biller.color}20` }}
            >
              {biller.icon}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-lg">{biller.name}</p>
              <p className="text-white/50 text-sm capitalize">{biller.type.replace('_', ' ')}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">₹{biller.amount.toLocaleString('en-IN')}</p>
            </div>
          </div>

          {/* Points info */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-[#6C47FF]/10 border border-[#6C47FF]/20">
              <Zap className="w-5 h-5 text-yellow-400" />
              <span className="text-sm text-[#A78BFA]">
                You&apos;ll earn <span className="font-bold text-white">{points} Nexus Points</span> instantly
              </span>
            </div>
            {biller.is_international && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-sm text-amber-400">
                <span>⏳</span>
                <span>
                  <strong>RBI Escrow:</strong> Points will be locked for 24 hours before you can spend them.
                </span>
              </div>
            )}
          </div>

          {/* Nexus UPI Promo Option */}
          {stage === 'confirm' && (
            <div className="flex items-center justify-between p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10">
              <div className="flex flex-col gap-1">
                <span className="text-white font-medium text-sm">Pay with NexusPay UPI</span>
                <span className="text-white/50 text-xs mt-0.5">
                  Get <span className="text-emerald-400 font-bold">+100 extra points</span> on this payment
                </span>
              </div>
              <Switch
                checked={useNexusUpi}
                onCheckedChange={setUseNexusUpi}
                className="data-[state=checked]:bg-[#6C47FF]"
              />
            </div>
          )}

          {/* Processing state */}
          {stage === 'processing' && (
            <div className="flex flex-col items-center py-8 gap-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-4 border-[#6C47FF]/20 border-t-[#6C47FF] animate-spin" />
              </div>
              <p className="text-white/60 text-sm">Creating payment...</p>
            </div>
          )}

          {/* Pending done — payment submitted, waiting for admin */}
          {stage === 'pending_done' && (
            <div className="flex flex-col items-center py-6 gap-3">
              <div className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center">
                <Clock className="w-10 h-10 text-amber-400" />
              </div>
              <p className="text-amber-400 font-semibold text-lg">Pending Bank Confirmation</p>
              <p className="text-white/50 text-sm text-center">
                ₹{biller.amount} payment submitted to {biller.name}.
              </p>
              <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-sm text-emerald-300">⚡ {points} pts awarded — you can use them now!</span>
              </div>
              <p className="text-white/30 text-xs text-center mt-2">
                The bank will confirm or reject this payment. If rejected, points will be reversed.
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            {stage === 'confirm' && (
              <>
                <Button
                  variant="outline"
                  onClick={handleClose}
                  className="flex-1 border-white/10 bg-white/5 text-white hover:bg-white/10"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmPay}
                  className="flex-1 bg-[#6C47FF] hover:bg-[#5A37EF] text-white shadow-lg shadow-[#6C47FF]/25 gap-2"
                >
                  Confirm & Pay
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </>
            )}
            {stage === 'pending_done' && (
              <Button
                onClick={handleClose}
                className="w-full bg-white/10 hover:bg-white/15 text-white border border-white/10"
              >
                Close
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
