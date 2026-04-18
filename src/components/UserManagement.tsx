'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, Trash2, Edit3, Unlock, Coins } from 'lucide-react';
import { toast } from 'sonner';

interface AdminUserView {
  id: string;
  full_name: string;
  email: string;
  wallet: {
    balance: number;
    frozen: boolean;
    risk_tier: string;
  };
  transaction_count: number;
  fraud_flags: number;
}

export function UserManagement() {
  const [users, setUsers] = useState<AdminUserView[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin-users');
      const data = await res.json();
      if (data.users) {
        setUsers(data.users);
      }
    } catch (e) {
      toast.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    const interval = setInterval(fetchUsers, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdatePoints = async (userId: string, action: 'add_points' | 'subtract_points', amount: number) => {
    try {
      const res = await fetch('/api/admin-users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, action, amount }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Points updated successfully! New balance: ${data.new_balance}`);
        fetchUsers();
      } else {
        toast.error(data.error || 'Failed to update points');
      }
    } catch {
      toast.error('Network error while updating points');
    }
  };

  const handleUnfreeze = async (userId: string) => {
    try {
      const res = await fetch('/api/admin-users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, action: 'unfreeze' }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('User wallet unfrozen');
        fetchUsers();
      } else {
        toast.error(data.error || 'Failed to unfreeze wallet');
      }
    } catch {
      toast.error('Network error while unfreezing wallet');
    }
  };

  const handleResetUser = async (userId: string) => {
    if (!confirm('Are you sure you want to reset this user? All their transactions and fraud events will be deleted.')) return;
    
    try {
      const res = await fetch('/api/admin-users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('User data reset successfully');
        fetchUsers();
      } else {
        toast.error(data.error || 'Failed to reset user');
      }
    } catch {
      toast.error('Network error while resetting user');
    }
  };

  return (
    <Card className="border-indigo-500/20 bg-indigo-500/[0.03] backdrop-blur-sm mt-6">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-white text-lg">
          <Users className="w-5 h-5 text-indigo-400" />
          User Management
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-16 bg-white/5 rounded-lg animate-pulse" />
        ) : users.length === 0 ? (
          <p className="text-sm text-white/50 text-center py-4">No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white/50">User Info</TableHead>
                  <TableHead className="text-white/50">Wallet Balance</TableHead>
                  <TableHead className="text-white/50">Status & Risk</TableHead>
                  <TableHead className="text-white/50 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id} className="border-white/5 hover:bg-white/5">
                    <TableCell>
                      <p className="text-white font-medium text-sm">{user.full_name}</p>
                      <p className="text-white/40 text-xs">{user.email}</p>
                    </TableCell>
                    <TableCell>
                      <span className="text-[#A78BFA] font-bold">⚡ {user.wallet?.balance || 0} pts</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {user.wallet?.frozen ? (
                          <Badge variant="outline" className="bg-red-500/10 text-red-400 border-red-500/20">Frozen</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Active</Badge>
                        )}
                        <Badge variant="outline" className={
                          user.wallet?.risk_tier === 'high_risk' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                          user.wallet?.risk_tier === 'med_risk' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                          'bg-white/5 text-white/40 border-white/10'
                        }>
                          {user.wallet?.risk_tier?.replace('_', ' ') || 'low risk'}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const input = prompt('Enter points to ADD to user balance:', '100');
                            const amount = parseInt(input || '0');
                            if (amount > 0) handleUpdatePoints(user.id, 'add_points', amount);
                          }}
                          className="bg-white/5 border-white/10 hover:bg-white/10 text-white/80"
                        >
                          <Coins className="w-4 h-4 mr-1" />
                          + Pts
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const input = prompt('Enter points to SUBTRACT from user balance:', '100');
                            const amount = parseInt(input || '0');
                            if (amount > 0) handleUpdatePoints(user.id, 'subtract_points', amount);
                          }}
                          className="bg-white/5 border-white/10 hover:bg-white/10 text-white/80"
                        >
                          <Coins className="w-4 h-4 mr-1" />
                          - Pts
                        </Button>
                        {user.wallet?.frozen && (
                          <Button
                            size="sm"
                            onClick={() => handleUnfreeze(user.id)}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white"
                          >
                            <Unlock className="w-4 h-4 mr-1" />
                            Unfreeze
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleResetUser(user.id)}
                          className="border-red-500/30 text-red-400 hover:bg-red-500/10 ml-2"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
