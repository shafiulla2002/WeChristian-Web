"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Search,
  Sparkles,
  CheckCircle2,
  XCircle,
  Lock,
  Globe,
  Trash2,
  Clock,
  EyeOff,
  FileText,
  X,
  Phone,
  User,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

const ADMIN_CATEGORIES = ['Pending Review', 'Private', 'Approved', 'Published', 'Rejected'] as const;

const formatDate = (ts: any): string => {
  if (!ts) return '—';
  try {
    const d = typeof ts.toDate === 'function' ? ts.toDate() : typeof ts.seconds === 'number' ? new Date(ts.seconds * 1000) : new Date(ts);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '—';
  }
};

export default function AdminTestimoniesPage() {
  const { churchId, member, userData } = useApp();
  const adminName = member?.name || userData?.name || 'Administrator';

  const [testimonies, setTestimonies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('Pending Review');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (churchId) fetchTestimonies();
  }, [churchId]);

  const fetchTestimonies = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'testimonies'));
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      setTestimonies(data.sort((a: any, b: any) => String(b.createdAt?.seconds || b.createdAt || '').localeCompare(String(a.createdAt?.seconds || a.createdAt || ''))));
    } catch (err) {
      console.error('Error loading testimonies:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (item: any, newStatus: string, note?: string) => {
    if (!churchId || !item?.id) return;
    setSaving(true);
    try {
      const patch: Record<string, any> = {
        status: newStatus,
        reviewedBy: adminName,
        reviewedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (note !== undefined && note.trim()) patch.adminNotes = note.trim();
      await setDoc(doc(db, 'churches', churchId, 'testimonies', item.id), patch, { merge: true });
      setTestimonies((prev) => prev.map((t) => (t.id === item.id ? { ...t, ...patch } : t)));
      if (selected?.id === item.id) setSelected({ ...selected, ...patch });
      setMessage({ text: `Testimony marked as ${newStatus}.`, type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to update testimony.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || !churchId) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'testimonies', deleteTarget.id));
      setTestimonies((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) setSelected(null);
      setMessage({ text: 'Testimony deleted.', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to delete testimony.', type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  };

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: testimonies.length };
    ADMIN_CATEGORIES.forEach((c) => {
      map[c] = testimonies.filter((t) => (t.status || 'Pending Review') === c).length;
    });
    return map;
  }, [testimonies]);

  const filtered = useMemo(() => {
    return testimonies.filter((t) => {
      if (statusFilter !== 'All' && (t.status || 'Pending Review') !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${t.title || ''} ${t.content || t.testimony || ''} ${t.memberName || ''} ${t.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [testimonies, statusFilter, searchQuery]);

  const statusStyle = (status: string) => {
    switch (status) {
      case 'Published': return 'bg-emerald-100 text-emerald-800';
      case 'Approved': return 'bg-blue-100 text-blue-800';
      case 'Private': return 'bg-purple-100 text-purple-800';
      case 'Rejected': return 'bg-red-100 text-red-700';
      default: return 'bg-amber-100 text-amber-800';
    }
  };

  return (
    <div className="min-h-full bg-[#EDE8DC]">
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
              <ChevronLeft className="w-5 h-5 mr-0.5" />
              Back
            </Link>
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Testimonies</h1>
              <p className="text-xs text-[#aac4e8]">{testimonies.length} total submissions · {counts['Pending Review'] || 0} pending review</p>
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

        {/* Exact Mobile Status Categories */}
        <div className="flex flex-wrap gap-2">
          {['All', ...ADMIN_CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setStatusFilter(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all flex items-center gap-2 ${
                statusFilter === cat
                  ? 'bg-[#1a2d5a] text-white border-[#1a2d5a] shadow-sm'
                  : 'bg-white text-[#1a2d5a] border-[#DED0AC] hover:bg-[#F3EAD9]'
              }`}
            >
              <span>{cat}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${statusFilter === cat ? 'bg-white/20 text-white' : 'bg-[#F3EAD9] text-[#1a2d5a]'}`}>
                {counts[cat] || 0}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7593] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search testimonies by title, member name, or content..."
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
            <Sparkles className="w-10 h-10 text-[#A67C3D] mx-auto mb-2" />
            No testimonies in &quot;{statusFilter}&quot;.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((item) => {
              const status = item.status || 'Pending Review';
              const body = item.content || item.testimony || item.description || '';
              return (
                <div key={item.id} className="bg-white rounded-2xl border border-[#DED0AC] p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-[#1a2d5a] truncate">{item.title || 'Member Testimony'}</h3>
                      <div className="text-xs text-[#6B7593] flex items-center gap-2 mt-0.5">
                        <span className="font-bold text-[#1a2d5a]">{item.isAnonymous ? 'Anonymous' : item.memberName || 'Member'}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDate(item.createdAt)}</span>
                      </div>
                    </div>
                    <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full flex-shrink-0 ${statusStyle(status)}`}>
                      {status}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed line-clamp-3 mb-3">{body}</p>

                  {Array.isArray(item.attachments) && item.attachments.length > 0 && (
                    <div className="text-xs text-blue-700 font-bold mb-3 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" />
                      {item.attachments.length} attachment(s)
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {status !== 'Approved' && (
                        <button onClick={() => updateStatus(item, 'Approved')} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Approve
                        </button>
                      )}
                      {status !== 'Published' && (
                        <button onClick={() => updateStatus(item, 'Published')} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold flex items-center gap-1">
                          <Globe className="w-3 h-3" /> Publish
                        </button>
                      )}
                      {status !== 'Private' && (
                        <button onClick={() => updateStatus(item, 'Private')} className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 text-[11px] font-bold flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Private
                        </button>
                      )}
                      {status !== 'Rejected' && (
                        <button onClick={() => updateStatus(item, 'Rejected')} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-[11px] font-bold flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> Reject
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => { setSelected(item); setAdminNote(item.adminNotes || ''); }}
                        className="px-2.5 py-1 rounded-lg bg-[#F3EAD9] text-[#1a2d5a] text-[11px] font-extrabold"
                      >
                        Details
                      </button>
                      <button onClick={() => setDeleteTarget(item)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl my-8">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold font-serif">{selected.title || 'Testimony Details'}</h3>
                <p className="text-xs text-white/75">{selected.status || 'Pending Review'}</p>
              </div>
              <button onClick={() => setSelected(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="flex flex-wrap gap-4 text-xs font-bold text-[#6B7593] bg-[#FDFBF7] p-3 rounded-xl border border-[#DED0AC]">
                <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-[#1a2d5a]" /> {selected.isAnonymous ? 'Anonymous' : selected.memberName || 'Member'}</span>
                {selected.memberPhone && <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-[#1a2d5a]" /> {selected.memberPhone}</span>}
                <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#1a2d5a]" /> {formatDate(selected.createdAt)}</span>
              </div>

              <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {selected.content || selected.testimony || selected.description || ''}
              </div>

              {Array.isArray(selected.attachments) && selected.attachments.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-[#1a2d5a] uppercase">Attachments</div>
                  <div className="flex flex-wrap gap-2">
                    {selected.attachments.map((att: any, idx: number) => (
                      <a
                        key={idx}
                        href={att.url || att.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100"
                      >
                        {att.name || att.fileName || `Attachment ${idx + 1}`}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Admin Notes</label>
                <textarea
                  rows={2}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm"
                  placeholder="Optional internal note or feedback..."
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                {ADMIN_CATEGORIES.map((st) => (
                  <button
                    key={st}
                    disabled={saving}
                    onClick={() => updateStatus(selected, st, adminNote)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border ${
                      (selected.status || 'Pending Review') === st
                        ? 'bg-[#1a2d5a] text-white border-[#1a2d5a]'
                        : 'bg-white text-[#1a2d5a] border-[#DED0AC] hover:bg-[#F3EAD9]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Testimony?</h3>
            <p className="text-sm text-slate-600 mb-5">This action cannot be undone.</p>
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
