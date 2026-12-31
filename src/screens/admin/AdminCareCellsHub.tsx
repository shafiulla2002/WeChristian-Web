"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Plus,
  Users,
  MapPin,
  Calendar,
  HeartHandshake,
  ClipboardCheck,
  Bell,
  Home,
  Trash2,
  X,
  Save,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

const TABS = [
  { key: 'overview', label: 'Overview', icon: Home },
  { key: 'cells', label: 'Care Cells', icon: HeartHandshake },
  { key: 'meetings', label: 'Meetings', icon: Calendar },
  { key: 'attendance', label: 'Attendance', icon: ClipboardCheck },
  { key: 'followups', label: 'Follow-ups', icon: Users },
  { key: 'visits', label: 'Visits', icon: MapPin },
  { key: 'announcements', label: 'Announce & Prayer', icon: Bell },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export default function AdminCareCellsHubPage() {
  const { churchId } = useApp();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [cells, setCells] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [followups, setFollowups] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCellModal, setShowCellModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [cellForm, setCellForm] = useState({
    name: '',
    area: '',
    leaderName: '',
    meetingDay: 'Wednesday',
    meetingTime: '07:00 PM',
    address: '',
  });

  useEffect(() => {
    if (churchId) fetchAll();
  }, [churchId]);

  const fetchAll = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const [cSnap, mSnap, fSnap, vSnap, aSnap] = await Promise.all([
        getDocs(collection(db, 'churches', churchId, 'careCells')).catch(() => null),
        getDocs(collection(db, 'churches', churchId, 'careCellMeetings')).catch(() => null),
        getDocs(collection(db, 'churches', churchId, 'careCellFollowups')).catch(() => null),
        getDocs(collection(db, 'churches', churchId, 'careCellVisits')).catch(() => null),
        getDocs(collection(db, 'churches', churchId, 'careCellAnnouncements')).catch(() => null),
      ]);
      setCells(cSnap ? cSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
      setMeetings(mSnap ? mSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
      setFollowups(fSnap ? fSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
      setVisits(vSnap ? vSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
      setAnnouncements(aSnap ? aSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId || !cellForm.name.trim()) return;
    setSaving(true);
    try {
      const newRef = doc(collection(db, 'churches', churchId, 'careCells'));
      const payload = { ...cellForm, id: newRef.id, name: cellForm.name.trim(), memberIds: [], createdAt: new Date().toISOString() };
      await setDoc(newRef, payload);
      setCells((prev) => [payload, ...prev]);
      setCellForm({ name: '', area: '', leaderName: '', meetingDay: 'Wednesday', meetingTime: '07:00 PM', address: '' });
      setShowCellModal(false);
      setMessage({ text: 'Care Cell created!', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to create Care Cell.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCell = async (id: string) => {
    if (!churchId || !window.confirm('Delete this Care Cell?')) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'careCells', id));
      setCells((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const stats = useMemo(
    () => ({
      cells: cells.length,
      meetings: meetings.length,
      followups: followups.length,
      visits: visits.length,
      announcements: announcements.length,
    }),
    [cells, meetings, followups, visits, announcements]
  );

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
              <ChevronLeft className="w-5 h-5 mr-0.5" /> Back
            </Link>
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Care Cells</h1>
              <p className="text-xs text-[#aac4e8]">{stats.cells} care cell(s) · {stats.meetings} meeting(s)</p>
            </div>
          </div>
          <button onClick={() => setShowCellModal(true)} className="px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] text-sm font-extrabold flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> New Care Cell
          </button>
        </div>

        <div className="max-w-6xl mx-auto mt-4 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                activeTab === t.key ? 'bg-[#D8B369] text-[#1a2d5a]' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-5">
        {message && (
          <div className={`p-4 rounded-xl text-sm font-bold border flex items-center justify-between ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)} className="text-xs underline">Dismiss</button>
          </div>
        )}

        {loading ? (
          <div className="py-16 flex justify-center"><div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" /></div>
        ) : activeTab === 'overview' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Care Cells', val: stats.cells, color: '#047857' },
              { label: 'Meetings', val: stats.meetings, color: '#1a2d5a' },
              { label: 'Follow-ups', val: stats.followups, color: '#B45309' },
              { label: 'Visits', val: stats.visits, color: '#581C87' },
              { label: 'Announce & Prayer', val: stats.announcements, color: '#0284C7' },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl p-4 border border-[#DED0AC] shadow-sm">
                <div className="text-2xl font-extrabold" style={{ color: s.color }}>{s.val}</div>
                <div className="text-xs font-bold text-[#6B7593] uppercase mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        ) : activeTab === 'cells' ? (
          cells.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">No Care Cells yet.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {cells.map((c) => (
                <div key={c.id} className="bg-white rounded-2xl border border-[#DED0AC] p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#1a2d5a]">{c.name}</h3>
                      <p className="text-xs font-bold text-[#047857]">{c.area || 'Main Area'}</p>
                    </div>
                    <button onClick={() => handleDeleteCell(c.id)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    {c.leaderName && <div><strong>Leader:</strong> {c.leaderName}</div>}
                    <div><strong>Schedule:</strong> {c.meetingDay} · {c.meetingTime}</div>
                    {c.address && <div className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {c.address}</div>}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-6">
            <h3 className="text-lg font-bold text-[#1a2d5a] mb-2 capitalize">{activeTab}</h3>
            <div className="space-y-2">
              {((activeTab === 'meetings' ? meetings : activeTab === 'followups' ? followups : activeTab === 'visits' ? visits : activeTab === 'announcements' ? announcements : []) as any[]).length === 0 ? (
                <p className="text-sm text-[#6B7593]">No {activeTab} records yet.</p>
              ) : (
                ((activeTab === 'meetings' ? meetings : activeTab === 'followups' ? followups : activeTab === 'visits' ? visits : announcements) as any[]).map((item) => (
                  <div key={item.id} className="p-3 rounded-xl bg-[#FDFBF7] border border-[#DED0AC] text-sm flex justify-between items-center">
                    <span className="font-bold text-[#1a2d5a]">{item.title || item.memberName || item.name || item.subject || item.id}</span>
                    <span className="text-xs text-[#6B7593]">{item.date || item.status || ''}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {showCellModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold font-serif">New Care Cell</h3>
              <button onClick={() => setShowCellModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveCell} className="p-6 space-y-3.5">
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Cell Name *</label><input type="text" required value={cellForm.name} onChange={(e) => setCellForm({ ...cellForm, name: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Area / Zone</label><input type="text" value={cellForm.area} onChange={(e) => setCellForm({ ...cellForm, area: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Leader Name</label><input type="text" value={cellForm.leaderName} onChange={(e) => setCellForm({ ...cellForm, leaderName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Meeting Day</label><input type="text" value={cellForm.meetingDay} onChange={(e) => setCellForm({ ...cellForm, meetingDay: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Meeting Time</label><input type="text" value={cellForm.meetingTime} onChange={(e) => setCellForm({ ...cellForm, meetingTime: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              </div>
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Address</label><input type="text" value={cellForm.address} onChange={(e) => setCellForm({ ...cellForm, address: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCellModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-1.5"><Save className="w-4 h-4" />{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
