'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Music, LayoutDashboard, LogIn, LogOut } from 'lucide-react';
import { Button } from '../ui/Button';
import { useAuthStore, UserRole } from '@/lib/store';
import { ThemeToggle } from './ThemeToggle';
import { NotificationBell } from './NotificationBell';

const roleBadgeColors: Record<UserRole, string> = {
  SUPER_ADMIN: 'bg-red-100 text-red-700 border-red-200',
  ADMIN: 'bg-amber-100 text-amber-700 border-amber-200',
  SUBSCRIBED_USER: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  FREE_USER: 'bg-slate-100 text-slate-600 border-slate-200',
};

const roleLabels: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  SUBSCRIBED_USER: 'Pro',
  FREE_USER: 'Free',
};

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <nav className="border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="bg-violet-600 p-2 rounded-xl group-hover:rotate-12 transition-transform duration-300 shadow-lg shadow-violet-200">
            <Music className="text-white h-5 w-5" />
          </div>
          <div className="flex flex-col -space-y-1">
            <span className="font-black text-xl tracking-tight text-slate-900 dark:text-white italic">LofiMaker</span>
            <span className="text-[10px] font-bold text-violet-500 uppercase tracking-tighter">SaaS Edition</span>
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600 dark:text-slate-400 mr-auto ml-12">
           <Link href="/pricing" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Pricing</Link>
           <Link href="#" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Showcase</Link>
           <Link href="#" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Community</Link>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          {isAuthenticated && <NotificationBell />}
          {!isAuthenticated ? (
            <>
              <Link href="/login">
                <Button
                  variant="outline"
                  size="sm"
                  icon={LogIn}
                  className="hidden sm:inline-flex"
                >
                  Login
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="shadow-lg shadow-violet-100">
                  Get Started
                </Button>
              </Link>
            </>
          ) : (
            <>
              <div className="hidden sm:flex items-center gap-2 mr-2 px-3 py-1 bg-slate-100 rounded-full border border-slate-200">
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tighter">{user?.email}</span>
              </div>
              {user && (
                <span className={`hidden sm:inline-flex text-[10px] font-bold uppercase tracking-tight px-2 py-0.5 rounded-full border ${roleBadgeColors[user.role]}`}>
                  {roleLabels[user.role]}
                </span>
              )}
              <Link href="/dashboard">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={LayoutDashboard}
                  className="text-violet-600 hover:text-violet-700 hover:bg-violet-50"
                >
                  Dashboard
                </Button>
              </Link>
              <Button
                size="sm"
                variant="outline"
                icon={LogOut}
                onClick={handleLogout}
                className="text-slate-600 hover:text-red-600 hover:border-red-200"
              >
                Logout
              </Button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
