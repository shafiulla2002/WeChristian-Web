"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Plus,
  Search,
  HeartHandshake,
  Phone,
  CheckCircle2,
  XCircle,
  Trash2,
  X,
  Save,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

const MINISTRY_TEAMS = [
  'Worship Team',
  'Media & AV',
  'Ushers & Hospitality',
  'Kids Ministry',
  'Youth Ministry',
  'Prayer Team',
  'Outreach & Missions',
  'Administration',
  'Security & Parking',
];

export default function AdminVolunteerManagementPage() {
  const { churchId } = useApp();
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'inactive'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    team: 'Worship Team',
    role: 'Volunteer',
    availability: 'Sunday Services',
    status: 'active',
  });

  useEffect(() => {
    if (churchId) fetchVolunteers();
  }, [churchId]);

  const fetchVolunteers = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      let snap = await getDocs(collection(db, 'churches', churchId, 'volunteers'));
      let col = 'volunteers';
      if (snap.empty) {
        const alt = await getDocs(collection(db, 'churches', churchId, 'volunteerApplications'));
        if (!alt.empty) {
          snap = alt;
          col = 'volunteerApplications';
        }
      }
      setVolunteers(snap.docs.map((d) => ({ id: d.id, _col: col, ...d.data() } as any)));
    } catch (err) {
      console.error('Error loading volunteers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId || !form.name.trim()) return;
    setSaving(true);
    try {
      const newRef = doc(collection(db, 'churches', churchId, 'volunteers'));
      const payload = { ...form, id: newRef.id, name: form.name.trim(), createdAt: new Date().toISOString() };
      await setDoc(newRef, payload);
      setVolunteers((prev) => [{ ...payload, _col: 'volunteers' }, ...prev]);
      setForm({ name: '', phone: '', email: '', team: 'Worship Team', role: 'Volunteer', availability: 'Sunday Services', status: 'active' });
      setShowModal(false);
      setMessage({ text: 'Volunteer added!', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to add volunteer.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (v: any, status: string) => {
    if (!churchId) return;
    try {
      const col = v._col || 'volunteers';
      await setDoc(doc(db, 'churches', churchId, col, v.id), { status, updatedAt: new Date().toISOString() }, { merge: true });
      setVolunteers((prev) => prev.map((x) => (x.id === v.id ? { ...x, status } : x)));
      setMessage({ text: `Volunteer marked as ${status}.`, type: 'success' });
    } catch (err) {
      console.error(err);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || !churchId) return;
    try {
      const col = deleteTarget._col || 'volunteers';
      await deleteDoc(doc(db, 'churches', churchId, col, deleteTarget.id));
      setVolunteers((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      setMessage({ text: 'Volunteer removed.', type: 'success' });
    } catch (err) {
      console.error(err);
    } finally {
      setDeleteTarget(null);
    }
  };

  const stats = useMemo(
    () => ({
      total: volunteers.length,
      active: volunteers.filter((v) => String(v.status || 'active').toLowerCase() === 'active').length,
      pending: volunteers.filter((v) => String(v.status || '').toLowerCase() === 'pending').length,
      inactive: volunteers.filter((v) => String(v.status || '').toLowerCase() === 'inactive').length,
    }),
    [volunteers]
  );

  const filtered = useMemo(() => {
    return volunteers.filter((v) => {
      if (statusFilter !== 'all' && String(v.status || 'active').toLowerCase() !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${v.name || v.memberName || ''} ${v.team || ''} ${v.phone || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [volunteers, statusFilter, searchQuery]);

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
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Volunteer Management</h1>
              <p className="text-xs text-[#aac4e8]">{stats.active} active · {stats.pending} pending</p>
            </div>
          </div>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] text-sm font-extrabold flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            Add Volunteer
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-5">
        {message && (
          <div className={`p-4 rounded-xl text-sm font-bold border flex items-center justify-between ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)} className="text-xs underline">Dismiss</button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { key: 'all', label: 'Total', val: stats.total, color: '#1a2d5a' },
            { key: 'active', label: 'Active', val: stats.active, color: '#15803D' },
            { key: 'pending', label: 'Pending', val: stats.pending, color: '#B45309' },
            { key: 'inactive', label: 'Inactive', val: stats.inactive, color: '#6B7593' },
          ].map((s) => (
            <button
              key={s.key}
              onClick={() => setStatusFilter(s.key as any)}
              className={`bg-white rounded-2xl p-4 border text-left shadow-sm ${statusFilter === s.key ? 'border-[#1a2d5a] ring-2 ring-[#1a2d5a]/15' : 'border-[#DED0AC]'}`}
            >
              <div className="text-2xl font-extrabold" style={{ color: s.color }}>{s.val}</div>
              <div className="text-xs font-bold text-[#6B7593] uppercase">{s.label}</div>
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7593] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search volunteers by name, team, or phone..."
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
            <HeartHandshake className="w-10 h-10 text-[#047857] mx-auto mb-2" />
            No volunteers found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((v) => {
              const st = String(v.status || 'active').toLowerCase();
              return (
                <div key={v.id} className="bg-white rounded-2xl border border-[#DED0AC] p-4 shadow-sm flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-[#1a2d5a] truncate">{v.name || v.memberName || 'Volunteer'}</h3>
                      <p className="text-xs font-bold text-[#047857]">{v.team || 'General Ministry'}</p>
                    </div>
                    <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${st === 'active' ? 'bg-emerald-100 text-emerald-800' : st === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-600'}`}>
                      {st}
                    </span>
                  </div>
                  {v.phone && <div className="text-xs text-[#6B7593] flex items-center gap-1 mb-1"><Phone className="w-3 h-3" /> {v.phone}</div>}
                  {v.availability && <div className="text-xs text-slate-600 mb-3">Availability: {v.availability}</div>}
                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex gap-1.5">
                      {st !== 'active' && (
                        <button onClick={() => updateStatus(v, 'active')} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Approve
                        </button>
                      )}
                      {st === 'active' && (
                        <button onClick={() => updateStatus(v, 'inactive')} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> Deactivate
                        </button>
                      )}
                    </div>
                    <button onClick={() => setDeleteTarget(v)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold font-serif">Add Volunteer</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-3.5">
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Full Name *</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Phone</label>
                  <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Email</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Ministry Team</label>
                <select value={form.team} onChange={(e) => setForm({ ...form, team: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm">
                  {MINISTRY_TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Availability</label>
                <input type="text" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-1.5">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Remove Volunteer?</h3>
            <p className="text-sm text-slate-600 mb-5">Remove <strong>{deleteTarget.name || deleteTarget.memberName}</strong>?</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setDeleteTarget(null)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
              <button onClick={confirmDelete} className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold">Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
