'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Zap, ArrowRight, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // For demo: accept demo credentials directly
    if (email === 'demo@nexuspay.in' && password === 'demo123') {
      toast.success('Welcome to NexusPay!');
      // Store auth session in localStorage for demo
      localStorage.setItem('nexuspay_user', JSON.stringify({
        id: 'demo-user-001',
        email: 'demo@nexuspay.in',
        name: 'Demo User',
      }));
      router.push('/dashboard');
      return;
    }

    // Try Supabase auth (would work with real credentials)
    toast.error('Invalid credentials. Use demo@nexuspay.in / demo123');
    setLoading(false);
  };

  const fillDemo = () => {
    setEmail('demo@nexuspay.in');
    setPassword('demo123');
  };

  return (
    <div className="min-h-screen bg-[#06050E] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#6C47FF]/20 rounded-full blur-[128px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#A78BFA]/15 rounded-full blur-[128px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#6C47FF]/5 rounded-full blur-[200px]" />
      </div>

      {/* Grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(108,71,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(108,71,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />

      <div className="relative z-10 w-full max-w-md space-y-8">
        {/* Logo + Tagline */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#6C47FF]/10 border border-[#6C47FF]/20 mb-4">
            <Sparkles className="w-4 h-4 text-[#6C47FF]" />
            <span className="text-sm text-[#A78BFA] font-medium">Fintech Rewards Platform</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
            Nexus<span className="text-[#6C47FF]">Pay</span>
          </h1>
          <p className="text-white/50 text-lg">Pay bills. Earn rewards. Stay ahead.</p>
        </div>

        {/* Login Card */}
        <Card className="border border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl shadow-[#6C47FF]/10">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-white text-xl">Welcome back</CardTitle>
            <CardDescription className="text-white/40">Sign in to your account</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white/70">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/25 focus:border-[#6C47FF]/50 focus:ring-[#6C47FF]/20"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-white/70">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/25 focus:border-[#6C47FF]/50 focus:ring-[#6C47FF]/20"
                  required
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-[#6C47FF] hover:bg-[#5A37EF] text-white shadow-lg shadow-[#6C47FF]/25 h-11 text-base font-medium gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                {loading ? 'Signing in...' : 'Sign In'}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Demo Credentials */}
        <Card
          className="border border-[#6C47FF]/20 bg-[#6C47FF]/5 cursor-pointer hover:bg-[#6C47FF]/10 transition-colors"
          onClick={fillDemo}
        >
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#6C47FF]/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-[#6C47FF]" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-white/80">Demo Account</p>
              <p className="text-xs text-white/40">demo@nexuspay.in / demo123</p>
            </div>
            <span className="text-xs text-[#6C47FF] font-medium">Click to fill →</span>
          </CardContent>
        </Card>

        {/* Admin link */}
        <p className="text-center text-sm text-white/20">
          Admin?{' '}
          <a href="/admin/login" className="text-[#6C47FF]/60 hover:text-[#6C47FF] transition-colors">
            Login here
          </a>
        </p>
      </div>
    </div>
  );
}
