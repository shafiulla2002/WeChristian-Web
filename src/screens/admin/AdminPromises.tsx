"use client";
import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Calendar as CalendarIcon,
  List,
  Save,
  Trash2,
  Upload,
  Play,
  BookOpen,
  Languages,
  User,
  Clock,
  FileText,
  Palette,
  AlertCircle,
} from 'lucide-react';
import { db, storage } from '@/lib/firebase';
import { collection, getDocs, doc, deleteDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useApp } from '@/context/AppContext';

const THEME_SWATCHES = [
  { label: 'Classic Navy', hex: '#1a2d5a' },
  { label: 'Midnight Navy', hex: '#0F172A' },
  { label: 'Royal Blue', hex: '#2563EB' },
  { label: 'Imperial Purple', hex: '#581C87' },
  { label: 'Deep Rose', hex: '#9D174D' },
  { label: 'Crimson', hex: '#991B1B' },
  { label: 'Burnt Orange', hex: '#9A3412' },
  { label: 'Warm Gold', hex: '#A67C3D' },
  { label: 'Forest Green', hex: '#14532D' },
  { label: 'Deep Teal', hex: '#0F766E' },
];

const getTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const stripHtml = (html: string) => {
  if (!html) return '';
  return html
    .replace(/<[^>]*>?/gm, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
};

const extractYoutubeId = (url: string) => {
  if (!url) return '';
  const match = url.trim().match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]+)/);
  return match ? match[1] : url.trim();
};

const formatDisplayDate = (dateStr: string) => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }
  return dateStr;
};

function AdminPromisesInner() {
  const { churchId } = useApp();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode');

  const [promises, setPromises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'list' | 'edit' | 'schedule'>(
    initialMode === 'new' ? 'edit' : initialMode === 'schedule' ? 'schedule' : 'list'
  );
  const [activeFilter, setActiveFilter] = useState<'all' | 'published' | 'draft' | 'missing'>('all');
  const [editingPromise, setEditingPromise] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  // Calendar state
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());

  const [form, setForm] = useState({
    date: getTodayStr(),
    enRef: '',
    enVerse: '',
    enNote: '',
    teVerse: '',
    teRef: '',
    ytUrl: '',
    videoTitle: '',
    duration: '',
    pastor: '',
    author: '',
    status: 'Published',
    theme: '#1a2d5a',
    imageUrl: '',
  });

  useEffect(() => {
    const m = searchParams.get('mode');
    if (m === 'new') {
      openEditor(null);
    } else if (m === 'schedule') {
      setView('schedule');
    }
  }, [searchParams]);

  useEffect(() => {
    if (churchId) fetchPromises();
  }, [churchId]);

  const fetchPromises = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'promises'));
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      setPromises(data.sort((a: any, b: any) => (b.date || '').localeCompare(a.date || '')));
    } catch (e) {
      console.error('Error loading promises:', e);
    } finally {
      setLoading(false);
    }
  };

  const openEditor = (p: any, prefillDate?: string) => {
    setEditingPromise(p);
    setMessage(null);
    if (p) {
      setForm({
        date: p.date || prefillDate || getTodayStr(),
        enVerse: stripHtml(p.verse),
        enRef: p.verseReferenceEn?.startsWith('DP-') ? '' : p.verseReferenceEn || p.verseReference || '',
        teVerse: stripHtml(p.verseTelugu),
        teRef: p.verseReferenceTe || '',
        enNote: stripHtml(p.devotionalNote),
        ytUrl: p.youtubeId || '',
        videoTitle: p.videoTitle || '',
        duration: p.duration || '',
        pastor: p.pastor || '',
        author: p.author || '',
        status: p.status || 'Published',
        theme: p.theme || '#1a2d5a',
        imageUrl: p.imageUrl || '',
      });
    } else {
      setForm({
        date: prefillDate || getTodayStr(),
        enRef: '',
        enVerse: '',
        enNote: '',
        teVerse: '',
        teRef: '',
        ytUrl: '',
        videoTitle: '',
        duration: '',
        pastor: '',
        author: '',
        status: 'Published',
        theme: '#1a2d5a',
        imageUrl: '',
      });
    }
    setView('edit');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !churchId) return;
    setUploadingImage(true);
    try {
      const storageRef = ref(storage, `churches/${churchId}/promises/promise_${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setForm((prev) => ({ ...prev, imageUrl: url }));
      setMessage({ text: 'Background image uploaded successfully.', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to upload image.', type: 'error' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (overrideStatus?: string) => {
    if (!churchId) return;
    if (!form.date) {
      setMessage({ text: 'Date is required.', type: 'error' });
      return;
    }
    if (!form.enVerse.trim() && !form.teVerse.trim()) {
      setMessage({ text: 'Please enter at least an English or Telugu verse.', type: 'error' });
      return;
    }

    setSaving(true);
    setMessage(null);
    const finalStatus = overrideStatus || form.status;
    try {
      const payload = {
        date: form.date,
        verse: form.enVerse.trim() ? `<p>${form.enVerse.trim()}</p>` : '',
        verseReference: form.enRef.trim(),
        verseReferenceEn: form.enRef.trim(),
        verseTelugu: form.teVerse.trim() ? `<p>${form.teVerse.trim()}</p>` : '',
        verseReferenceTe: form.teRef.trim(),
        devotionalNote: form.enNote.trim() ? `<p>${form.enNote.trim()}</p>` : '',
        youtubeId: extractYoutubeId(form.ytUrl),
        videoTitle: form.videoTitle.trim(),
        duration: form.duration.trim(),
        pastor: form.pastor.trim(),
        author: form.author.trim(),
        status: finalStatus,
        theme: form.theme,
        imageUrl: form.imageUrl.trim(),
        updatedAt: new Date().toISOString(),
      };

      const docId = editingPromise?.id || `DP-${form.date}`;
      await setDoc(doc(db, 'churches', churchId, 'promises', docId), payload, { merge: true });
      setMessage({ text: `Daily Promise saved as ${finalStatus}!`, type: 'success' });
      await fetchPromises();
      setView('list');
    } catch (err: any) {
      console.error(err);
      setMessage({ text: err.message || 'Failed to save Daily Promise.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || !churchId) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'promises', deleteTarget.id));
      setMessage({ text: 'Daily Promise deleted.', type: 'success' });
      setDeleteTarget(null);
      await fetchPromises();
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to delete Daily Promise.', type: 'error' });
      setDeleteTarget(null);
    }
  };

  // Current month missing dates
  const missingDates = useMemo(() => {
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const existing = new Set(promises.map((p) => p.date));
    const missing: number[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (!existing.has(dStr)) missing.push(d);
    }
    return missing;
  }, [promises, calYear, calMonth]);

  const stats = useMemo(
    () => ({
      published: promises.filter((p) => p.status === 'Published').length,
      draft: promises.filter((p) => p.status === 'Draft').length,
      scheduled: promises.filter((p) => p.status === 'Scheduled').length,
      missing: missingDates.length,
    }),
    [promises, missingDates]
  );

  const filteredPromises = useMemo(() => {
    if (activeFilter === 'published') return promises.filter((p) => p.status === 'Published');
    if (activeFilter === 'draft') return promises.filter((p) => p.status === 'Draft');
    return promises;
  }, [promises, activeFilter]);

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const todayStr = getTodayStr();
  const cleanYtId = extractYoutubeId(form.ytUrl);

  return (
    <div className="min-h-full bg-[#F3EAD9]">
      {/* Mobile-matching Navy Hero Header */}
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
                {view === 'edit'
                  ? editingPromise
                    ? 'Edit Daily Promise'
                    : 'New Promise'
                  : view === 'schedule'
                  ? 'Promise Calendar'
                  : 'Daily Promises'}
              </h1>
              <p className="text-xs text-[#aac4e8]">
                {view === 'schedule'
                  ? `${monthNames[calMonth]} ${calYear}`
                  : `${promises.length} total promises`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setView('list')}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors ${
                view === 'list' ? 'bg-[#D8B369] text-[#1a2d5a]' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <List className="w-4 h-4" />
              List
            </button>
            <button
              onClick={() => setView('schedule')}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors ${
                view === 'schedule' ? 'bg-[#D8B369] text-[#1a2d5a]' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <CalendarIcon className="w-4 h-4" />
              Schedule
            </button>
            <button
              onClick={() => openEditor(null)}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-[#FCD34D] text-[#1a2d5a] hover:bg-[#fbbf24] flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              + New
            </button>
          </div>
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
            <button onClick={() => setMessage(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* ── LIST VIEW ── */}
        {view === 'list' && (
          <div className="space-y-6">
            {/* Stats Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { key: 'all', label: 'All Promises', count: promises.length, color: '#1a2d5a' },
                { key: 'published', label: 'Published', count: stats.published, color: '#3E6B52' },
                { key: 'draft', label: 'Draft', count: stats.draft, color: '#92400E' },
                { key: 'missing', label: 'Missing (Month)', count: stats.missing, color: '#A24B34' },
              ].map((s) => (
                <button
                  key={s.key}
                  onClick={() => {
                    if (s.key === 'missing') {
                      setView('schedule');
                    } else {
                      setActiveFilter(s.key as any);
                    }
                  }}
                  className={`bg-[#FFFCF5] rounded-2xl p-4 border text-left transition-all shadow-sm hover:shadow-md ${
                    activeFilter === s.key ? 'border-[#1a2d5a] ring-2 ring-[#1a2d5a]/15' : 'border-[#DED0AC]'
                  }`}
                >
                  <div className="text-2xl font-extrabold" style={{ color: s.color }}>
                    {s.count}
                  </div>
                  <div className="text-xs font-bold text-[#6B7593] uppercase tracking-wider mt-0.5">
                    {s.label}
                  </div>
                </button>
              ))}
            </div>

            {loading ? (
              <div className="py-16 flex justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
              </div>
            ) : filteredPromises.length === 0 ? (
              <div className="bg-[#FFFCF5] border border-[#DED0AC] rounded-2xl p-12 text-center">
                <AlertCircle className="w-10 h-10 text-[#A67C3D] mx-auto mb-3" />
                <h3 className="text-lg font-bold text-[#1a2d5a]">No Daily Promises found</h3>
                <p className="text-sm text-[#6B7593] mt-1 mb-4">Click &quot;+ New&quot; to add a daily promise.</p>
                <button
                  onClick={() => openEditor(null)}
                  className="px-5 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-bold"
                >
                  + New Promise
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredPromises.map((item) => {
                  const verseEn = stripHtml(item.verse);
                  const verseTe = stripHtml(item.verseTelugu);
                  const isMissingTe = !verseTe;
                  const isMissingLink = !item.youtubeId;
                  const status = item.status || 'Published';
                  const refEn = item.verseReferenceEn || item.verseReference || '';
                  const refTe = item.verseReferenceTe || '';

                  return (
                    <div
                      key={item.id}
                      className="bg-[#FFFCF5] rounded-2xl border border-[#DED0AC] overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
                    >
                      {/* Band */}
                      <div className="bg-[#1a2d5a] px-4 py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="text-white font-bold text-sm">{formatDisplayDate(item.date)}</span>
                          <span
                            className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                              status === 'Published'
                                ? 'bg-[#DCFCE7] text-[#065F46]'
                                : status === 'Draft'
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : 'bg-[#DBEAFE] text-[#1E3A8A]'
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        <div className="w-6 h-6 rounded-full bg-[#D8B369] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 text-[#1a2d5a]" strokeWidth={3} />
                        </div>
                      </div>

                      {/* Body */}
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="text-xs font-bold text-[#1a2d5a] mb-2 flex flex-wrap items-center gap-1.5">
                          {refEn && <span>{refEn}</span>}
                          {refEn && refTe && <span className="text-[#DED0AC]">|</span>}
                          {refTe && <span>{refTe}</span>}
                          {(item.author || item.pastor) && (
                            <>
                              <span className="text-[#A67C3D]">•</span>
                              <span className="text-[#6B7593]">{item.author || item.pastor}</span>
                            </>
                          )}
                        </div>

                        {verseEn && (
                          <p className="text-sm text-[#1a2d5a] leading-relaxed font-serif mb-2 line-clamp-3">
                            <span className="text-xl font-bold text-[#A67C3D] mr-0.5">{verseEn.charAt(0)}</span>
                            {verseEn.slice(1)}
                          </p>
                        )}
                        {verseTe && (
                          <p className="text-sm text-[#475569] leading-relaxed mb-3 line-clamp-2">
                            {verseTe}
                          </p>
                        )}

                        <div className="mt-auto pt-3 border-t border-[#DED0AC]/60 flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                            <span className={verseEn ? 'text-[#3E6B52]' : 'text-[#A24B34]'}>
                              {verseEn ? '✓ English' : '✗ English'}
                            </span>
                            <span className={isMissingTe ? 'text-[#A24B34]' : 'text-[#3E6B52]'}>
                              {isMissingTe ? '✗ Telugu' : '✓ Telugu'}
                            </span>
                            <span className={isMissingLink ? 'text-[#6B7593]' : 'text-[#3E6B52]'}>
                              {isMissingLink ? '▶ No link' : '▶ YouTube'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setDeleteTarget(item)}
                              className="p-1.5 rounded-lg text-[#A24B34] hover:bg-[#F3E1D6] transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => openEditor(item)}
                              className="text-xs font-extrabold text-[#1a2d5a] hover:text-[#A67C3D] px-2.5 py-1 rounded-lg bg-[#F3EAD9]"
                            >
                              Edit →
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── SCHEDULE / CALENDAR VIEW ── */}
        {view === 'schedule' && (
          <div className="bg-[#FFFCF5] rounded-2xl border border-[#DED0AC] shadow-sm p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-xl font-bold text-[#1a2d5a] font-serif">
                  {monthNames[calMonth]} {calYear}
                </h2>
                <p className="text-xs text-[#6B7593]">Click any date to add or edit that day&apos;s promise</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (calMonth === 0) {
                      setCalMonth(11);
                      setCalYear((y) => y - 1);
                    } else {
                      setCalMonth((m) => m - 1);
                    }
                  }}
                  className="p-2 rounded-xl border border-[#DED0AC] hover:bg-[#F3EAD9] text-[#1a2d5a]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setCalYear(now.getFullYear());
                    setCalMonth(now.getMonth());
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#DED0AC] text-xs font-bold text-[#1a2d5a] hover:bg-[#F3EAD9]"
                >
                  Today
                </button>
                <button
                  onClick={() => {
                    if (calMonth === 11) {
                      setCalMonth(0);
                      setCalYear((y) => y + 1);
                    } else {
                      setCalMonth((m) => m + 1);
                    }
                  }}
                  className="p-2 rounded-xl border border-[#DED0AC] hover:bg-[#F3EAD9] text-[#1a2d5a]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 mb-2">
              {weekDays.map((d) => (
                <div key={d} className="text-center text-xs font-extrabold text-[#6B7593] uppercase py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} className="h-16 sm:h-20" />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const dStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const promise = promises.find((p) => p.date === dStr);
                const isToday = dStr === todayStr;
                const isMissing = !promise;
                const isDraft = promise?.status === 'Draft';

                return (
                  <button
                    key={day}
                    onClick={() => openEditor(promise || null, dStr)}
                    className={`h-16 sm:h-20 rounded-xl border p-1.5 sm:p-2 flex flex-col items-center justify-center transition-all hover:scale-[1.03] ${
                      isToday
                        ? 'bg-[#1a2d5a] border-[#D8B369] ring-2 ring-[#D8B369] text-white'
                        : isMissing
                        ? 'bg-[#F3E1D6] border-[#E3C3B2] text-[#A24B34]'
                        : isDraft
                        ? 'bg-[#FEF3C7] border-[#F59E0B]/40 text-[#92400E]'
                        : 'bg-[#E6EFE7] border-[#3E6B52]/30 text-[#3E6B52]'
                    }`}
                  >
                    <span className="text-sm sm:text-base font-extrabold">{day}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wide mt-0.5">
                      {isToday ? 'Today' : isMissing ? 'Missing' : isDraft ? 'Draft' : 'OK'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-5 pt-4 border-t border-[#DED0AC] text-xs font-bold text-[#6B7593]">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#E6EFE7] border border-[#3E6B52]/30" /> OK (Published / Scheduled)</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#FEF3C7] border border-[#F59E0B]/40" /> Draft</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#F3E1D6] border border-[#E3C3B2]" /> Missing</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#1a2d5a] border border-[#D8B369]" /> Today</span>
            </div>
          </div>
        )}

        {/* ── EDITOR VIEW ── */}
        {view === 'edit' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#FFFCF5] rounded-2xl border border-[#DED0AC] shadow-sm p-5 sm:p-6 space-y-5">
              {/* Date & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5 text-[#A67C3D]" />
                    Promise Date *
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm font-semibold text-[#1a2d5a] focus:outline-none focus:ring-2 focus:ring-[#1a2d5a]/25"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider mb-1.5">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm font-semibold text-[#1a2d5a] focus:outline-none focus:ring-2 focus:ring-[#1a2d5a]/25"
                  >
                    <option value="Published">Published</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
              </div>

              {/* English Verse */}
              <div className="p-4 rounded-xl bg-[#FDFBF7] border border-[#DED0AC] space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider">
                  <BookOpen className="w-4 h-4 text-[#A67C3D]" />
                  English Promise Verse
                </div>
                <input
                  type="text"
                  placeholder="Reference (e.g. Psalm 23:1)"
                  value={form.enRef}
                  onChange={(e) => setForm({ ...form, enRef: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm font-semibold text-[#1a2d5a]"
                />
                <textarea
                  rows={3}
                  placeholder="Enter English verse text..."
                  value={form.enVerse}
                  onChange={(e) => setForm({ ...form, enVerse: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm text-[#1a2d5a] leading-relaxed"
                />
              </div>

              {/* Telugu Verse */}
              <div className="p-4 rounded-xl bg-[#FDFBF7] border border-[#DED0AC] space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider">
                  <Languages className="w-4 h-4 text-[#A67C3D]" />
                  Telugu Promise Verse (తెలుగు వాగ్దానము)
                </div>
                <input
                  type="text"
                  placeholder="Telugu Reference (e.g. కీర్తనలు 23:1)"
                  value={form.teRef}
                  onChange={(e) => setForm({ ...form, teRef: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm font-semibold text-[#1a2d5a]"
                />
                <textarea
                  rows={3}
                  placeholder="తెలుగు వాక్యాన్ని ఇక్కడ నమోదు చేయండి..."
                  value={form.teVerse}
                  onChange={(e) => setForm({ ...form, teVerse: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm text-[#1a2d5a] leading-relaxed"
                />
              </div>

              {/* Devotional Note */}
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#A67C3D]" />
                  Devotional Note
                </label>
                <textarea
                  rows={3}
                  placeholder="Optional reflection or pastor's devotional message..."
                  value={form.enNote}
                  onChange={(e) => setForm({ ...form, enNote: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm text-[#1a2d5a]"
                />
              </div>

              {/* Video Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Play className="w-3.5 h-3.5 text-[#A67C3D]" />
                    YouTube URL / ID
                  </label>
                  <input
                    type="text"
                    placeholder="https://youtu.be/... or 11-char ID"
                    value={form.ytUrl}
                    onChange={(e) => setForm({ ...form, ytUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm text-[#1a2d5a]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider mb-1.5">
                    Video Title
                  </label>
                  <input
                    type="text"
                    placeholder="Daily Promise Message"
                    value={form.videoTitle}
                    onChange={(e) => setForm({ ...form, videoTitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm text-[#1a2d5a]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#A67C3D]" />
                    Pastor / Speaker
                  </label>
                  <input
                    type="text"
                    placeholder="Pastor name"
                    value={form.pastor}
                    onChange={(e) => setForm({ ...form, pastor: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm text-[#1a2d5a]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#A67C3D]" />
                    Duration
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 5 mins"
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm text-[#1a2d5a]"
                  />
                </div>
              </div>

              {/* Theme Color & Background Image */}
              <div className="space-y-3 pt-2 border-t border-[#DED0AC]">
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#A67C3D]" />
                  Card Theme Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {THEME_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.label}
                      onClick={() => setForm({ ...form, theme: sw.hex })}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${
                        form.theme === sw.hex ? 'border-[#1a2d5a] scale-110 ring-2 ring-[#D8B369]' : 'border-white shadow'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <input
                    type="text"
                    placeholder="Background Image URL (optional)"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl border border-[#DED0AC] bg-white text-sm text-[#1a2d5a]"
                  />
                  <label className="cursor-pointer px-4 py-2 rounded-xl bg-[#1a2d5a] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#142347]">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImage ? 'Uploading...' : 'Upload Image'}
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploadingImage} />
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#DED0AC]">
                <button
                  onClick={() => handleSave('Published')}
                  disabled={saving}
                  className="px-6 py-3 rounded-xl bg-[#1a2d5a] hover:bg-[#142347] text-white text-sm font-extrabold flex items-center gap-2 shadow-sm disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save & Publish'}
                </button>
                <button
                  onClick={() => handleSave('Draft')}
                  disabled={saving}
                  className="px-5 py-3 rounded-xl bg-[#FEF3C7] hover:bg-[#fde68a] text-[#92400E] text-sm font-bold disabled:opacity-60"
                >
                  Save as Draft
                </button>
                <button
                  onClick={() => handleSave('Scheduled')}
                  disabled={saving}
                  className="px-5 py-3 rounded-xl bg-[#DBEAFE] hover:bg-[#bfdbfe] text-[#1E3A8A] text-sm font-bold disabled:opacity-60"
                >
                  Schedule
                </button>
              </div>
            </div>

            {/* Live Card Preview */}
            <div className="space-y-4">
              <div className="text-xs font-extrabold text-[#1a2d5a] uppercase tracking-wider">
                Live Promise Card Preview
              </div>
              <div
                className="relative rounded-3xl overflow-hidden shadow-xl min-h-[340px] flex flex-col justify-between p-6 text-white"
                style={{ backgroundColor: form.theme || '#1a2d5a' }}
              >
                {form.imageUrl && (
                  <>
                    <img src={form.imageUrl} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/50" />
                  </>
                )}
                <div className="relative z-10 flex items-center justify-between text-xs font-bold text-[#FCD34D]">
                  <span>DAILY PROMISE</span>
                  <span>{formatDisplayDate(form.date)}</span>
                </div>
                <div className="relative z-10 my-6 space-y-3 text-center">
                  {form.enVerse && (
                    <p className="font-serif text-lg leading-relaxed">&ldquo;{form.enVerse}&rdquo;</p>
                  )}
                  {form.enRef && (
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#FCD34D]">— {form.enRef}</p>
                  )}
                  {form.teVerse && (
                    <p className="text-base leading-relaxed pt-2 border-t border-white/20">{form.teVerse}</p>
                  )}
                  {form.teRef && (
                    <p className="text-xs font-bold text-white/80">— {form.teRef}</p>
                  )}
                </div>
                <div className="relative z-10 text-center text-xs text-white/80 font-semibold">
                  {form.pastor || 'WeChristian'}
                </div>
              </div>

              {cleanYtId && cleanYtId.length === 11 && (
                <div className="rounded-2xl overflow-hidden border border-[#DED0AC] bg-white shadow-sm">
                  <img
                    src={`https://img.youtube.com/vi/${cleanYtId}/hqdefault.jpg`}
                    alt="YouTube Thumbnail"
                    className="w-full aspect-video object-cover"
                  />
                  <div className="p-3 text-xs font-bold text-[#1a2d5a] flex items-center gap-1.5">
                    <Play className="w-3.5 h-3.5 text-red-600" />
                    YouTube ID: {cleanYtId}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Daily Promise?</h3>
            <p className="text-sm text-slate-600 mb-5">
              This will permanently remove the promise for <strong>{formatDisplayDate(deleteTarget.date)}</strong>.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button onClick={() => setDeleteTarget(null)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">
                Cancel
              </button>
              <button onClick={confirmDelete} className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPromisesPage() {
  return (
    <Suspense fallback={<div className="min-h-full bg-[#F3EAD9] p-10 text-center font-bold text-[#1a2d5a]">Loading Daily Promises...</div>}>
      <AdminPromisesInner />
    </Suspense>
  );
}
