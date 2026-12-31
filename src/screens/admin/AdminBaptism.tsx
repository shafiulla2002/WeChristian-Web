"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Droplets,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Award,
  Calendar,
  MapPin,
  Phone,
  X,
  Save,
  Trash2,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

type BaptismStatus = 'pending' | 'under_review' | 'approved' | 'rejected' | 'completed';

const STATUS_LABELS: Record<BaptismStatus, string> = {
  pending: 'Pending',
  under_review: 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
  completed: 'Completed',
};

const STATUS_STYLES: Record<BaptismStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  under_review: 'bg-blue-100 text-blue-800',
  approved: 'bg-indigo-100 text-indigo-800',
  rejected: 'bg-red-100 text-red-700',
  completed: 'bg-emerald-100 text-emerald-800',
};

export default function AdminBaptismPage() {
  const { churchId, member, userData } = useApp();
  const adminName = member?.name || userData?.name || 'Administrator';

  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | BaptismStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [editStatus, setEditStatus] = useState<BaptismStatus>('pending');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [confirmedDate, setConfirmedDate] = useState('');
  const [confirmedTime, setConfirmedTime] = useState('');
  const [confirmedLocation, setConfirmedLocation] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (churchId) fetchRequests();
  }, [churchId]);

  const fetchRequests = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      // Mobile stores baptism requests under baptism_requests or baptismRequests; read primary first
      let snap = await getDocs(collection(db, 'churches', churchId, 'baptismRequests'));
      let col = 'baptismRequests';
      if (snap.empty) {
        const alt = await getDocs(collection(db, 'churches', churchId, 'baptism_requests'));
        if (!alt.empty) {
          snap = alt;
          col = 'baptism_requests';
        }
      }
      const data = snap.docs.map((d) => ({ id: d.id, _col: col, ...d.data() } as any));
      setRequests(data.sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))));
    } catch (err) {
      console.error('Error fetching baptism requests:', err);
    } finally {
      setLoading(false);
    }
  };

  const openModal = (req: any) => {
    setSelected(req);
    setEditStatus((req.status || 'pending') as BaptismStatus);
    setAdminRemarks(req.adminRemarks || '');
    setConfirmedDate(req.confirmedDate || '');
    setConfirmedTime(req.confirmedTime || '');
    setConfirmedLocation(req.confirmedLocation || '');
  };

  const handleSave = async () => {
    if (!selected || !churchId) return;
    setSaving(true);
    try {
      const colName = selected._col || 'baptismRequests';
      const historyItem = {
        status: editStatus,
        remarks: adminRemarks.trim(),
        updatedBy: adminName,
        updatedAt: new Date().toISOString(),
      };
      const nextHistory = [...(Array.isArray(selected.history) ? selected.history : []), historyItem];
      const patch = {
        status: editStatus,
        adminRemarks: adminRemarks.trim(),
        confirmedDate,
        confirmedTime: confirmedTime.trim(),
        confirmedLocation: confirmedLocation.trim(),
        history: nextHistory,
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'churches', churchId, colName, selected.id), patch, { merge: true });
      setRequests((prev) => prev.map((r) => (r.id === selected.id ? { ...r, ...patch } : r)));
      setSelected(null);
      setMessage({ text: `Baptism request updated to ${STATUS_LABELS[editStatus]}.`, type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to update baptism request.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || !churchId) return;
    try {
      const colName = deleteTarget._col || 'baptismRequests';
      await deleteDoc(doc(db, 'churches', churchId, colName, deleteTarget.id));
      setRequests((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setMessage({ text: 'Baptism request deleted.', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to delete request.', type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  };

  const stats = useMemo(
    () => ({
      total: requests.length,
      pending: requests.filter((r) => (r.status || 'pending') === 'pending').length,
      under_review: requests.filter((r) => r.status === 'under_review').length,
      approved: requests.filter((r) => r.status === 'approved').length,
      completed: requests.filter((r) => r.status === 'completed').length,
      rejected: requests.filter((r) => r.status === 'rejected').length,
    }),
    [requests]
  );

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter !== 'all' && (r.status || 'pending') !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${r.memberName || r.name || ''} ${r.phone || ''} ${r.email || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
              <ChevronLeft className="w-5 h-5 mr-0.5" />
              Back
            </Link>
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Baptism</h1>
              <p className="text-xs text-[#aac4e8]">{stats.total} total requests · {stats.pending} pending</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-5">
        {message && (
          <div className={`p-4 rounded-xl text-sm font-bold border flex items-center justify-between ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)} className="text-xs underline">Dismiss</button>
          </div>
        )}

        {/* Stats / Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { key: 'all', label: 'All', val: stats.total, color: '#1a2d5a' },
            { key: 'pending', label: 'Pending', val: stats.pending, color: '#B45309' },
            { key: 'under_review', label: 'Under Review', val: stats.under_review, color: '#1D4ED8' },
            { key: 'approved', label: 'Approved', val: stats.approved, color: '#4338CA' },
            { key: 'completed', label: 'Completed', val: stats.completed, color: '#15803D' },
            { key: 'rejected', label: 'Rejected', val: stats.rejected, color: '#B91C1C' },
          ].map((s) => (
            <button
              key={s.key}
              onClick={() => setStatusFilter(s.key as any)}
              className={`bg-white rounded-2xl p-3.5 border text-left shadow-sm ${
                statusFilter === s.key ? 'border-[#1a2d5a] ring-2 ring-[#1a2d5a]/15' : 'border-[#DED0AC]'
              }`}
            >
              <div className="text-2xl font-extrabold" style={{ color: s.color }}>{s.val}</div>
              <div className="text-[11px] font-bold text-[#6B7593] uppercase">{s.label}</div>
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7593] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by member name, phone, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
          />
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
            <Droplets className="w-10 h-10 text-[#0284C7] mx-auto mb-2" />
            No baptism requests found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((req) => {
              const st = (req.status || 'pending') as BaptismStatus;
              return (
                <div key={req.id} className="bg-white rounded-2xl border border-[#DED0AC] p-5 shadow-sm flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-base font-extrabold text-[#1a2d5a]">{req.memberName || req.name || 'Member'}</h3>
                      {req.phone && (
                        <div className="text-xs text-[#6B7593] flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" /> {req.phone}
                        </div>
                      )}
                    </div>
                    <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${STATUS_STYLES[st] || 'bg-slate-100 text-slate-700'}`}>
                      {STATUS_LABELS[st] || st}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600 mb-4">
                    {req.confirmedDate && (
                      <div className="flex items-center gap-1.5 font-bold text-[#1a2d5a]">
                        <Calendar className="w-3.5 h-3.5 text-[#A67C3D]" />
                        {req.confirmedDate} {req.confirmedTime ? `· ${req.confirmedTime}` : ''}
                      </div>
                    )}
                    {req.confirmedLocation && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#A67C3D]" />
                        {req.confirmedLocation}
                      </div>
                    )}
                    {req.adminRemarks && (
                      <div className="text-xs italic text-[#6B7593] mt-1">Note: {req.adminRemarks}</div>
                    )}
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => openModal(req)}
                      className="px-4 py-1.5 rounded-xl bg-[#1a2d5a] text-white text-xs font-extrabold hover:bg-[#142347]"
                    >
                      Manage / Update
                    </button>
                    <button onClick={() => setDeleteTarget(req)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manage Baptism Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl my-8">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold font-serif">{selected.memberName || selected.name}</h3>
                <p className="text-xs text-white/75">Baptism Request Workflow</p>
              </div>
              <button onClick={() => setSelected(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as BaptismStatus)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm"
                >
                  {(Object.keys(STATUS_LABELS) as BaptismStatus[]).map((st) => (
                    <option key={st} value={st}>{STATUS_LABELS[st]}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Confirmed Date</label>
                  <input type="date" value={confirmedDate} onChange={(e) => setConfirmedDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Confirmed Time</label>
                  <input type="text" placeholder="9:00 AM" value={confirmedTime} onChange={(e) => setConfirmedTime(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Confirmed Location</label>
                <input type="text" value={confirmedLocation} onChange={(e) => setConfirmedLocation(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Admin Remarks</label>
                <textarea rows={3} value={adminRemarks} onChange={(e) => setAdminRemarks(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => setSelected(null)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button onClick={handleSave} disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-1.5">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Baptism Request?</h3>
            <p className="text-sm text-slate-600 mb-5">This cannot be undone.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setDeleteTarget(null)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
              <button onClick={confirmDelete} className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
