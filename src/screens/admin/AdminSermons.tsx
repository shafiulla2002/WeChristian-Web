"use client";
import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  Plus,
  Play,
  Edit2,
  Trash2,
  Save,
  Upload,
  FolderPlus,
  Paperclip,
  Mic2,
  Film,
  Search,
  X,
  Check,
} from 'lucide-react';
import { db, storage } from '@/lib/firebase';
import { collection, doc, getDoc, getDocs, deleteDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useApp } from '@/context/AppContext';

const DEFAULT_SERMON_CATEGORIES = [
  'Bible Study',
  "Women's Fasting Prayer",
  'Second Saturday Prayer',
  'Sunday Service',
  'All-Night Prayer',
  'Youth Meeting',
  'Revival Meeting',
  'Special Messages',
  'Shorts',
  'Testimonies',
];

const extractYoutubeId = (url: string) => {
  if (!url || typeof url !== 'string') return '';
  const cleanUrl = url.trim();
  const match = cleanUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]+)/);
  return match ? match[1] : cleanUrl;
};

function AdminSermonsInner() {
  const { churchId } = useApp();
  const searchParams = useSearchParams();
  const [sermons, setSermons] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_SERMON_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'list' | 'edit'>(searchParams.get('mode') === 'new' ? 'edit' : 'list');
  const [editingSermon, setEditingSermon] = useState<any>(null);
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [showNewCatModal, setShowNewCatModal] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');

  const getTodayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const [form, setForm] = useState({
    titleEn: '',
    titleTe: '',
    pastor: '',
    date: getTodayStr(),
    ref: '',
    duration: '45 mins',
    youtubeId: '',
    audioUrl: '',
    thumbnailUrl: '',
    description: '',
    notesUrl: '',
    notesFileName: '',
    notesText: '',
    status: 'Published',
    notifyMembers: true,
    autoSend: false,
  });
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  useEffect(() => {
    if (searchParams.get('mode') === 'new') {
      openEditor(null);
    }
  }, [searchParams]);

  useEffect(() => {
    if (churchId) fetchData();
  }, [churchId]);

  const fetchData = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const [sermonsSnap, catDoc] = await Promise.all([
        getDocs(collection(db, 'churches', churchId, 'sermons')),
        getDoc(doc(db, 'churches', churchId, 'settings', 'sermonCategories')).catch(() => null),
      ]);
      const data = sermonsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setSermons(data.sort((a: any, b: any) => (b.date || '').localeCompare(a.date || '')));

      const merged = new Set(DEFAULT_SERMON_CATEGORIES);
      if (catDoc && catDoc.exists() && Array.isArray(catDoc.data()?.categories)) {
        catDoc.data()!.categories.forEach((c: string) => merged.add(c));
      }
      data.forEach((s: any) => {
        if (typeof s.categories === 'string') {
          s.categories.split(';').filter(Boolean).forEach((c: string) => merged.add(c.trim()));
        }
      });
      setCategories(Array.from(merged));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const openEditor = (s: any) => {
    setEditingSermon(s);
    setMessage(null);
    if (s) {
      setForm({
        titleEn: s.title || s.titleEn || '',
        titleTe: s.titleTelugu || s.titleTe || '',
        pastor: s.pastor || '',
        date: s.date || getTodayStr(),
        ref: s.scripture || s.ref || '',
        duration: s.duration || '45 mins',
        youtubeId: s.youtubeId || '',
        audioUrl: s.audioUrl || '',
        thumbnailUrl: s.thumbnailUrl || s.imageUrl || '',
        description: s.description || '',
        notesUrl: s.notesUrl || '',
        notesFileName: s.notesFileName || '',
        notesText: s.notesText || '',
        status: s.status || 'Published',
        notifyMembers: s.notifyMembers ?? true,
        autoSend: s.autoSend ?? false,
      });
      const cats = typeof s.categories === 'string'
        ? s.categories.split(';').map((c: string) => c.trim()).filter(Boolean)
        : Array.isArray(s.categories) ? s.categories : [];
      setSelectedCategories(cats);
    } else {
      setForm({
        titleEn: '',
        titleTe: '',
        pastor: '',
        date: getTodayStr(),
        ref: '',
        duration: '45 mins',
        youtubeId: '',
        audioUrl: '',
        thumbnailUrl: '',
        description: '',
        notesUrl: '',
        notesFileName: '',
        notesText: '',
        status: 'Published',
        notifyMembers: true,
        autoSend: false,
      });
      setSelectedCategories([]);
    }
    setView('edit');
  };

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleAddCategory = async () => {
    const trimmed = newCatInput.trim();
    if (!trimmed || !churchId) return;
    const updated = Array.from(new Set([...categories, trimmed]));
    setCategories(updated);
    setSelectedCategories((prev) => Array.from(new Set([...prev, trimmed])));
    try {
      await setDoc(doc(db, 'churches', churchId, 'settings', 'sermonCategories'), { categories: updated }, { merge: true });
    } catch (err) {
      console.warn('Could not persist sermon category:', err);
    }
    setNewCatInput('');
    setShowNewCatModal(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'thumbnail' | 'audio' | 'notes') => {
    const file = e.target.files?.[0];
    if (!file || !churchId) return;
    setUploadingField(field);
    try {
      const folder = field === 'thumbnail' ? 'thumbnails' : field === 'audio' ? 'audio' : 'notes';
      const storageRef = ref(storage, `churches/${churchId}/sermons/${folder}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      if (field === 'thumbnail') setForm((prev) => ({ ...prev, thumbnailUrl: url }));
      else if (field === 'audio') setForm((prev) => ({ ...prev, audioUrl: url }));
      else setForm((prev) => ({ ...prev, notesUrl: url, notesFileName: file.name }));
      setMessage({ text: `${field} uploaded successfully!`, type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: `Failed to upload ${field}.`, type: 'error' });
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (overrideStatus?: string) => {
    if (!churchId) return;
    if (!form.titleEn.trim()) {
      setMessage({ text: 'Sermon Title (English) is required.', type: 'error' });
      return;
    }
    setSaving(true);
    setMessage(null);
    const finalStatus = overrideStatus || form.status;
    try {
      const payload = {
        title: form.titleEn.trim(),
        titleTelugu: form.titleTe.trim(),
        pastor: form.pastor.trim(),
        date: form.date,
        scripture: form.ref.trim(),
        duration: form.duration.trim(),
        youtubeId: extractYoutubeId(form.youtubeId),
        audioUrl: form.audioUrl.trim(),
        thumbnailUrl: form.thumbnailUrl.trim(),
        imageUrl: form.thumbnailUrl.trim(),
        description: form.description.trim(),
        categories: selectedCategories.join(';'),
        notesUrl: form.notesUrl.trim(),
        notesFileName: form.notesFileName.trim(),
        notesText: form.notesText.trim(),
        status: finalStatus,
        notifyMembers: form.notifyMembers,
        autoSend: form.autoSend,
        updatedAt: new Date().toISOString(),
      };
      const id = editingSermon?.id || `SRM-${Date.now()}`;
      await setDoc(doc(db, 'churches', churchId, 'sermons', id), payload, { merge: true });
      setMessage({ text: `Sermon saved as ${finalStatus}!`, type: 'success' });
      await fetchData();
      setView('list');
    } catch (err: any) {
      console.error(err);
      setMessage({ text: err.message || 'Failed to save sermon.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || !churchId) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'sermons', deleteTarget.id));
      setSermons((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setMessage({ text: 'Sermon deleted successfully.', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to delete sermon.', type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  };

  const stats = useMemo(
    () => ({
      published: sermons.filter((s) => s.status === 'Published' || !s.status).length,
      scheduled: sermons.filter((s) => s.status === 'Scheduled').length,
      drafts: sermons.filter((s) => s.status === 'Draft').length,
      series: categories.length,
    }),
    [sermons, categories]
  );

  const filteredSermons = useMemo(() => {
    return sermons.filter((s) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${s.title || ''} ${s.titleTelugu || ''} ${s.pastor || ''} ${s.scripture || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filter === 'All') return true;
      if (filter === 'Published') return s.status === 'Published' || !s.status;
      if (filter === 'Scheduled') return s.status === 'Scheduled';
      if (filter === 'Drafts') return s.status === 'Draft';
      return typeof s.categories === 'string' && s.categories.split(';').includes(filter);
    });
  }, [sermons, filter, searchQuery]);

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      {/* Mobile-matching Hero */}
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
                {view === 'edit' ? (editingSermon ? 'Edit Sermon' : 'New Sermon') : 'Sermons'}
              </h1>
              <p className="text-xs text-[#aac4e8]">
                {sermons.length} total · {stats.series} series
              </p>
            </div>
          </div>
          {view === 'list' && (
            <button
              onClick={() => openEditor(null)}
              className="px-4 py-2 rounded-xl text-sm font-extrabold bg-[#FCD34D] text-[#1a2d5a] hover:bg-[#fbbf24] flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              New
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
            <button onClick={() => setMessage(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {view === 'list' ? (
          <div className="space-y-5">
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Published', value: stats.published, color: '#2E6B4F', key: 'Published' },
                { label: 'Scheduled', value: stats.scheduled, color: '#1E3A8A', key: 'Scheduled' },
                { label: 'Drafts', value: stats.drafts, color: '#92400E', key: 'Drafts' },
                { label: 'Series', value: stats.series, color: '#581C87', key: 'All' },
              ].map((st) => (
                <button
                  key={st.label}
                  onClick={() => setFilter(filter === st.key ? 'All' : st.key)}
                  className={`bg-white rounded-2xl p-4 border text-left shadow-sm hover:shadow-md transition-all ${
                    filter === st.key && st.key !== 'All' ? 'border-[#1a2d5a] ring-2 ring-[#1a2d5a]/15' : 'border-[#DED0AC]'
                  }`}
                >
                  <div className="text-2xl font-extrabold" style={{ color: st.color }}>{st.value}</div>
                  <div className="text-xs font-bold text-[#6B7593] uppercase tracking-wider">{st.label}</div>
                </button>
              ))}
            </div>

            {/* Search & Category Filter */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6B7593] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search sermons by title, pastor, scripture..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm text-[#1a2d5a]"
                />
              </div>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm font-bold text-[#1a2d5a]"
              >
                <option value="All">All Series</option>
                <option value="Published">Published</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Drafts">Drafts</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {loading ? (
              <div className="py-16 flex justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
              </div>
            ) : filteredSermons.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
                No sermons found.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {filteredSermons.map((sermon) => {
                  const yId = extractYoutubeId(sermon.youtubeId || '');
                  const thumb = sermon.thumbnailUrl || sermon.imageUrl || (yId && yId.length === 11 ? `https://img.youtube.com/vi/${yId}/hqdefault.jpg` : null);
                  const ytUrl = yId ? (yId.includes('http') ? yId : `https://www.youtube.com/watch?v=${yId}`) : sermon.audioUrl || null;
                  const status = sermon.status || 'Published';

                  return (
                    <div key={sermon.id} className="bg-white rounded-2xl border border-[#DED0AC] p-3 sm:p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                      <a
                        href={ytUrl || '#'}
                        target={ytUrl ? '_blank' : undefined}
                        rel="noreferrer"
                        className="relative w-full sm:w-36 aspect-video rounded-xl bg-[#1a2d5a] overflow-hidden flex items-center justify-center flex-shrink-0"
                      >
                        {thumb && <img src={thumb} alt={sermon.title} className="absolute inset-0 w-full h-full object-cover" />}
                        <div className="relative z-10 w-9 h-9 rounded-full bg-black/50 flex items-center justify-center">
                          <Play className="w-4 h-4 text-white fill-white" />
                        </div>
                      </a>

                      <div className="flex-1 min-w-0">
                        <h3 className="text-base font-extrabold text-[#1a2d5a] truncate">{sermon.title}</h3>
                        {sermon.titleTelugu && <p className="text-sm text-[#475569] truncate">{sermon.titleTelugu}</p>}
                        <p className="text-xs text-[#6B7593] font-semibold mt-0.5">
                          {sermon.pastor} · {sermon.date} {sermon.duration ? `· ${sermon.duration}` : ''}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          {typeof sermon.categories === 'string' &&
                            sermon.categories.split(';').filter(Boolean).map((cat: string) => (
                              <span key={cat} className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#E0E7FF] text-[#1E3A8A]">
                                {cat}
                              </span>
                            ))}
                          {sermon.youtubeId && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700">📺 YouTube</span>}
                          {sermon.audioUrl && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">🎙️ Audio</span>}
                          {sermon.notesUrl && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">📎 Notes</span>}
                          <span
                            className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                              status === 'Draft'
                                ? 'bg-amber-100 text-amber-800'
                                : status === 'Scheduled'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                      </div>

                      <div className="flex sm:flex-col gap-2 w-full sm:w-auto">
                        <button
                          onClick={() => openEditor(sermon)}
                          className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-[#F3EAD9] hover:bg-[#e7dac0] text-[#1a2d5a] text-xs font-extrabold flex items-center justify-center gap-1.5"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(sermon)}
                          className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-extrabold flex items-center justify-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Del
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ── SERMON EDITOR ── */
          <div className="bg-white rounded-2xl border border-[#DED0AC] shadow-sm p-5 sm:p-6 space-y-5 max-w-4xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5">Sermon Title (English) *</label>
                <input
                  type="text"
                  value={form.titleEn}
                  onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
                  placeholder="Enter sermon title"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5">Sermon Title (Telugu)</label>
                <input
                  type="text"
                  value={form.titleTe}
                  onChange={(e) => setForm({ ...form, titleTe: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
                  placeholder="తెలుగు శీర్షిక"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5">Pastor / Speaker</label>
                <input
                  type="text"
                  value={form.pastor}
                  onChange={(e) => setForm({ ...form, pastor: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5">Scripture Reference</label>
                <input
                  type="text"
                  value={form.ref}
                  onChange={(e) => setForm({ ...form, ref: e.target.value })}
                  placeholder="e.g. John 3:16"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5">Duration</label>
                <input
                  type="text"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  placeholder="45 mins"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
                />
              </div>
            </div>

            {/* Categories */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-extrabold text-[#1a2d5a] uppercase">Series / Categories</label>
                <button
                  onClick={() => setShowNewCatModal(true)}
                  className="text-xs font-bold text-[#1a2d5a] hover:text-[#A67C3D] flex items-center gap-1"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  Add Category
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const selected = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors flex items-center gap-1 ${
                        selected
                          ? 'bg-[#1a2d5a] text-white border-[#1a2d5a]'
                          : 'bg-[#FDFBF7] text-[#1a2d5a] border-[#DED0AC] hover:bg-[#F3EAD9]'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Media Uploads */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#DED0AC]">
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5 flex items-center gap-1">
                  <Film className="w-3.5 h-3.5 text-[#A67C3D]" /> YouTube URL / ID
                </label>
                <input
                  type="text"
                  value={form.youtubeId}
                  onChange={(e) => setForm({ ...form, youtubeId: e.target.value })}
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5 flex items-center gap-1">
                  <Mic2 className="w-3.5 h-3.5 text-[#A67C3D]" /> Audio URL / Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.audioUrl}
                    onChange={(e) => setForm({ ...form, audioUrl: e.target.value })}
                    placeholder="Audio URL"
                    className="flex-1 px-3 py-2 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
                  />
                  <label className="cursor-pointer px-3 py-2 rounded-xl bg-[#1a2d5a] text-white text-xs font-bold flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingField === 'audio' ? '...' : 'Audio'}
                    <input type="file" accept="audio/*" onChange={(e) => handleFileUpload(e, 'audio')} className="hidden" />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5">Thumbnail URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.thumbnailUrl}
                    onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                    placeholder="Thumbnail URL"
                    className="flex-1 px-3 py-2 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
                  />
                  <label className="cursor-pointer px-3 py-2 rounded-xl bg-[#1a2d5a] text-white text-xs font-bold flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingField === 'thumbnail' ? '...' : 'Image'}
                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'thumbnail')} className="hidden" />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5 flex items-center gap-1">
                  <Paperclip className="w-3.5 h-3.5 text-[#A67C3D]" /> Sermon Notes (PDF / Doc)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.notesFileName || form.notesUrl}
                    readOnly
                    placeholder="No file attached"
                    className="flex-1 px-3 py-2 rounded-xl border border-[#DED0AC] bg-slate-50 text-sm text-[#1a2d5a]"
                  />
                  <label className="cursor-pointer px-3 py-2 rounded-xl bg-[#1a2d5a] text-white text-xs font-bold flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingField === 'notes' ? '...' : 'Upload'}
                    <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={(e) => handleFileUpload(e, 'notes')} className="hidden" />
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5">Sermon Notes Text</label>
              <textarea
                rows={4}
                value={form.notesText}
                onChange={(e) => setForm({ ...form, notesText: e.target.value })}
                placeholder="Optional sermon outline or key points..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm text-[#1a2d5a]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <label className="flex items-center gap-2 text-sm font-bold text-[#1a2d5a]">
                <input
                  type="checkbox"
                  checked={form.notifyMembers}
                  onChange={(e) => setForm({ ...form, notifyMembers: e.target.checked })}
                  className="w-4 h-4 accent-[#1a2d5a]"
                />
                Notify Members
              </label>
              <label className="flex items-center gap-2 text-sm font-bold text-[#1a2d5a]">
                <input
                  type="checkbox"
                  checked={form.autoSend}
                  onChange={(e) => setForm({ ...form, autoSend: e.target.checked })}
                  className="w-4 h-4 accent-[#1a2d5a]"
                />
                Auto Send Notification
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#DED0AC]">
              <button
                onClick={() => handleSave('Published')}
                disabled={saving}
                className="px-6 py-3 rounded-xl bg-[#1a2d5a] hover:bg-[#142347] text-white text-sm font-extrabold flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Publish Sermon'}
              </button>
              <button
                onClick={() => handleSave('Scheduled')}
                disabled={saving}
                className="px-5 py-3 rounded-xl bg-blue-100 text-blue-800 text-sm font-bold"
              >
                Schedule
              </button>
              <button
                onClick={() => handleSave('Draft')}
                disabled={saving}
                className="px-5 py-3 rounded-xl bg-amber-100 text-amber-800 text-sm font-bold"
              >
                Save Draft
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Category Modal */}
      {showNewCatModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#1a2d5a]">Add Category</h3>
              <button onClick={() => setShowNewCatModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input
              type="text"
              placeholder="e.g. Easter Revival"
              value={newCatInput}
              onChange={(e) => setNewCatInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm mb-4"
            />
            <button
              onClick={handleAddCategory}
              className="w-full py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-bold"
            >
              Save Category
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Sermon?</h3>
            <p className="text-sm text-slate-600 mb-5">
              Delete <strong>{deleteTarget.title}</strong> permanently?
            </p>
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

export default function AdminSermonsPage() {
  return (
    <Suspense fallback={<div className="min-h-full bg-[#F4F0EA] p-10 text-center font-bold text-[#1a2d5a]">Loading Sermons...</div>}>
      <AdminSermonsInner />
    </Suspense>
  );
}
