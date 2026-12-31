"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Plus,
  CheckCircle2,
  Trash2,
  Send,
  Heart,
  Clock,
  Printer,
  X,
  MessageSquare,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

export default function AdminPrayersPage() {
  const { churchId, member, userData } = useApp();
  const adminName = member?.name || userData?.name || 'Administrator';

  const [prayers, setPrayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Approved' | 'Answered' | 'Closed'>('All');
  const [adminResponses, setAdminResponses] = useState<Record<string, string>>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [newPrayer, setNewPrayer] = useState({
    memberName: '',
    category: 'General',
    request: '',
    isUrgent: false,
    isAnonymous: false,
  });

  useEffect(() => {
    if (churchId) fetchPrayers();
  }, [churchId]);

  const fetchPrayers = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'prayerRequests'));
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      setPrayers(data.sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))));
    } catch (err) {
      console.error('Error loading prayers:', err);
    } finally {
      setLoading(false);
    }
  };

  const updatePrayer = async (id: string, patch: Record<string, any>, successMsg: string) => {
    if (!churchId) return;
    try {
      await setDoc(doc(db, 'churches', churchId, 'prayerRequests', id), { ...patch, updatedAt: new Date().toISOString() }, { merge: true });
      setPrayers((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
      setMessage({ text: successMsg, type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to update prayer request.', type: 'error' });
    }
  };

  const handleSendResponse = async (id: string) => {
    const text = (adminResponses[id] || '').trim();
    if (!text) return;
    await updatePrayer(
      id,
      {
        adminResponse: text,
        respondedBy: adminName,
        respondedAt: new Date().toISOString(),
      },
      'Prayer response saved!'
    );
    setAdminResponses((prev) => ({ ...prev, [id]: '' }));
  };

  const handleCreatePrayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId || !newPrayer.request.trim()) return;
    setSaving(true);
    try {
      const newRef = doc(collection(db, 'churches', churchId, 'prayerRequests'));
      const payload = {
        id: newRef.id,
        memberName: newPrayer.isAnonymous ? 'Anonymous' : newPrayer.memberName.trim() || adminName,
        category: newPrayer.category,
        request: newPrayer.request.trim(),
        prayerText: newPrayer.request.trim(),
        isUrgent: newPrayer.isUrgent,
        isAnonymous: newPrayer.isAnonymous,
        status: 'Approved',
        isAnswered: false,
        createdAt: new Date().toISOString(),
      };
      await setDoc(newRef, payload);
      setPrayers((prev) => [payload, ...prev]);
      setNewPrayer({ memberName: '', category: 'General', request: '', isUrgent: false, isAnonymous: false });
      setShowCreateModal(false);
      setMessage({ text: 'Prayer request posted!', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to post prayer request.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || !churchId) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'prayerRequests', deleteTarget.id));
      setPrayers((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setMessage({ text: 'Prayer request deleted.', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to delete prayer request.', type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  };

  const stats = useMemo(
    () => ({
      total: prayers.length,
      pending: prayers.filter((p) => (p.status || 'Pending') === 'Pending' && !p.isAnswered).length,
      approved: prayers.filter((p) => p.status === 'Approved' && !p.isAnswered).length,
      answered: prayers.filter((p) => p.isAnswered || p.status === 'Answered').length,
      closed: prayers.filter((p) => p.status === 'Closed').length,
    }),
    [prayers]
  );

  const filtered = useMemo(() => {
    return prayers.filter((p) => {
      if (filter === 'All') return true;
      if (filter === 'Answered') return p.isAnswered || p.status === 'Answered';
      if (filter === 'Closed') return p.status === 'Closed';
      if (filter === 'Approved') return p.status === 'Approved' && !p.isAnswered;
      return (p.status || 'Pending') === 'Pending' && !p.isAnswered;
    });
  }, [prayers, filter]);

  return (
    <div className="min-h-full bg-[#F3EAD9]">
      {/* Hero Header */}
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
              <ChevronLeft className="w-5 h-5 mr-0.5" />
              Back
            </Link>
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Prayers</h1>
              <p className="text-xs text-[#aac4e8]">{stats.total} total requests · {stats.pending} pending</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] hover:bg-[#fbbf24] text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              New Prayer
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-5">
        {message && (
          <div
            className={`p-4 rounded-xl text-sm font-bold border flex items-center justify-between ${
              message.type === 'success'
                ? 'bg-[#E6EFE7] text-[#3E6B52] border-[#3E6B52]/30'
                : 'bg-[#F3E1D6] text-[#A24B34] border-[#E3C3B2]'
            }`}
          >
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)} className="text-xs underline">Dismiss</button>
          </div>
        )}

        {/* Stats / Filter Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { key: 'All', label: 'All', count: stats.total, color: '#1a2d5a' },
            { key: 'Pending', label: 'Pending', count: stats.pending, color: '#B45309' },
            { key: 'Approved', label: 'Approved', count: stats.approved, color: '#1E40AF' },
            { key: 'Answered', label: 'Answered', count: stats.answered, color: '#15803D' },
            { key: 'Closed', label: 'Closed', count: stats.closed, color: '#6B7593' },
          ].map((s) => (
            <button
              key={s.key}
              onClick={() => setFilter(s.key as any)}
              className={`bg-[#FFFCF5] rounded-2xl p-3.5 border text-left shadow-sm transition-all ${
                filter === s.key ? 'border-[#1a2d5a] ring-2 ring-[#1a2d5a]/15' : 'border-[#DED0AC]'
              }`}
            >
              <div className="text-2xl font-extrabold" style={{ color: s.color }}>{s.count}</div>
              <div className="text-[11px] font-bold text-[#6B7593] uppercase tracking-wider">{s.label}</div>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#FFFCF5] rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
            <Heart className="w-10 h-10 text-[#A67C3D] mx-auto mb-2" />
            No prayer requests in this view.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((p) => {
              const isAnswered = Boolean(p.isAnswered || p.status === 'Answered');
              const status = isAnswered ? 'Answered' : p.status || 'Pending';

              return (
                <div key={p.id} className="bg-[#FFFCF5] rounded-2xl border border-[#DED0AC] p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-[#1a2d5a]">
                          {p.isAnonymous ? 'Anonymous' : p.memberName || p.name || 'Member'}
                        </span>
                        {p.isUrgent && (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-red-100 text-red-700 uppercase">
                            Urgent
                          </span>
                        )}
                        {p.category && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F3EAD9] text-[#1a2d5a]">
                            {p.category}
                          </span>
                        )}
                      </div>
                      {p.createdAt && (
                        <div className="text-[11px] text-[#6B7593] flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {new Date(p.createdAt).toLocaleDateString()}
                        </div>
                      )}
                    </div>

                    <span
                      className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                        status === 'Answered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : status === 'Approved'
                          ? 'bg-blue-100 text-blue-800'
                          : status === 'Closed'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  <p className="text-sm text-[#1a2d5a] leading-relaxed mb-3">
                    {p.request || p.prayerText || p.description || ''}
                  </p>

                  {p.adminResponse && (
                    <div className="mb-3 p-3 rounded-xl bg-[#E6EFE7] border border-[#3E6B52]/20 text-sm text-[#1a2d5a]">
                      <div className="text-[11px] font-extrabold text-[#3E6B52] uppercase flex items-center gap-1 mb-0.5">
                        <MessageSquare className="w-3 h-3" /> Pastor / Admin Response ({p.respondedBy || 'Admin'})
                      </div>
                      {p.adminResponse}
                    </div>
                  )}

                  {/* Admin Response Input */}
                  <div className="flex gap-2 mb-3">
                    <input
                      type="text"
                      placeholder="Write a prayer response / encouragement..."
                      value={adminResponses[p.id] || ''}
                      onChange={(e) => setAdminResponses((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      className="flex-1 px-3.5 py-2 rounded-xl border border-[#DED0AC] bg-white text-sm"
                    />
                    <button
                      onClick={() => handleSendResponse(p.id)}
                      className="px-4 py-2 rounded-xl bg-[#1a2d5a] text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send
                    </button>
                  </div>

                  {/* Moderation Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#DED0AC]/60">
                    <div className="flex flex-wrap gap-2">
                      {status !== 'Approved' && !isAnswered && (
                        <button
                          onClick={() => updatePrayer(p.id, { status: 'Approved' }, 'Prayer approved!')}
                          className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100"
                        >
                          Approve
                        </button>
                      )}
                      {!isAnswered && (
                        <button
                          onClick={() => updatePrayer(p.id, { isAnswered: true, status: 'Answered' }, 'Marked as Answered!')}
                          className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-1 hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Answered
                        </button>
                      )}
                      {status !== 'Closed' && (
                        <button
                          onClick={() => updatePrayer(p.id, { status: 'Closed' }, 'Prayer request closed.')}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200"
                        >
                          Close
                        </button>
                      )}
                    </div>

                    <button
                      onClick={() => setDeleteTarget(p)}
                      className="p-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Prayer Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold font-serif">New Prayer Request</h3>
              <button onClick={() => setShowCreateModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreatePrayer} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Member Name</label>
                <input
                  type="text"
                  disabled={newPrayer.isAnonymous}
                  placeholder={adminName}
                  value={newPrayer.memberName}
                  onChange={(e) => setNewPrayer({ ...newPrayer, memberName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Category</label>
                <select
                  value={newPrayer.category}
                  onChange={(e) => setNewPrayer({ ...newPrayer, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm"
                >
                  <option value="General">General</option>
                  <option value="Healing">Healing</option>
                  <option value="Family">Family</option>
                  <option value="Financial">Financial</option>
                  <option value="Guidance">Guidance</option>
                  <option value="Thanksgiving">Thanksgiving</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Prayer Request *</label>
                <textarea
                  rows={4}
                  required
                  value={newPrayer.request}
                  onChange={(e) => setNewPrayer({ ...newPrayer, request: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm"
                />
              </div>
              <div className="flex gap-5">
                <label className="flex items-center gap-2 text-sm font-bold text-[#1a2d5a]">
                  <input type="checkbox" checked={newPrayer.isUrgent} onChange={(e) => setNewPrayer({ ...newPrayer, isUrgent: e.target.checked })} className="w-4 h-4 accent-[#1a2d5a]" />
                  Urgent
                </label>
                <label className="flex items-center gap-2 text-sm font-bold text-[#1a2d5a]">
                  <input type="checkbox" checked={newPrayer.isAnonymous} onChange={(e) => setNewPrayer({ ...newPrayer, isAnonymous: e.target.checked })} className="w-4 h-4 accent-[#1a2d5a]" />
                  Anonymous
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold">
                  {saving ? 'Posting...' : 'Post Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Prayer Request?</h3>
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
