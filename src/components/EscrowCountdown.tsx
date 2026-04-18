'use client';

import { useState, useEffect } from 'react';
import { EscrowLedger } from '@/lib/types';

export function EscrowCountdown() {
  const [escrows, setEscrows] = useState<EscrowLedger[]>([]);
  const [countdownStr, setCountdownStr] = useState<string>('');

  useEffect(() => {
    const fetchEscrows = async () => {
      try {
        const res = await fetch('/api/user-escrows');
        if (res.ok) {
          const data = await res.json();
          setEscrows(data.filter((e: EscrowLedger) => e.status === 'held'));
        }
      } catch (e) {
        // ignore
      }
    };
    
    fetchEscrows();
    const interval = setInterval(fetchEscrows, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (escrows.length === 0) {
      setCountdownStr('');
      return;
    }

    // Find earliest release
    const earliest = escrows.reduce((prev, curr) => {
      return new Date(curr.release_at) < new Date(prev.release_at) ? curr : prev;
    });

    const updateCountdown = () => {
      const now = new Date();
      const target = new Date(earliest.release_at);
      const diff = target.getTime() - now.getTime();

      if (diff <= 0) {
        setCountdownStr('Releasing mommentarily...');
        return;
      }

      const h = Math.floor(diff / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);

      if (h > 0) {
        setCountdownStr(`Releases in ${h}h ${m}m`);
      } else if (m > 0) {
        setCountdownStr(`Releases in ${m}m ${s}s`);
      } else {
        setCountdownStr(`Releases in ${s}s`);
      }
    };

    updateCountdown();
    const tick = setInterval(updateCountdown, 1000);
    return () => clearInterval(tick);
  }, [escrows]);

  if (!countdownStr) return null;

  return (
    <span className="ml-auto text-xs font-semibold bg-amber-500/20 px-2 py-1 rounded-md text-amber-500">
      {countdownStr}
    </span>
  );
}
