"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Building2, Eye, MapPin, Phone } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

export default function AdminOrganizationPage() {
  const router = useRouter();
  const { primaryChurchId, impersonateBranch } = useApp();
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (primaryChurchId) fetchBranches();
  }, [primaryChurchId]);

  const fetchBranches = async () => {
    if (!primaryChurchId) return;
    setLoading(true);
    try {
      const q = query(collection(db, 'churches'), where('parentChurchId', '==', primaryChurchId));
      const snap = await getDocs(q);
      setBranches(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Error loading branches:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchBranch = async (branch: any) => {
    await impersonateBranch(branch.id, branch.name || 'Branch');
    router.push('/dashboard/admin');
  };

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center gap-3">
          <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
            <ChevronLeft className="w-5 h-5 mr-0.5" />
            Back
          </Link>
          <span className="text-white/30 text-2xl font-light">|</span>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-serif">Church Branches</h1>
            <p className="text-xs text-[#aac4e8]">{branches.length} linked branch church(es)</p>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
          </div>
        ) : branches.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
            <Building2 className="w-10 h-10 text-[#1a2d5a] mx-auto mb-2" />
            No branch churches linked to this organization yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {branches.map((branch) => (
              <div key={branch.id} className="bg-white rounded-2xl border border-[#DED0AC] p-5 shadow-sm flex flex-col">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-full bg-[#F3EAD9] border border-[#DED0AC] overflow-hidden flex items-center justify-center flex-shrink-0">
                    {branch.theme?.logoUrl ? (
                      <img src={branch.theme.logoUrl} alt={branch.name} className="w-full h-full object-cover" />
                    ) : (
                      <Building2 className="w-6 h-6 text-[#1a2d5a]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-[#1a2d5a] truncate">{branch.name}</h3>
                    {branch.churchCode && <p className="text-xs font-bold text-[#A67C3D]">Code: {branch.churchCode}</p>}
                  </div>
                </div>
                {branch.address && (
                  <div className="text-xs text-[#6B7593] flex items-center gap-1.5 mb-1">
                    <MapPin className="w-3.5 h-3.5 text-[#A67C3D]" /> {branch.address}
                  </div>
                )}
                {branch.contactPhone && (
                  <div className="text-xs text-[#6B7593] flex items-center gap-1.5 mb-3">
                    <Phone className="w-3.5 h-3.5 text-[#A67C3D]" /> {branch.contactPhone}
                  </div>
                )}
                <button
                  onClick={() => handleSwitchBranch(branch)}
                  className="mt-auto w-full py-2.5 rounded-xl bg-[#1a2d5a] hover:bg-[#142347] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <Eye className="w-4 h-4 text-[#FCD34D]" />
                  View Branch Dashboard
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
