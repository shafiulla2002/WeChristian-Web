"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { ChevronLeft, HeartHandshake, Search, CheckCircle2, XCircle, Trash2 } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';

export default function AdminMatrimonyScreenPage() {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const snap = await getDocs(collection(db, 'matrimony_profiles'));
        setProfiles(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error('Error loading matrimony profiles:', err);
        setProfiles([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    await setDoc(doc(db, 'matrimony_profiles', id), { status, verificationStatus: status, updatedAt: new Date().toISOString() }, { merge: true });
    setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, status, verificationStatus: status } : p)));
  };

  const removeProfile = async (id: string) => {
    if (!window.confirm('Delete this matrimony profile?')) return;
    await deleteDoc(doc(db, 'matrimony_profiles', id));
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  };

  const filtered = useMemo(() => {
    return profiles.filter((p) => {
      const st = String(p.status || p.verificationStatus || 'pending').toLowerCase();
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!`${p.fullName || p.name || ''} ${p.city || ''} ${p.churchName || ''}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [profiles, statusFilter, searchQuery]);

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center gap-3">
          <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white"><ChevronLeft className="w-5 h-5 mr-0.5" /> Back</Link>
          <span className="text-white/30 text-2xl font-light">|</span>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-serif">We Christian Matrimony</h1>
            <p className="text-xs text-[#aac4e8]">{profiles.length} total profiles</p>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-5">
        <div className="flex flex-wrap gap-2">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
            <button key={st} onClick={() => setStatusFilter(st)} className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase border ${statusFilter === st ? 'bg-[#1a2d5a] text-white border-[#1a2d5a]' : 'bg-white text-[#1a2d5a] border-[#DED0AC]'}`}>
              {st}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7593] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input type="text" placeholder="Search profiles by name, city, or church..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm" />
        </div>

        {loading ? (
          <div className="py-16 flex justify-center"><div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" /></div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold"><HeartHandshake className="w-10 h-10 text-[#047857] mx-auto mb-2" />No matrimony profiles found.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((p) => {
              const st = String(p.status || p.verificationStatus || 'pending').toLowerCase();
              return (
                <div key={p.id} className="bg-white rounded-2xl border border-[#DED0AC] p-5 shadow-sm flex flex-col">
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#1a2d5a]">{p.fullName || p.name || 'Profile'}</h3>
                      <p className="text-xs text-[#6B7593]">{p.gender || ''} {p.age ? `· ${p.age} yrs` : ''} {p.city ? `· ${p.city}` : ''}</p>
                    </div>
                    <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${st === 'approved' ? 'bg-emerald-100 text-emerald-800' : st === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>
                      {st}
                    </span>
                  </div>
                  {p.churchName && <p className="text-xs text-[#047857] font-bold mb-3">{p.churchName}</p>}
                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex gap-1.5">
                      {st !== 'approved' && (
                        <button onClick={() => updateStatus(p.id, 'approved')} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Approve</button>
                      )}
                      {st !== 'rejected' && (
                        <button onClick={() => updateStatus(p.id, 'rejected')} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-[11px] font-bold flex items-center gap-1"><XCircle className="w-3 h-3" /> Reject</button>
                      )}
                    </div>
                    <button onClick={() => removeProfile(p.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
