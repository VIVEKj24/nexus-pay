'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Shield, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from 'sonner';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/admin-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        toast.success('Welcome, Admin!');
        router.push('/admin/dashboard');
      } else {
        toast.error('Invalid admin credentials');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('admin@nexuspay.in');
    setPassword('admin123');
  };

  return (
    <div className="min-h-screen bg-[#06050E] flex items-center justify-center p-4 relative overflow-hidden">
      <Toaster theme="dark" position="top-right" richColors />

      {/* Background effects — darker/more dramatic for admin */}
      <div className="absolute inset-0">
        <div className="absolute top-1/3 left-1/3 w-96 h-96 bg-red-900/10 rounded-full blur-[128px]" />
        <div className="absolute bottom-1/3 right-1/3 w-96 h-96 bg-[#6C47FF]/10 rounded-full blur-[128px]" />
      </div>

      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,0,0,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,0,0,0.01)_1px,transparent_1px)] bg-[size:64px_64px]" />

      <div className="relative z-10 w-full max-w-md space-y-8">
        {/* Logo */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 mb-4">
            <Shield className="w-4 h-4 text-red-400" />
            <span className="text-sm text-red-300 font-medium">Admin Portal</span>
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">
            Nexus<span className="text-[#6C47FF]">Pay</span>
          </h1>
          <p className="text-white/40">Admin Control Panel</p>
        </div>

        {/* Login Card */}
        <Card className="border border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-white text-xl">Admin Login</CardTitle>
            <CardDescription className="text-white/40">Access the admin dashboard</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="admin-email" className="text-white/70">Email</Label>
                <Input
                  id="admin-email"
                  type="email"
                  placeholder="admin@nexuspay.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/25 focus:border-red-500/50 focus:ring-red-500/20"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-password" className="text-white/70">Password</Label>
                <Input
                  id="admin-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/25 focus:border-red-500/50 focus:ring-red-500/20"
                  required
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-red-600 to-[#6C47FF] hover:from-red-500 hover:to-[#5A37EF] text-white shadow-lg h-11 text-base font-medium gap-2 transition-all"
              >
                {loading ? 'Authenticating...' : 'Access Admin Panel'}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Demo credentials */}
        <Card
          className="border border-red-500/20 bg-red-500/5 cursor-pointer hover:bg-red-500/10 transition-colors"
          onClick={fillDemo}
        >
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
              <Shield className="w-5 h-5 text-red-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-white/80">Admin Demo</p>
              <p className="text-xs text-white/40">admin@nexuspay.in / admin123</p>
            </div>
            <span className="text-xs text-red-400 font-medium">Click to fill →</span>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-white/20">
          <a href="/login" className="text-[#6C47FF]/60 hover:text-[#6C47FF] transition-colors">
            ← Back to User Login
          </a>
        </p>
      </div>
    </div>
  );
}
