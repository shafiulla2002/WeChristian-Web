"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Plus,
  Video,
  Calendar,
  Clock,
  Users,
  ExternalLink,
  Edit2,
  Trash2,
  Save,
  X,
  Key,
  Radio,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

export default function AdminOnlineMeetingsPage() {
  const { churchId } = useApp();
  const [meetings, setMeetings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [listFilter, setListFilter] = useState<'all' | 'upcoming' | 'live' | 'completed'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [attendeesModal, setAttendeesModal] = useState<{ meeting: any; list: any[]; loading: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    title: '',
    platform: 'Zoom',
    meetingId: '',
    passcode: '',
    joinUrl: '',
    date: new Date().toISOString().split('T')[0],
    time: '07:00 PM',
    duration: '60 mins',
    hostName: '',
    description: '',
    status: 'upcoming',
  });

  useEffect(() => {
    if (churchId) fetchMeetings();
  }, [churchId]);

  const fetchMeetings = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'online_meetings'));
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      setMeetings(data.sort((a: any, b: any) => String(b.date || '').localeCompare(String(a.date || ''))));
    } catch (err) {
      console.error('Error loading online meetings:', err);
    } finally {
      setLoading(false);
    }
  };

  const openEditor = (m: any) => {
    setEditing(m);
    if (m) {
      setForm({
        title: m.title || '',
        platform: m.platform || 'Zoom',
        meetingId: m.meetingId || '',
        passcode: m.passcode || '',
        joinUrl: m.joinUrl || m.link || '',
        date: m.date || new Date().toISOString().split('T')[0],
        time: m.time || '07:00 PM',
        duration: m.duration || '60 mins',
        hostName: m.hostName || '',
        description: m.description || '',
        status: m.status || 'upcoming',
      });
    } else {
      setForm({
        title: '',
        platform: 'Zoom',
        meetingId: '',
        passcode: '',
        joinUrl: '',
        date: new Date().toISOString().split('T')[0],
        time: '07:00 PM',
        duration: '60 mins',
        hostName: '',
        description: '',
        status: 'upcoming',
      });
    }
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId || !form.title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        updatedAt: new Date().toISOString(),
      };
      if (editing?.id) {
        await setDoc(doc(db, 'churches', churchId, 'online_meetings', editing.id), payload, { merge: true });
      } else {
        const newRef = doc(collection(db, 'churches', churchId, 'online_meetings'));
        await setDoc(newRef, { ...payload, id: newRef.id, createdAt: new Date().toISOString() });
      }
      setMessage({ text: 'Online meeting saved!', type: 'success' });
      setShowModal(false);
      await fetchMeetings();
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to save online meeting.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const updateMeetingStatus = async (m: any, status: string) => {
    if (!churchId) return;
    try {
      await setDoc(doc(db, 'churches', churchId, 'online_meetings', m.id), { status, updatedAt: new Date().toISOString() }, { merge: true });
      setMeetings((prev) => prev.map((x) => (x.id === m.id ? { ...x, status } : x)));
      setMessage({ text: `Meeting marked as ${status}.`, type: 'success' });
    } catch (err) {
      console.error(err);
    }
  };

  const openAttendees = async (m: any) => {
    if (!churchId) return;
    setAttendeesModal({ meeting: m, list: [], loading: true });
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'online_meetings', m.id, 'attendees'));
      setAttendeesModal({ meeting: m, list: snap.docs.map((d) => ({ id: d.id, ...d.data() })), loading: false });
    } catch (err) {
      console.error(err);
      setAttendeesModal({ meeting: m, list: [], loading: false });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || !churchId) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'online_meetings', deleteTarget.id));
      setMeetings((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      setMessage({ text: 'Meeting deleted.', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to delete meeting.', type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  };

  const filtered = useMemo(() => {
    if (listFilter === 'all') return meetings;
    return meetings.filter((m) => String(m.status || 'upcoming').toLowerCase() === listFilter);
  }, [meetings, listFilter]);

  return (
    <div className="min-h-full bg-[#F3EAD9]">
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
              <ChevronLeft className="w-5 h-5 mr-0.5" />
              Back
            </Link>
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Online Meetings</h1>
              <p className="text-xs text-[#aac4e8]">{meetings.length} total meetings</p>
            </div>
          </div>
          <button
            onClick={() => openEditor(null)}
            className="px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] hover:bg-[#fbbf24] text-sm font-extrabold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            New Online Meeting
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

        <div className="flex flex-wrap gap-2">
          {(['all', 'live', 'upcoming', 'completed'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setListFilter(f)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border ${
                listFilter === f ? 'bg-[#1a2d5a] text-white border-[#1a2d5a]' : 'bg-[#FFFCF5] text-[#1a2d5a] border-[#DED0AC]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#FFFCF5] rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
            <Video className="w-10 h-10 text-[#2D8CFF] mx-auto mb-2" />
            No online meetings found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((m) => {
              const st = String(m.status || 'upcoming').toLowerCase();
              return (
                <div key={m.id} className="bg-[#FFFCF5] rounded-2xl border border-[#DED0AC] p-5 shadow-sm flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#1a2d5a]">{m.title}</h3>
                      <p className="text-xs font-bold text-[#2D8CFF]">{m.platform || 'Zoom'}</p>
                    </div>
                    <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${st === 'live' ? 'bg-red-100 text-red-700' : st === 'completed' ? 'bg-slate-200 text-slate-700' : 'bg-blue-100 text-blue-800'}`}>
                      {st === 'live' ? '● Live' : st}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-[#6B7593] font-semibold mb-4">
                    <div className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-[#A67C3D]" /> {m.date}</div>
                    <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#A67C3D]" /> {m.time} · {m.duration}</div>
                    {m.meetingId && <div className="flex items-center gap-1.5"><Key className="w-3.5 h-3.5 text-[#A67C3D]" /> ID: {m.meetingId} {m.passcode ? `| Pass: ${m.passcode}` : ''}</div>}
                  </div>

                  <div className="mt-auto pt-3 border-t border-[#DED0AC]/60 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {m.joinUrl && (
                        <a href={m.joinUrl} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-xl bg-[#2D8CFF] text-white text-xs font-bold flex items-center gap-1">
                          <ExternalLink className="w-3.5 h-3.5" /> Join
                        </a>
                      )}
                      {st !== 'live' ? (
                        <button onClick={() => updateMeetingStatus(m, 'live')} className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold flex items-center gap-1">
                          <Radio className="w-3.5 h-3.5" /> Go Live
                        </button>
                      ) : (
                        <button onClick={() => updateMeetingStatus(m, 'completed')} className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
                          End
                        </button>
                      )}
                      <button onClick={() => openAttendees(m)} className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> Attendees
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => openEditor(m)} className="p-1.5 rounded-lg bg-[#F3EAD9] text-[#1a2d5a]"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => setDeleteTarget(m)} className="p-1.5 rounded-lg bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Editor Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl my-8">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold font-serif">{editing ? 'Edit Online Meeting' : 'New Online Meeting'}</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Meeting Title *</label>
                <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Platform</label>
                  <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] text-sm">
                    <option value="Zoom">Zoom</option>
                    <option value="Google Meet">Google Meet</option>
                    <option value="YouTube Live">YouTube Live</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] text-sm">
                    <option value="upcoming">Upcoming</option>
                    <option value="live">Live</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Date</label>
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Time</label>
                  <input type="text" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Meeting ID</label>
                  <input type="text" value={form.meetingId} onChange={(e) => setForm({ ...form, meetingId: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Passcode</label>
                  <input type="text" value={form.passcode} onChange={(e) => setForm({ ...form, passcode: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Join URL</label>
                <input type="text" value={form.joinUrl} onChange={(e) => setForm({ ...form, joinUrl: e.target.value })} placeholder="https://zoom.us/j/..." className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Host Name</label>
                <input type="text" value={form.hostName} onChange={(e) => setForm({ ...form, hostName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-1.5">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Meeting'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attendees Modal */}
      {attendeesModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold">Attendees — {attendeesModal.meeting.title}</h3>
              <button onClick={() => setAttendeesModal(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-2">
              {attendeesModal.loading ? (
                <div className="text-center py-6 text-sm font-bold text-[#6B7593]">Loading...</div>
              ) : attendeesModal.list.length === 0 ? (
                <div className="text-center py-6 text-sm text-[#6B7593]">No attendees recorded yet.</div>
              ) : (
                attendeesModal.list.map((a: any) => (
                  <div key={a.id} className="p-3 rounded-xl border border-[#DED0AC] bg-[#FDFBF7] flex justify-between items-center">
                    <span className="text-sm font-bold text-[#1a2d5a]">{a.name || a.memberName || 'Member'}</span>
                    <span className="text-xs text-[#6B7593]">{a.joinedAt ? new Date(a.joinedAt).toLocaleTimeString() : ''}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Online Meeting?</h3>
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
