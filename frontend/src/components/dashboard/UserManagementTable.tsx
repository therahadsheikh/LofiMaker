'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Crown } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { useAuthStore, UserRole } from '@/lib/store';
import { useToastStore } from '@/lib/toastStore';

interface UserRow {
  id: string;
  email: string;
  role: string;
  emailVerified: boolean;
  isVerified: boolean;
  createdAt: string;
  jobCount: number;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const ROLES: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'SUBSCRIBED_USER', 'FREE_USER'];

const roleBadgeColors: Record<string, string> = {
  SUPER_ADMIN: 'bg-red-100 text-red-700',
  ADMIN: 'bg-amber-100 text-amber-700',
  SUBSCRIBED_USER: 'bg-emerald-100 text-emerald-700',
  FREE_USER: 'bg-slate-100 text-slate-600',
};

export function UserManagementTable() {
  const currentUser = useAuthStore((s) => s.user);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const { addToast } = useToastStore();

  const fetchUsers = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await adminApi.listUsers(page);
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId: string, newRole: string) => {
    setUpdatingId(userId);
    try {
      await adminApi.updateUserRole(userId, newRole);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update role');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleForcePremium = async (userId: string) => {
    try {
      const { data } = await adminApi.forceAssignPremium(userId);
      addToast(data.message, 'success');
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: 'SUBSCRIBED_USER' } : u))
      );
    } catch (err: any) {
      addToast(err.response?.data?.error || 'Failed to assign premium', 'error');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse">
        <div className="h-5 bg-slate-200 rounded w-40 mb-4" />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-12 bg-slate-100 rounded mb-2" />
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h3 className="font-semibold text-slate-900">User Management</h3>
        <p className="text-sm text-slate-500">{pagination.total} total users</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left px-6 py-3 font-semibold">Email</th>
              <th className="text-left px-6 py-3 font-semibold">Role</th>
              <th className="text-center px-6 py-3 font-semibold">Verified</th>
              <th className="text-center px-6 py-3 font-semibold">Jobs</th>
              <th className="text-left px-6 py-3 font-semibold">Joined</th>
              <th className="text-center px-6 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-3 font-medium text-slate-900">{user.email}</td>
                <td className="px-6 py-3">
                  {user.id === currentUser?.id ? (
                    <span className={`inline-flex text-xs font-semibold px-2.5 py-1 rounded-full ${roleBadgeColors[user.role]}`}>
                      {user.role.replace(/_/g, ' ')}
                    </span>
                  ) : (
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, e.target.value)}
                      disabled={updatingId === user.id}
                      className="text-xs font-semibold px-2 py-1 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-violet-500 outline-none disabled:opacity-50"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  )}
                </td>
                <td className="px-6 py-3 text-center">
                  <span className={`inline-flex h-2 w-2 rounded-full ${user.emailVerified ? 'bg-green-500' : 'bg-slate-300'}`} />
                </td>
                <td className="px-6 py-3 text-center font-medium text-slate-600">{user.jobCount}</td>
                <td className="px-6 py-3 text-slate-500">{new Date(user.createdAt).toLocaleDateString()}</td>
                <td className="px-6 py-3 text-center">
                  {user.id !== currentUser?.id && user.role === 'FREE_USER' && (
                    <button
                      onClick={() => handleForcePremium(user.id)}
                      title="Grant lifetime premium"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200 transition-colors"
                    >
                      <Crown className="h-3 w-3" /> Premium
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-sm text-slate-500">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => fetchUsers(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => fetchUsers(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
