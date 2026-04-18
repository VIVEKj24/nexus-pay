'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { WalletCard } from '@/components/WalletCard';
import { BillCard } from '@/components/BillCard';
import { PaymentModal } from '@/components/PaymentModal';
import { TransactionTable } from '@/components/TransactionTable';
import { useWalletStore } from '@/store/useWalletStore';
import { useTransactionStore } from '@/store/useTransactionStore';
import { type BillerInfo, BILLERS } from '@/lib/types';
import {
  LayoutDashboard,
  CreditCard,
  Gift,
  History,
  LogOut,
  Zap,
  Menu,
  X,
  User,
  Mail,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', active: true },
  { label: 'Pay Bills', icon: CreditCard, href: '/dashboard', active: false },
  { label: 'Rewards', icon: Gift, href: '/rewards', active: false },
  { label: 'History', icon: History, href: '/dashboard', active: false },
];

interface UserInfo {
  id: string;
  email: string;
  name: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [selectedBiller, setSelectedBiller] = useState<BillerInfo | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [user, setUser] = useState<UserInfo | null>(null);
  const { fetchWallet, frozen } = useWalletStore();
  const { fetchTransactions } = useTransactionStore();

  useEffect(() => {
    // Check auth
    const userData = localStorage.getItem('nexuspay_user');
    if (!userData) {
      router.push('/login');
      return;
    }
    try {
      setUser(JSON.parse(userData));
    } catch {
      router.push('/login');
      return;
    }

    fetchWallet();
    fetchTransactions();

    // Poll for updates aggressively every 1 second for zero-latency feel
    const interval = setInterval(() => {
      fetchWallet(true);
      fetchTransactions(true);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handlePayClick = (biller: BillerInfo) => {
    setSelectedBiller(biller);
    setModalOpen(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('nexuspay_user');
    toast.success('Signed out successfully');
    router.push('/login');
  };

  // Get initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-[#06050E] text-white">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between p-4 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-[#6C47FF]" />
          <span className="font-bold text-lg">NexusPay</span>
        </div>
        <div className="flex items-center gap-2">
          {user && (
            <div className="w-8 h-8 rounded-full bg-[#6C47FF]/30 flex items-center justify-center text-xs font-bold text-[#A78BFA]">
              {getInitials(user.name)}
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-white/60"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar — Desktop */}
        <aside className="hidden lg:flex flex-col w-64 min-h-screen border-r border-white/10 bg-white/[0.02] p-6">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-9 h-9 rounded-lg bg-[#6C47FF] flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold">NexusPay</span>
          </div>

          {/* User Info Card in Sidebar */}
          {user && (
            <div className="mb-6 p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6C47FF] to-[#A78BFA] flex items-center justify-center text-sm font-bold text-white shadow-lg shadow-[#6C47FF]/20">
                  {getInitials(user.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                  <p className="text-xs text-white/40 truncate">{user.email}</p>
                </div>
              </div>
              <div className="text-xs text-white/30 flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Online
              </div>
            </div>
          )}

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

        {/* Mobile Nav Overlay */}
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

              {/* User Info in Mobile Nav */}
              {user && (
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6C47FF] to-[#A78BFA] flex items-center justify-center text-sm font-bold text-white">
                      {getInitials(user.name)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{user.name}</p>
                      <p className="text-xs text-white/40">{user.email}</p>
                    </div>
                  </div>
                </div>
              )}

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
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-white/30 hover:text-red-400 w-full"
              >
                <LogOut className="w-4.5 h-4.5" />
                Sign Out
              </button>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full">
          {/* Header with user info + logout */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">
                Welcome back, {user?.name?.split(' ')[0] || 'User'} 👋
              </h1>
              <p className="text-white/40 mt-1 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" />
                {user?.email || ''}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="hidden md:flex border-white/10 bg-white/5 text-white/50 hover:text-red-400 hover:bg-red-500/5 hover:border-red-500/20 gap-2 transition-all"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>

          {/* Wallet Card */}
          <div className="mb-8">
            <WalletCard />
          </div>

          {/* Quick Pay Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#6C47FF]" />
                Quick Pay — Add a Bill Payment
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {BILLERS.map((biller) => (
                <BillCard
                  key={biller.name}
                  biller={biller}
                  onPayClick={handlePayClick}
                  disabled={frozen}
                />
              ))}
            </div>
          </div>

          {/* Transaction History */}
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <History className="w-5 h-5 text-[#6C47FF]" />
              Transaction History
            </h2>
            <TransactionTable />
          </div>
        </main>
      </div>

      {/* Payment Modal */}
      <PaymentModal
        biller={selectedBiller}
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setSelectedBiller(null);
        }}
      />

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
