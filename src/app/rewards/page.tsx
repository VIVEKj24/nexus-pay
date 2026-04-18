'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { VoucherCard } from '@/components/VoucherCard';
import { WalletCard } from '@/components/WalletCard';
import { useWalletStore } from '@/store/useWalletStore';
import { type Voucher } from '@/lib/types';
import { Toaster } from 'sonner';
import {
  LayoutDashboard,
  CreditCard,
  Gift,
  History,
  LogOut,
  Zap,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', active: false },
  { label: 'Pay Bills', icon: CreditCard, href: '/dashboard', active: false },
  { label: 'Rewards', icon: Gift, href: '/rewards', active: true },
  { label: 'History', icon: History, href: '/dashboard', active: false },
];

export default function RewardsPage() {
  const router = useRouter();
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { fetchWallet } = useWalletStore();

  useEffect(() => {
    const user = localStorage.getItem('nexuspay_user');
    if (!user) {
      router.push('/login');
      return;
    }

    fetchWallet();
    fetchVouchers();
  }, []);

  const fetchVouchers = async () => {
    try {
      const res = await fetch('/api/vouchers');
      const data = await res.json();
      setVouchers(data);
    } catch {
      // use empty
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('nexuspay_user');
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-[#06050E] text-white">
      <Toaster theme="dark" position="top-right" richColors />

      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between p-4 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-[#6C47FF]" />
          <span className="font-bold text-lg">NexusPay</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-white/60"
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
        >
          {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </Button>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 min-h-screen border-r border-white/10 bg-white/[0.02] p-6">
          <div className="flex items-center gap-2 mb-10">
            <div className="w-9 h-9 rounded-lg bg-[#6C47FF] flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold">NexusPay</span>
          </div>

          <nav className="space-y-1 flex-1">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  item.active
                    ? 'bg-[#6C47FF]/10 text-[#A78BFA] border border-[#6C47FF]/20'
                    : 'text-white/40 hover:text-white/70 hover:bg-white/5'
                }`}
              >
                <item.icon className="w-4.5 h-4.5" />
                {item.label}
              </a>
            ))}
          </nav>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-white/30 hover:text-red-400 hover:bg-red-500/5 transition-all"
          >
            <LogOut className="w-4.5 h-4.5" />
            Sign Out
          </button>
        </aside>

        {/* Mobile Nav */}
        {mobileNavOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm">
            <div className="bg-[#0D0B1A] w-64 min-h-full p-6 space-y-4">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-[#6C47FF]" />
                  <span className="font-bold">NexusPay</span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setMobileNavOpen(false)}>
                  <X className="w-4 h-4 text-white/60" />
                </Button>
              </div>
              {navItems.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium ${
                    item.active ? 'bg-[#6C47FF]/10 text-[#A78BFA]' : 'text-white/40'
                  }`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <item.icon className="w-4.5 h-4.5" />
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full">
          <div className="mb-8">
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
              <Gift className="w-7 h-7 text-[#6C47FF]" />
              Rewards & Vouchers
            </h1>
            <p className="text-white/40 mt-1">Redeem your Nexus Points for exclusive vouchers</p>
          </div>

          {/* Wallet Card */}
          <div className="mb-8">
            <WalletCard />
          </div>

          {/* Voucher Grid */}
          <div>
            <h2 className="text-lg font-semibold mb-4">Available Vouchers</h2>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-48 bg-white/5 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {vouchers.map((voucher) => (
                  <VoucherCard
                    key={voucher.id}
                    voucher={voucher}
                    onRedeemed={() => fetchWallet()}
                  />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#0D0B1A]/95 backdrop-blur-lg border-t border-white/10 flex justify-around py-2 px-4 z-40">
        {navItems.map((item) => (
          <a
            key={item.label}
            href={item.href}
            className={`flex flex-col items-center gap-1 py-2 px-3 rounded-lg text-xs ${
              item.active ? 'text-[#6C47FF]' : 'text-white/30'
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
