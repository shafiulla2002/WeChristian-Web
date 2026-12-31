"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Plus,
  Calendar,
  Clock,
  ClipboardCheck,
  Users,
  Trash2,
  Edit2,
  Save,
  X,
  ListOrdered,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

const SERVICE_TYPE_LABELS: Record<string, string> = {
  sunday_worship: 'Sunday Worship',
  holy_communion: 'Holy Communion',
  bible_study: 'Bible Study',
  fasting_prayer: 'Fasting Prayer',
  christmas_celebration: 'Christmas Celebration',
  easter_service: 'Easter Service',
  special_meeting: 'Special Meeting',
  youth_service: 'Youth Service',
  prayer_meeting: 'Prayer Meeting',
  other: 'Special Service',
};

const DEFAULT_CATEGORIES = [
  'preparation',
  'starting_prayer',
  'opening_song',
  'worship_songs',
  'music',
  'bible_reading',
  'offering',
  'announcements',
  'sermon',
  'communion',
  'special_performance',
  'closing_prayer',
  'benediction',
];

export default function AdminServicePlannerPage() {
  const { churchId } = useApp();
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    title: '',
    serviceType: 'sunday_worship',
    date: new Date().toISOString().split('T')[0],
    startTime: '09:30 AM',
    status: 'draft',
    notes: '',
    runSheet: [] as Array<{ category: string; title: string; assignee: string; duration: string }>,
  });

  useEffect(() => {
    if (churchId) fetchPlans();
  }, [churchId]);

  const fetchPlans = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'servicePlans'));
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      setPlans(data.sort((a: any, b: any) => String(b.date || '').localeCompare(String(a.date || ''))));
    } catch (err) {
      console.error('Error loading service plans:', err);
    } finally {
      setLoading(false);
    }
  };

  const openEditor = (p: any) => {
    setEditing(p);
    if (p) {
      setForm({
        title: p.title || SERVICE_TYPE_LABELS[p.serviceType] || '',
        serviceType: p.serviceType || 'sunday_worship',
        date: p.date || new Date().toISOString().split('T')[0],
        startTime: p.startTime || '09:30 AM',
        status: p.status || 'draft',
        notes: p.notes || '',
        runSheet: Array.isArray(p.runSheet) ? p.runSheet : [],
      });
    } else {
      setForm({
        title: 'Sunday Worship Service',
        serviceType: 'sunday_worship',
        date: new Date().toISOString().split('T')[0],
        startTime: '09:30 AM',
        status: 'draft',
        notes: '',
        runSheet: [
          { category: 'starting_prayer', title: 'Opening Prayer', assignee: '', duration: '5 min' },
          { category: 'worship_songs', title: 'Praise & Worship', assignee: '', duration: '25 min' },
          { category: 'sermon', title: 'Word of God', assignee: '', duration: '40 min' },
          { category: 'closing_prayer', title: 'Closing Prayer & Benediction', assignee: '', duration: '5 min' },
        ],
      });
    }
    setShowModal(true);
  };

  const addRunSheetItem = () => {
    setForm((prev) => ({
      ...prev,
      runSheet: [...prev.runSheet, { category: 'music', title: '', assignee: '', duration: '5 min' }],
    }));
  };

  const updateRunSheetItem = (idx: number, field: string, value: string) => {
    setForm((prev) => ({
      ...prev,
      runSheet: prev.runSheet.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    }));
  };

  const removeRunSheetItem = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      runSheet: prev.runSheet.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim() || SERVICE_TYPE_LABELS[form.serviceType],
        updatedAt: new Date().toISOString(),
      };
      if (editing?.id) {
        await setDoc(doc(db, 'churches', churchId, 'servicePlans', editing.id), payload, { merge: true });
      } else {
        const newRef = doc(collection(db, 'churches', churchId, 'servicePlans'));
        await setDoc(newRef, { ...payload, id: newRef.id, createdAt: new Date().toISOString() });
      }
      setMessage({ text: 'Service plan saved!', type: 'success' });
      setShowModal(false);
      await fetchPlans();
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to save service plan.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || !churchId) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'servicePlans', deleteTarget.id));
      setPlans((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setMessage({ text: 'Service plan deleted.', type: 'success' });
    } catch (err) {
      console.error(err);
    } finally {
      setDeleteTarget(null);
    }
  };

  const stats = useMemo(
    () => ({
      total: plans.length,
      published: plans.filter((p) => p.status === 'published').length,
      draft: plans.filter((p) => (p.status || 'draft') === 'draft').length,
    }),
    [plans]
  );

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
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Service Roster &amp; Teams</h1>
              <p className="text-xs text-[#aac4e8]">{stats.total} plans · {stats.published} published</p>
            </div>
          </div>
          <button
            onClick={() => openEditor(null)}
            className="px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] hover:bg-[#fbbf24] text-sm font-extrabold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            New Service Plan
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

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-[#DED0AC]"><div className="text-2xl font-extrabold text-[#1a2d5a]">{stats.total}</div><div className="text-xs font-bold text-[#6B7593] uppercase">Total Plans</div></div>
          <div className="bg-white rounded-2xl p-4 border border-[#DED0AC]"><div className="text-2xl font-extrabold text-emerald-700">{stats.published}</div><div className="text-xs font-bold text-[#6B7593] uppercase">Published</div></div>
          <div className="bg-white rounded-2xl p-4 border border-[#DED0AC]"><div className="text-2xl font-extrabold text-amber-700">{stats.draft}</div><div className="text-xs font-bold text-[#6B7593] uppercase">Drafts</div></div>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
          </div>
        ) : plans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
            <ClipboardCheck className="w-10 h-10 text-[#A67C3D] mx-auto mb-2" />
            No service roster plans yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plans.map((p) => (
              <div key={p.id} className="bg-white rounded-2xl border border-[#DED0AC] p-5 shadow-sm flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="text-base font-extrabold text-[#1a2d5a]">{p.title}</h3>
                    <p className="text-xs font-bold text-[#A67C3D]">{SERVICE_TYPE_LABELS[p.serviceType] || p.serviceType}</p>
                  </div>
                  <span className={`text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${p.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {p.status || 'draft'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-[#6B7593] font-semibold mb-3">
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[#A67C3D]" /> {p.date}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#A67C3D]" /> {p.startTime}</span>
                  <span className="flex items-center gap-1"><ListOrdered className="w-3.5 h-3.5 text-[#A67C3D]" /> {Array.isArray(p.runSheet) ? p.runSheet.length : 0} items</span>
                </div>
                <div className="mt-auto pt-3 border-t border-slate-100 flex justify-end gap-2">
                  <button onClick={() => openEditor(p)} className="px-3.5 py-1.5 rounded-xl bg-[#F3EAD9] text-[#1a2d5a] text-xs font-extrabold flex items-center gap-1">
                    <Edit2 className="w-3.5 h-3.5" /> Edit Plan
                  </button>
                  <button onClick={() => setDeleteTarget(p)} className="p-1.5 rounded-lg bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Service Plan Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl my-8">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold font-serif">{editing ? 'Edit Service Plan' : 'New Service Plan'}</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Service Title *</label>
                  <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Service Type</label>
                  <select value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm">
                    {Object.entries(SERVICE_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Date</label>
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Start Time</label>
                    <input type="text" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Status</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm">
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Run Sheet Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-extrabold text-[#1a2d5a] uppercase">Run Sheet / Order of Service</label>
                  <button type="button" onClick={addRunSheetItem} className="text-xs font-bold text-[#1a2d5a] flex items-center gap-1 bg-[#F3EAD9] px-2.5 py-1 rounded-lg">
                    <Plus className="w-3.5 h-3.5" /> Add Item
                  </button>
                </div>
                <div className="space-y-2">
                  {form.runSheet.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-xl bg-[#FDFBF7] border border-[#DED0AC] items-center">
                      <select
                        value={item.category}
                        onChange={(e) => updateRunSheetItem(idx, 'category', e.target.value)}
                        className="sm:col-span-3 px-2 py-1.5 rounded-lg border border-[#DED0AC] text-xs bg-white"
                      >
                        {DEFAULT_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                      </select>
                      <input
                        placeholder="Title"
                        value={item.title}
                        onChange={(e) => updateRunSheetItem(idx, 'title', e.target.value)}
                        className="sm:col-span-4 px-2 py-1.5 rounded-lg border border-[#DED0AC] text-xs"
                      />
                      <input
                        placeholder="Assignee"
                        value={item.assignee}
                        onChange={(e) => updateRunSheetItem(idx, 'assignee', e.target.value)}
                        className="sm:col-span-3 px-2 py-1.5 rounded-lg border border-[#DED0AC] text-xs"
                      />
                      <div className="sm:col-span-2 flex items-center gap-1">
                        <input
                          placeholder="5 min"
                          value={item.duration}
                          onChange={(e) => updateRunSheetItem(idx, 'duration', e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg border border-[#DED0AC] text-xs"
                        />
                        <button type="button" onClick={() => removeRunSheetItem(idx)} className="text-red-500 p-1"><X className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Notes</label>
                <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-1.5">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Service Plan?</h3>
            <p className="text-sm text-slate-600 mb-5">Delete <strong>{deleteTarget.title}</strong>?</p>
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
