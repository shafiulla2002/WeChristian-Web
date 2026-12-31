"use client";
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, LogOut, Smartphone } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  ADMIN_CATEGORIES,
  ADMIN_MODULES,
  AdminModuleDef,
  FULL_WIDTH_MODULES,
  getCategoryForModule,
  isSubscriptionExpired,
} from '@/lib/adminModules';
import { AdminIcon } from '@/components/AdminIcon';

export default function AdminDashboardPage() {
  const router = useRouter();
  const {
    member,
    userData,
    activeChurch,
    isSuperAdminUser,
    isPlatformSuperAdmin,
    hasCareCellAccess,
    setViewMode,
    signOut,
  } = useApp();

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'info' | 'warning';
    confirmLabel?: string;
    onConfirm?: () => void;
  }>({ visible: false, title: '', message: '', type: 'info' });

  const churchName = activeChurch?.name || 'Your Church';

  // Filter modules using the exact same role rules as AdminNavigator.tsx
  const visibleModules = useMemo(() => {
    return ADMIN_MODULES.filter((mod) => {
      if (mod.hideOnDashboard) return false;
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

  const categorizedModules = useMemo(() => {
    const map: Record<string, AdminModuleDef[]> = {};
    ADMIN_CATEGORIES.forEach((cat) => {
      map[cat.title] = [];
    });
    visibleModules.forEach((mod) => {
      const cat = getCategoryForModule(mod.name);
      map[cat.title].push(mod);
    });
    return map;
  }, [visibleModules]);

  const handleCardClick = (e: React.MouseEvent, mod: AdminModuleDef) => {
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
    }
  };

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-10">
        {/* Executive Top Hero / Topper Card (mirrors mobile AdminDashboard.tsx) */}
        <div
          className="relative rounded-3xl overflow-hidden border border-black bg-[#FDFBF7] shadow-xl mb-6 sm:mb-8"
          style={{ minHeight: '215px' }}
        >
          <img
            src="/images/admin_hero_church_2.png"
            alt="Admin Dashboard Banner"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="relative z-10 px-5 sm:px-8 py-6 sm:py-8 w-[74%] sm:w-[66%] md:w-[60%] min-h-[215px] flex flex-col">
            {/* Top-left row: Church Logo & Church Name */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white border border-slate-200 overflow-hidden flex items-center justify-center shadow-sm flex-shrink-0">
                <img
                  src={activeChurch?.theme?.logoUrl || '/images/logo.png'}
                  alt={churchName}
                  className="w-full h-full object-cover"
                />
              </div>
              <h2 className="text-[#1a2d5a] text-base sm:text-lg md:text-xl font-extrabold leading-tight line-clamp-3">
                {churchName}
              </h2>
            </div>

            {/* Middle group: Title & Separator */}
            <div className="flex-1 flex flex-col justify-center pt-2">
              <h1
                className="text-[#b45309] text-2xl sm:text-3xl md:text-4xl font-semibold italic mb-2"
                style={{ fontFamily: 'Georgia, serif' }}
              >
                Admin Dashboard
              </h1>
              <div className="h-[3px] w-11 bg-[#b45309] rounded-full" />
            </div>
          </div>
        </div>

        {/* Categorized Module Grid (exact 10 categories from mobile app) */}
        <div className="space-y-6 sm:space-y-8">
          {ADMIN_CATEGORIES.map((category) => {
            const mods = categorizedModules[category.title];
            if (!mods || mods.length === 0) return null;

            // Keep full-width cards at the end of each section just like mobile
            const sortedMods = [...mods].sort((a, b) => {
              const aFull = FULL_WIDTH_MODULES.includes(a.name);
              const bFull = FULL_WIDTH_MODULES.includes(b.name);
              if (aFull === bFull) return 0;
              return aFull ? 1 : -1;
            });

            return (
              <section key={category.title}>
                {/* Category Header */}
                <div className="flex items-center mb-3.5 sm:mb-4">
                  <div
                    className="w-7 h-7 rounded-md flex items-center justify-center mr-2.5 flex-shrink-0"
                    style={{ backgroundColor: `${category.color}20` }}
                  >
                    <AdminIcon
                      name={category.iconName}
                      size={16}
                      color={category.color}
                      strokeWidth={2.5}
                    />
                  </div>
                  <h3
                    className="text-base sm:text-lg font-bold tracking-wide flex-shrink-0"
                    style={{ color: category.color, fontFamily: 'Georgia, serif' }}
                  >
                    {category.title}
                  </h3>
                  <div
                    className="flex-1 h-px ml-3.5"
                    style={{ backgroundColor: `${category.color}40` }}
                  />
                </div>

                {/* Responsive Grid: 2 cols mobile, 3-4 cols desktop; full-width cards span full row */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {sortedMods.map((mod) => {
                    const isFullWidth = FULL_WIDTH_MODULES.includes(mod.name);
                    const labelText = mod.displayTitle || mod.name;
                    const bgColor = mod.cardBg || '#ffffff';

                    return (
                      <Link
                        key={mod.name}
                        href={mod.href}
                        onClick={(e) => handleCardClick(e, mod)}
                        className={`group relative rounded-[18px] overflow-hidden border shadow-md hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 flex ${
                          isFullWidth
                            ? 'col-span-2 sm:col-span-3 lg:col-span-4 h-[132px] sm:h-[146px]'
                            : 'h-[108px] sm:h-[124px]'
                        }`}
                        style={{
                          backgroundColor: bgColor,
                          borderColor: `${category.color}25`,
                        }}
                      >
                        {mod.cardImage ? (
                          <>
                            <img
                              src={mod.cardImage}
                              alt={mod.name}
                              className={`absolute inset-0 w-full h-full transition-transform duration-300 group-hover:scale-105 ${
                                mod.imageContain ? 'object-contain' : 'object-cover'
                              } ${mod.name === 'Promises' ? '-translate-y-3' : ''} ${
                                mod.name === 'Members' ? 'scale-[1.25] translate-y-2' : ''
                              }`}
                            />
                            <div
                              className="absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(to bottom, rgba(0,0,0,0.08), rgba(0,0,0,0.72))',
                              }}
                            />
                            <div className="relative z-10 w-full h-full flex flex-col justify-end p-3 sm:p-3.5">
                              <span
                                className={`text-white font-extrabold whitespace-pre-line leading-tight ${
                                  isFullWidth
                                    ? 'text-lg sm:text-2xl'
                                    : 'text-[13px] sm:text-[15px]'
                                }`}
                                style={{
                                  textShadow: '0px 1px 4px rgba(0,0,0,0.85)',
                                }}
                              >
                                {labelText}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="w-full h-full p-3 sm:p-4 flex flex-col justify-between">
                            <div className="flex items-center justify-between">
                              <div
                                className="w-9 h-9 rounded-full flex items-center justify-center"
                                style={{ backgroundColor: `${category.color}15` }}
                              >
                                <AdminIcon
                                  name={mod.iconName}
                                  size={18}
                                  color={category.color}
                                  strokeWidth={2.5}
                                />
                              </div>
                              {isFullWidth && (
                                <ChevronRight size={18} color={category.color} />
                              )}
                            </div>
                            <span className="text-[#1e293b] font-extrabold text-sm whitespace-pre-line leading-tight">
                              {labelText}
                            </span>
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Bottom Actions Container (mirrors mobile AdminDashboard.tsx) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-8 pb-4 max-w-xl mx-auto">
          <button
            onClick={signOut}
            className="w-full sm:flex-1 bg-[#9C4325] hover:bg-[#82361c] text-white font-extrabold text-sm tracking-wide py-3.5 px-6 rounded-full shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>

          <button
            onClick={() => setViewMode('member')}
            className="w-full sm:flex-1 bg-[#1a2d5a] hover:bg-[#142347] text-white font-extrabold text-sm tracking-wide py-3.5 px-6 rounded-full border border-[#FCD34D]/50 shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <Smartphone className="w-4 h-4 text-[#FCD34D]" />
            <span>Member View</span>
          </button>
        </div>
      </div>

      {/* Custom Alert Modal */}
      {alertConfig.visible && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000] p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 flex flex-col items-center shadow-2xl">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 text-2xl ${
                alertConfig.type === 'warning' ? 'bg-amber-100' : 'bg-sky-100'
              }`}
            >
              {alertConfig.type === 'warning' ? '⚠️' : 'ℹ️'}
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 mb-2 text-center">
              {alertConfig.title}
            </h3>
            <p className="text-sm text-slate-600 text-center mb-6 leading-relaxed">
              {alertConfig.message}
            </p>
            <div className="flex items-center justify-center gap-3">
              {alertConfig.type === 'warning' && (
                <button
                  onClick={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
                  className="px-6 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={() => {
                  const cb = alertConfig.onConfirm;
                  setAlertConfig((prev) => ({ ...prev, visible: false }));
                  if (cb) cb();
                }}
                className={`px-7 py-2.5 rounded-xl text-white text-sm font-bold min-w-[120px] ${
                  alertConfig.type === 'warning'
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-sky-500 hover:bg-sky-600'
                }`}
              >
                {alertConfig.confirmLabel || 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
