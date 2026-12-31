"use client";
import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  Plus,
  Calendar,
  Clock,
  MapPin,
  Trash2,
  Edit2,
  Users,
  BarChart3,
  Save,
  Upload,
  X,
  QrCode,
  Repeat,
} from 'lucide-react';
import { db, storage } from '@/lib/firebase';
import { collection, getDocs, doc, deleteDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useApp } from '@/context/AppContext';

const DEFAULT_EVENT_TYPES = [
  { label: 'Sunday Service · ఆదివారం సేవ', value: 'Sunday Service' },
  { label: 'Bible study · బైబిల్ అధ్యయనం', value: 'Bible study' },
  { label: "Women's Fasting Prayer · మహిళల ఉపవాస ప్రార్థన", value: "Women's Fasting Prayer" },
  { label: 'Prayer Meeting · ప్రార్థన సభ', value: 'Prayer Meeting' },
  { label: 'Youth Event · యువత కార్యక్రమం', value: 'Youth Event' },
  { label: "Women's Ministry · స్త్రీల మంత్రిత్వం", value: "Women's Ministry" },
  { label: 'Fasting Prayer · ఉపవాస ప్రార్థన', value: 'Fasting Prayer' },
  { label: 'Special Service · ప్రత్యేక సేవ', value: 'Special Service' },
  { label: 'Conference · సదస్సు', value: 'Conference' },
  { label: 'Outreach · సేవా కార్యక్రమం', value: 'Outreach' },
  { label: 'Other · ఇతర', value: 'Other' },
];

const RECURRING_OPTIONS = [
  { label: 'One time event', value: 'One-time event' },
  { label: 'Every day · ప్రతిరోజూ', value: 'Every day' },
  { label: 'Every Sunday', value: 'Every Sunday' },
  { label: 'Every week (specify day)', value: 'Every week' },
  { label: 'First Sunday of every month', value: 'First Sunday' },
  { label: 'Monthly (same date)', value: 'Monthly' },
];

const PUBLISH_STATUS_OPTIONS = [
  { label: 'Draft — not visible to members', value: 'Draft' },
  { label: 'Publish now — visible to all members', value: 'Published' },
  { label: 'Schedule — auto-publish on a specific date/time', value: 'Scheduled' },
];

function AdminEventsInner() {
  const { churchId } = useApp();
  const searchParams = useSearchParams();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'list' | 'edit'>(searchParams.get('mode') === 'new' ? 'edit' : 'list');
  const [filterType, setFilterType] = useState<'Upcoming' | 'Past' | 'Published'>('Upcoming');
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [rsvpModal, setRsvpModal] = useState<{ event: any; attendees: any[]; loading: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const getTodayStr = () => new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    title: '',
    titleTelugu: '',
    eventType: 'Sunday Service',
    date: getTodayStr(),
    time: '10:00 AM',
    endTime: '12:00 PM',
    location: '',
    description: '',
    recurring: 'One-time event',
    publishStatus: 'Published',
    bannerUrl: '',
    requireEventQR: false,
    notifyMembers: true,
    enableRsvp: true,
  });

  useEffect(() => {
    if (searchParams.get('mode') === 'new') openEditor(null);
  }, [searchParams]);

  useEffect(() => {
    if (churchId) fetchEvents();
  }, [churchId]);

  const fetchEvents = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'events'));
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      setEvents(data.sort((a: any, b: any) => (b.date || '').localeCompare(a.date || '')));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openEditor = (ev: any) => {
    setEditingEvent(ev);
    setMessage(null);
    if (ev) {
      setForm({
        title: ev.title || ev.name || '',
        titleTelugu: ev.titleTelugu || '',
        eventType: ev.eventType || ev.type || 'Sunday Service',
        date: ev.date ? String(ev.date).split('T')[0] : getTodayStr(),
        time: ev.time || ev.startTime || '10:00 AM',
        endTime: ev.endTime || '',
        location: ev.location || ev.venue || '',
        description: ev.description || '',
        recurring: ev.recurring || 'One-time event',
        publishStatus: ev.status || ev.publishStatus || 'Published',
        bannerUrl: ev.bannerUrl || ev.imageUrl || '',
        requireEventQR: Boolean(ev.requireEventQR),
        notifyMembers: ev.notifyMembers ?? true,
        enableRsvp: ev.enableRsvp ?? true,
      });
    } else {
      setForm({
        title: '',
        titleTelugu: '',
        eventType: 'Sunday Service',
        date: getTodayStr(),
        time: '10:00 AM',
        endTime: '12:00 PM',
        location: '',
        description: '',
        recurring: 'One-time event',
        publishStatus: 'Published',
        bannerUrl: '',
        requireEventQR: false,
        notifyMembers: true,
        enableRsvp: true,
      });
    }
    setView('edit');
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !churchId) return;
    setUploadingBanner(true);
    try {
      const storageRef = ref(storage, `churches/${churchId}/events/banner_${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setForm((prev) => ({ ...prev, bannerUrl: url }));
      setMessage({ text: 'Event banner uploaded!', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to upload banner.', type: 'error' });
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId) return;
    if (!form.title.trim()) {
      setMessage({ text: 'Event title is required.', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        titleTelugu: form.titleTelugu.trim(),
        eventType: form.eventType,
        date: form.date,
        time: form.time.trim(),
        endTime: form.endTime.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        recurring: form.recurring,
        status: form.publishStatus,
        publishStatus: form.publishStatus,
        bannerUrl: form.bannerUrl.trim(),
        imageUrl: form.bannerUrl.trim(),
        requireEventQR: form.requireEventQR,
        notifyMembers: form.notifyMembers,
        enableRsvp: form.enableRsvp,
        updatedAt: new Date().toISOString(),
      };
      if (editingEvent?.id) {
        await setDoc(doc(db, 'churches', churchId, 'events', editingEvent.id), payload, { merge: true });
      } else {
        const newRef = doc(collection(db, 'churches', churchId, 'events'));
        await setDoc(newRef, { ...payload, id: newRef.id, createdAt: new Date().toISOString() });
      }
      setMessage({ text: 'Event saved successfully!', type: 'success' });
      await fetchEvents();
      setView('list');
    } catch (err: any) {
      console.error(err);
      setMessage({ text: err.message || 'Failed to save event.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || !churchId) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'events', deleteTarget.id));
      setEvents((prev) => prev.filter((ev) => ev.id !== deleteTarget.id));
      setMessage({ text: 'Event deleted.', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to delete event.', type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  };

  const openRsvpAnalytics = async (ev: any) => {
    if (!churchId) return;
    setRsvpModal({ event: ev, attendees: [], loading: true });
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'events', ev.id, 'rsvps'));
      let list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (list.length === 0) {
        const attSnap = await getDocs(collection(db, 'churches', churchId, 'events', ev.id, 'attendees'));
        list = attSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      setRsvpModal({ event: ev, attendees: list, loading: false });
    } catch (err) {
      console.error(err);
      setRsvpModal({ event: ev, attendees: [], loading: false });
    }
  };

  const today = getTodayStr();
  const upcomingCount = events.filter((e) => (e.date || '') >= today).length;
  const pastCount = events.filter((e) => (e.date || '') < today).length;
  const publishedCount = events.filter((e) => (e.status || e.publishStatus || 'Published') === 'Published').length;

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (filterType === 'Upcoming') return (e.date || '') >= today;
      if (filterType === 'Past') return (e.date || '') < today;
      return (e.status || e.publishStatus || 'Published') === 'Published';
    });
  }, [events, filterType, today]);

  return (
    <div className="min-h-full bg-[#F3EAD9]">
      {/* Hero Header */}
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {view === 'list' ? (
              <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
                <ChevronLeft className="w-5 h-5 mr-0.5" />
                Back
              </Link>
            ) : (
              <button onClick={() => setView('list')} className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
                <ChevronLeft className="w-5 h-5 mr-0.5" />
                Back
              </button>
            )}
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">
                {view === 'edit' ? (editingEvent ? 'Edit Event' : 'New Event') : 'Events'}
              </h1>
              <p className="text-xs text-[#aac4e8]">
                {events.length} total · {upcomingCount} upcoming
              </p>
            </div>
          </div>
          {view === 'list' && (
            <button
              onClick={() => openEditor(null)}
              className="px-4 py-2 rounded-xl text-sm font-extrabold bg-[#FCD34D] text-[#1a2d5a] hover:bg-[#fbbf24] flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              New Event
            </button>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6">
        {message && (
          <div
            className={`mb-5 p-4 rounded-xl text-sm font-bold border flex items-center justify-between ${
              message.type === 'success'
                ? 'bg-[#E6EFE7] text-[#3E6B52] border-[#3E6B52]/30'
                : 'bg-[#F3E1D6] text-[#A24B34] border-[#E3C3B2]'
            }`}
          >
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)} className="text-xs underline">Dismiss</button>
          </div>
        )}

        {view === 'list' ? (
          <div className="space-y-5">
            {/* Filter Stats */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'Upcoming', label: 'Upcoming', count: upcomingCount, color: '#1a2d5a' },
                { key: 'Past', label: 'Past', count: pastCount, color: '#6B7593' },
                { key: 'Published', label: 'Published', count: publishedCount, color: '#3E6B52' },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setFilterType(t.key as any)}
                  className={`bg-[#FFFCF5] rounded-2xl p-4 border text-left shadow-sm transition-all ${
                    filterType === t.key ? 'border-[#1a2d5a] ring-2 ring-[#1a2d5a]/15' : 'border-[#DED0AC]'
                  }`}
                >
                  <div className="text-2xl font-extrabold" style={{ color: t.color }}>{t.count}</div>
                  <div className="text-xs font-bold text-[#6B7593] uppercase tracking-wider">{t.label}</div>
                </button>
              ))}
            </div>

            {loading ? (
              <div className="py-16 flex justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="bg-[#FFFCF5] rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
                No {filterType.toLowerCase()} events found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredEvents.map((ev) => (
                  <div key={ev.id} className="bg-[#FFFCF5] rounded-2xl border border-[#DED0AC] overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
                    {(ev.bannerUrl || ev.imageUrl) && (
                      <div className="h-36 bg-[#1a2d5a] relative">
                        <img src={ev.bannerUrl || ev.imageUrl} alt={ev.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <h3 className="text-base font-extrabold text-[#1a2d5a]">{ev.title}</h3>
                          {ev.titleTelugu && <p className="text-sm text-[#475569]">{ev.titleTelugu}</p>}
                        </div>
                        <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#E6EFE7] text-[#3E6B52] flex-shrink-0">
                          {ev.status || ev.publishStatus || 'Published'}
                        </span>
                      </div>

                      <div className="space-y-1 text-xs text-[#6B7593] font-semibold mb-4">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#A67C3D]" />
                          {ev.date ? String(ev.date).split('T')[0] : 'TBD'}
                        </div>
                        {ev.time && (
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#A67C3D]" />
                            {ev.time} {ev.endTime ? `– ${ev.endTime}` : ''}
                          </div>
                        )}
                        {ev.location && (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#A67C3D]" />
                            {ev.location}
                          </div>
                        )}
                      </div>

                      <div className="mt-auto pt-3 border-t border-[#DED0AC]/60 flex flex-wrap items-center justify-between gap-2">
                        <button
                          onClick={() => openRsvpAnalytics(ev)}
                          className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-extrabold flex items-center gap-1.5 hover:bg-indigo-100"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          Attendees / RSVP
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditor(ev)}
                            className="px-3 py-1.5 rounded-xl bg-[#F3EAD9] text-[#1a2d5a] text-xs font-extrabold flex items-center gap-1"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => setDeleteTarget(ev)}
                            className="p-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* ── EVENT EDITOR ── */
          <form onSubmit={handleSave} className="bg-[#FFFCF5] rounded-2xl border border-[#DED0AC] shadow-sm p-5 sm:p-6 space-y-5 max-w-4xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Event Title (English) *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Event Title (Telugu)</label>
                <input
                  type="text"
                  value={form.titleTelugu}
                  onChange={(e) => setForm({ ...form, titleTelugu: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Event Type</label>
                <select
                  value={form.eventType}
                  onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                >
                  {DEFAULT_EVENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1 flex items-center gap-1">
                  <Repeat className="w-3.5 h-3.5 text-[#A67C3D]" /> Recurring
                </label>
                <select
                  value={form.recurring}
                  onChange={(e) => setForm({ ...form, recurring: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                >
                  {RECURRING_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Start Time</label>
                  <input
                    type="text"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    placeholder="10:00 AM"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">End Time</label>
                  <input
                    type="text"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    placeholder="12:00 PM"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Location / Venue</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Church Main Sanctuary"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Event Banner</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.bannerUrl}
                    onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
                    placeholder="Banner image URL"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                  />
                  <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-xs font-bold flex items-center gap-1.5">
                    <Upload className="w-4 h-4" />
                    {uploadingBanner ? 'Uploading...' : 'Upload'}
                    <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Publish Status</label>
                <select
                  value={form.publishStatus}
                  onChange={(e) => setForm({ ...form, publishStatus: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm"
                >
                  {PUBLISH_STATUS_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-2">
              <label className="flex items-center gap-2 text-sm font-bold text-[#1a2d5a]">
                <input type="checkbox" checked={form.requireEventQR} onChange={(e) => setForm({ ...form, requireEventQR: e.target.checked })} className="w-4 h-4 accent-[#1a2d5a]" />
                <QrCode className="w-4 h-4 text-[#A67C3D]" /> Require Event QR Attendance
              </label>
              <label className="flex items-center gap-2 text-sm font-bold text-[#1a2d5a]">
                <input type="checkbox" checked={form.enableRsvp} onChange={(e) => setForm({ ...form, enableRsvp: e.target.checked })} className="w-4 h-4 accent-[#1a2d5a]" />
                Enable RSVP Poll
              </label>
              <label className="flex items-center gap-2 text-sm font-bold text-[#1a2d5a]">
                <input type="checkbox" checked={form.notifyMembers} onChange={(e) => setForm({ ...form, notifyMembers: e.target.checked })} className="w-4 h-4 accent-[#1a2d5a]" />
                Notify Members
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#DED0AC]">
              <button type="button" onClick={() => setView('list')} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-2">
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Event'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* RSVP / Attendees Analytics Modal */}
      {rsvpModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#FCD34D]" />
                <div>
                  <h3 className="text-base font-bold">Attendees &amp; RSVP</h3>
                  <p className="text-xs text-white/70 truncate max-w-[280px]">{rsvpModal.event.title}</p>
                </div>
              </div>
              <button onClick={() => setRsvpModal(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 max-h-[65vh] overflow-y-auto">
              {rsvpModal.loading ? (
                <div className="py-10 text-center text-sm font-bold text-[#6B7593]">Loading attendees...</div>
              ) : rsvpModal.attendees.length === 0 ? (
                <div className="py-10 text-center text-sm font-semibold text-[#6B7593]">No RSVP or attendance records yet.</div>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-[#1a2d5a] uppercase mb-2">
                    Total Responses: {rsvpModal.attendees.length}
                  </div>
                  {rsvpModal.attendees.map((a: any) => (
                    <div key={a.id} className="p-3 rounded-xl border border-[#DED0AC] bg-[#FDFBF7] flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-[#1a2d5a]">{a.name || a.memberName || 'Member'}</div>
                        <div className="text-xs text-[#6B7593]">{a.phone || a.email || ''}</div>
                      </div>
                      <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {a.status || a.response || 'Attending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Event?</h3>
            <p className="text-sm text-slate-600 mb-5">Delete <strong>{deleteTarget.title}</strong> permanently?</p>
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

export default function AdminEventsPage() {
  return (
    <Suspense fallback={<div className="min-h-full bg-[#F3EAD9] p-10 text-center font-bold text-[#1a2d5a]">Loading Events...</div>}>
      <AdminEventsInner />
    </Suspense>
  );
}
