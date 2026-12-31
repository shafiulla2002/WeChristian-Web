"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Shield, Building2, Eye, Award, BookOpen, Ticket } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

export default function SuperAdminDashboardPage() {
  const router = useRouter();
  const { impersonateBranch } = useApp();
  const [activeTab, setActiveTab] = useState<'churches' | 'dailyQuiz' | 'verses' | 'vouchers'>('churches');
  const [churches, setChurches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const snap = await getDocs(collection(db, 'churches'));
        setChurches(snap.docs.filter((d) => d.id !== 'global').map((d) => ({ id: d.id, ...d.data() })));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleManage = async (c: any) => {
    await impersonateBranch(c.id, c.name || 'Church');
    router.push('/dashboard/admin');
  };

  return (
    <div className="min-h-full bg-[#0a0f1e] text-white">
      <div className="border-b border-white/10 px-4 sm:px-8 py-5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/80 hover:text-white"><ChevronLeft className="w-5 h-5 mr-0.5" /> Back</Link>
            <span className="text-white/20 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif flex items-center gap-2"><Shield className="w-5 h-5 text-[#FCD34D]" /> App Admin</h1>
              <p className="text-xs text-slate-400">Platform Super Admin Control Center · {churches.length} churches</p>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto mt-4 flex flex-wrap gap-2">
          {[
            { key: 'churches', label: 'Churches', icon: Building2 },
            { key: 'dailyQuiz', label: 'Daily Quiz', icon: Award },
            { key: 'verses', label: 'Verses Manager', icon: BookOpen },
            { key: 'vouchers', label: 'Vouchers', icon: Ticket },
          ].map((t) => (
            <button key={t.key} onClick={() => setActiveTab(t.key as any)} className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${activeTab === t.key ? 'bg-[#FCD34D] text-[#0a0f1e]' : 'bg-white/10 text-white hover:bg-white/20'}`}>
              <t.icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6">
        {activeTab === 'churches' ? (
          loading ? (
            <div className="py-16 text-center text-slate-400 font-bold">Loading churches...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {churches.map((c) => (
                <div key={c.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-white truncate">{c.name || c.id}</h3>
                      <p className="text-xs text-[#FCD34D]">{c.churchCode || c.subdomain || ''}</p>
                    </div>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                      {c.subscription?.status || c.subscriptionTier || 'active'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mb-4 truncate">{c.contactEmail || c.contactPhone || 'No contact info'}</div>
                  <button onClick={() => handleManage(c)} className="mt-auto w-full py-2.5 rounded-xl bg-[#FCD34D] text-[#0a0f1e] text-xs font-extrabold flex items-center justify-center gap-1.5 hover:bg-[#fbbf24]">
                    <Eye className="w-4 h-4" /> Open Church Admin
                  </button>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center text-slate-300 text-sm">
            Platform {activeTab === 'dailyQuiz' ? 'Daily Quiz Manager' : activeTab === 'verses' ? 'Verses Manager' : 'Vouchers Manager'} ready to connect with global collections.
          </div>
        )}
      </div>
    </div>
  );
}
