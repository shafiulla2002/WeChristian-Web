"use client";
import React, { useMemo, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Menu,
  X,
  LogOut,
  Smartphone,
  Eye,
  LayoutGrid,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
} from 'lucide-react';
import { AppProvider, useApp } from '@/context/AppContext';
import {
  ADMIN_CATEGORIES,
  ADMIN_MODULES,
  AdminModuleDef,
  getCategoryForModule,
  isSubscriptionExpired,
} from '@/lib/adminModules';
import { AdminIcon } from '@/components/AdminIcon';

interface AlertState {
  visible: boolean;
  title: string;
  message: string;
  type: 'success' | 'info' | 'error' | 'warning' | 'confirm';
  confirmLabel?: string;
  onConfirm?: () => void;
}

const memberLinks = [
  { name: 'Dashboard', href: '/dashboard', icon: '🏠' },
  { name: 'Events', href: '/dashboard/events', icon: '📅' },
  { name: 'Bible', href: '/dashboard/bible', icon: '📖' },
  { name: 'Sermons', href: '/dashboard/sermons', icon: '🎧' },
  { name: 'Songs', href: '/dashboard/songs', icon: '🎵' },
  { name: 'Prayer Wall', href: '/dashboard/prayer', icon: '🙏' },
  { name: 'Notes', href: '/dashboard/notes', icon: '📝' },
  { name: 'Giving', href: '/dashboard/giving', icon: '💝' },
  { name: 'About Us', href: '/dashboard/about', icon: '🏛️' },
  { name: 'Profile', href: '/dashboard/profile', icon: '👤' },
];

function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    userData,
    member,
    activeChurch,
    isAdmin,
    isSuperAdminUser,
    isPlatformSuperAdmin,
    hasCareCellAccess,
    isImpersonating,
    impersonatedBranchName,
    stopImpersonation,
    setViewMode,
    signOut,
    loading,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    ADMIN_CATEGORIES.forEach((c) => {
      initial[c.title] = true;
    });
    return initial;
  });
  const [alertConfig, setAlertConfig] = useState<AlertState>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  const isInAdminArea = pathname.startsWith('/dashboard/admin');
  const churchName = activeChurch?.name || 'WeChristian';

  // Filter admin modules using the exact same rules as AdminNavigator.tsx
  const visibleAdminModules = useMemo(() => {
    return ADMIN_MODULES.filter((mod) => {
      if (mod.requiresParentOrg && !activeChurch?.isParentOrganization) return false;
      if (mod.requiresCareCellOrAdmin && !(isSuperAdminUser || hasCareCellAccess)) return false;
      if (mod.requiresAdminOrSuper) {
        const uType = String(member?.userType || userData?.userType || '').toUpperCase();
        if (!(uType.includes('ADMIN') || uType.includes('SUPER') || isPlatformSuperAdmin)) {
          return false;
        }
      }
      if (mod.requiresPlatformSuperAdmin && !isPlatformSuperAdmin) return false;
      return true;
    });
  }, [activeChurch?.isParentOrganization, isSuperAdminUser, hasCareCellAccess, member?.userType, userData?.userType, isPlatformSuperAdmin]);

  const groupedAdminModules = useMemo(() => {
    const map: Record<string, AdminModuleDef[]> = {};
    ADMIN_CATEGORIES.forEach((c) => {
      map[c.title] = [];
    });
    visibleAdminModules.forEach((mod) => {
      if (mod.hideOnDashboard) return;
      const cat = getCategoryForModule(mod.name);
      map[cat.title].push(mod);
    });
    return map;
  }, [visibleAdminModules]);

  const handleModuleClick = (e: React.MouseEvent, mod: AdminModuleDef) => {
    // Exact WhatsApp integration gate from AdminNavigator.tsx
    if ((mod.name === 'WhatsApp' || mod.name === 'WeCelebrations') && !activeChurch?.whatsappIntegrationEnabled) {
      e.preventDefault();
      setAlertConfig({
        visible: true,
        title: 'WhatsApp Integration Not Enabled',
        message:
          'WhatsApp Integration is not enabled for your church. Please contact the We Christian team to activate this feature. Once enabled, you will be able to use WhatsApp Integration from the We Celebration module and Church Settings.',
        type: 'info',
      });
      return;
    }

    // Exact Subscription expired gate from AdminNavigator.tsx
    if (mod.premium && isSubscriptionExpired(activeChurch)) {
      e.preventDefault();
      setAlertConfig({
        visible: true,
        title: 'Subscription Expired',
        message: 'Your church subscription has expired. Please renew your plan to continue using this module.',
        type: 'warning',
        confirmLabel: 'View Subscription',
        onConfirm: () => router.push('/dashboard/admin/subscriptions'),
      });
      return;
    }

    setMobileOpen(false);
  };

  const handleExitBranch = () => {
    setAlertConfig({
      visible: true,
      title: 'Return to Main Church',
      message:
        'Are you sure you want to stop viewing this branch and return to your main organization dashboard?',
      type: 'confirm',
      confirmLabel: 'Yes, Return',
      onConfirm: async () => {
        await stopImpersonation();
        router.push('/dashboard/admin');
      },
    });
  };

  const toggleCategory = (title: string) => {
    setOpenCategories((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F0EA]">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
          <p className="text-sm font-bold text-[#1a2d5a]">Loading WeChristian...</p>
        </div>
      </div>
    );
  }

  const renderSidebarContent = (isMobileDrawer = false) => {
    const collapsed = !isMobileDrawer && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full">
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10 bg-[#142347] flex-shrink-0">
          <Link href={isInAdminArea && isAdmin ? '/dashboard/admin' : '/dashboard'} className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center overflow-hidden border border-white/20 flex-shrink-0 shadow-sm">
              <img
                src={activeChurch?.theme?.logoUrl || '/images/logo.png'}
                alt={churchName}
                className="w-full h-full object-cover"
              />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <h1 className="text-sm font-extrabold text-white tracking-tight truncate">
                  {churchName}
                </h1>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#FCD34D]">
                  {isInAdminArea && isAdmin ? 'Admin Portal' : 'Member Portal'}
                </p>
              </div>
            )}
          </Link>

          {isMobileDrawer ? (
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={() => setSidebarCollapsed((v) => !v)}
              className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 hidden md:flex"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Portal Switcher */}
        {isAdmin && !collapsed && (
          <div className="px-3 pt-3 pb-1 flex-shrink-0">
            <div className="grid grid-cols-2 gap-1 p-1 bg-white/10 rounded-xl">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  setViewMode('admin');
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  isInAdminArea
                    ? 'bg-[#FCD34D] text-[#1a2d5a] shadow-sm'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </button>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  setViewMode('member');
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  !isInAdminArea
                    ? 'bg-white text-[#1a2d5a] shadow-sm'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Member View
              </button>
            </div>
          </div>
        )}

        {/* Nav Links */}
        <div className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
          {isAdmin && isInAdminArea ? (
            <>
              {/* Admin Dashboard Root Link */}
              <Link
                href="/dashboard/admin"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors mb-2 ${
                  pathname === '/dashboard/admin'
                    ? 'bg-[#FCD34D] text-[#1a2d5a] shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-4 h-4 flex-shrink-0" />
                {!collapsed && <span className="truncate">Admin Dashboard</span>}
              </Link>

              {/* Exact 10 Mobile Categories */}
              {ADMIN_CATEGORIES.map((category) => {
                const items = groupedAdminModules[category.title];
                if (!items || items.length === 0) return null;
                const isOpen = openCategories[category.title] ?? true;

                return (
                  <div key={category.title} className="pt-2">
                    {!collapsed ? (
                      <button
                        onClick={() => toggleCategory(category.title)}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white/55 hover:text-white/90 transition-colors"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <AdminIcon name={category.iconName} size={12} color="#FCD34D" />
                          <span className="truncate">{category.title}</span>
                        </span>
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 flex-shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" />
                        )}
                      </button>
                    ) : (
                      <div className="my-2 border-t border-white/10" />
                    )}

                    {(collapsed || isOpen) && (
                      <div className="space-y-0.5 mt-0.5">
                        {items.map((mod) => {
                          const baseHref = mod.href.split('?')[0];
                          const isExactQuery = mod.href.includes('?');
                          const isActive = isExactQuery
                            ? false
                            : pathname === baseHref || pathname.startsWith(baseHref + '/');

                          return (
                            <Link
                              key={mod.name}
                              href={mod.href}
                              title={collapsed ? mod.name : undefined}
                              onClick={(e) => handleModuleClick(e, mod)}
                              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                                isActive
                                  ? 'bg-[#D8B369] text-[#1a2d5a] font-bold shadow-sm'
                                  : 'text-white/75 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <AdminIcon
                                name={mod.iconName}
                                size={16}
                                className="flex-shrink-0"
                                color={isActive ? '#1a2d5a' : undefined}
                              />
                              {!collapsed && <span className="truncate">{mod.name}</span>}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          ) : (
            <>
              {!collapsed && (
                <div className="text-[10px] font-extrabold text-white/50 uppercase tracking-wider mb-2 mt-1 px-3">
                  Member Portal
                </div>
              )}
              {memberLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    title={collapsed ? link.name : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-white/15 text-white font-bold'
                        : 'text-white/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className={`text-base flex-shrink-0 ${isActive ? 'opacity-100' : 'opacity-70'}`}>
                      {link.icon}
                    </span>
                    {!collapsed && <span className="truncate">{link.name}</span>}
                  </Link>
                );
              })}
            </>
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/10 bg-[#142347] flex-shrink-0">
          {!collapsed && (
            <div className="flex items-center gap-3 mb-3 px-1">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center border border-white/20 flex-shrink-0">
                <span className="text-white font-bold text-sm">
                  {(member?.name || userData?.name || 'U').charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white truncate">
                  {member?.name || userData?.name || 'Administrator'}
                </div>
                <div className="text-[11px] text-white/55 truncate">
                  {user?.phoneNumber || user?.email || ''}
                </div>
              </div>
            </div>
          )}

          <button
            onClick={signOut}
            title="Sign Out"
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-white bg-[#9C4325] hover:bg-[#82361c] transition-colors shadow-sm"
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F0EA] flex font-sans">
      {/* Desktop Sidebar */}
      <aside
        className={`${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        } bg-[#1a2d5a] text-white flex-shrink-0 hidden md:flex flex-col border-r border-white/10 transition-all duration-200 h-screen sticky top-0`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-[#1a2d5a] text-white h-full shadow-2xl z-10 flex flex-col">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Mobile Header */}
        <header className="md:hidden bg-[#1a2d5a] shadow-sm border-b border-white/10 h-14 flex items-center justify-between px-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-full bg-white overflow-hidden flex items-center justify-center flex-shrink-0">
              <img
                src={activeChurch?.theme?.logoUrl || '/images/logo.png'}
                alt={churchName}
                className="w-full h-full object-cover"
              />
            </div>
            <h1 className="text-base font-bold text-white truncate">{churchName}</h1>
          </div>
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        {/* Branch Impersonation Banner (mirrors AdminNavigator.tsx) */}
        {isImpersonating && (
          <div className="bg-[#F4F0EA] px-4 pt-3 pb-1 sticky top-0 z-20">
            <button
              onClick={handleExitBranch}
              className="w-full max-w-6xl mx-auto bg-[#1a2d5a] text-white rounded-full py-2.5 px-4 flex items-center justify-between shadow-lg hover:bg-[#142347] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center flex-shrink-0">
                  <Eye className="w-4 h-4 text-white" />
                </div>
                <div className="text-left min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                    Viewing Branch
                  </div>
                  <div className="text-sm font-extrabold truncate">
                    {impersonatedBranchName}
                  </div>
                </div>
              </div>
              <span className="bg-red-500/20 text-red-400 text-xs font-extrabold px-3.5 py-1.5 rounded-full flex-shrink-0">
                Exit
              </span>
            </button>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-[#F4F0EA]">
          {children}
        </main>
      </div>

      {/* Custom Alert Modal (mirrors AdminNavigator.tsx) */}
      {alertConfig.visible && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000] p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 flex flex-col items-center shadow-2xl">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 text-2xl ${
                alertConfig.type === 'error'
                  ? 'bg-red-100'
                  : alertConfig.type === 'confirm'
                  ? 'bg-indigo-100'
                  : alertConfig.type === 'warning'
                  ? 'bg-amber-100'
                  : alertConfig.type === 'info'
                  ? 'bg-sky-100'
                  : 'bg-green-100'
              }`}
            >
              {alertConfig.type === 'error'
                ? '❌'
                : alertConfig.type === 'confirm'
                ? '❓'
                : alertConfig.type === 'warning'
                ? '⚠️'
                : alertConfig.type === 'info'
                ? 'ℹ️'
                : '✅'}
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 mb-2 text-center">
              {alertConfig.title}
            </h3>
            <p className="text-sm text-slate-600 text-center mb-6 leading-relaxed">
              {alertConfig.message}
            </p>
            <div className="flex items-center justify-center gap-3 w-full">
              {alertConfig.type === 'confirm' || alertConfig.type === 'warning' ? (
                <button
                  onClick={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
                  className="px-6 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
              ) : null}
              <button
                onClick={() => {
                  const cb = alertConfig.onConfirm;
                  setAlertConfig((prev) => ({ ...prev, visible: false }));
                  if (cb) cb();
                }}
                className={`px-7 py-2.5 rounded-xl text-white text-sm font-bold min-w-[120px] transition-colors ${
                  alertConfig.type === 'error'
                    ? 'bg-red-500 hover:bg-red-600'
                    : alertConfig.type === 'confirm'
                    ? 'bg-[#1a2d5a] hover:bg-[#142347]'
                    : alertConfig.type === 'warning'
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : alertConfig.type === 'info'
                    ? 'bg-sky-500 hover:bg-sky-600'
                    : 'bg-green-500 hover:bg-green-600'
                }`}
              >
                {alertConfig.confirmLabel || (alertConfig.type === 'confirm' ? 'Yes, Return' : 'Got it')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <DashboardShell>{children}</DashboardShell>
    </AppProvider>
  );
}
