"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Plus,
  Search,
  Music,
  Edit2,
  Trash2,
  Save,
  X,
  Star,
  List,
  Sparkles,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, deleteDoc, setDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

const CATEGORIES = [
  'Stuthi Songs',
  'Aradhana Songs',
  'Offering Songs',
  'Christmas Songs',
  'Easter Songs',
  'Youth Songs',
  'Gospel Songs',
  'Marriage Songs',
  'Thanksgiving Songs',
  'Special Songs',
  'Other',
  'Theme Songs',
];

const KEYS = [
  'C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B',
  'Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'Abm', 'Am', 'Bbm', 'Bm',
];

const TEMPO_SUGGESTIONS = [
  { bpm: '68', label: '68 Slow' },
  { bpm: '75', label: '75 Worship' },
  { bpm: '85', label: '85 Ballad' },
  { bpm: '95', label: '95 Moderate' },
  { bpm: '100', label: '100 Praise' },
  { bpm: '110', label: '110 Medium' },
  { bpm: '120', label: '120 Upbeat' },
  { bpm: '128', label: '128 Fast' },
  { bpm: '140', label: '140 Joyful' },
];

const PRELUDE_SUGGESTIONS = [
  'Acoustic + Drum', 'Keys', 'Elec', 'Acoustic', 'Keys + Acoustic', 'Full Band', 'Pads', 'Drums Only', 'None',
];

const INTERLUDE_SUGGESTIONS = [
  'Keys + Elec (Alt)', 'Keys/ Elec Alt', 'Elec + Keys (Alt)', '(Elec + Keys)', 'Acoustic Solo', 'Elec Lead', 'Full Band Dynamics', 'None',
];

const NOTES_SUGGESTIONS = [
  "Celebrate God's power, strength, and salvation",
  'Prep for 2nd Coming',
  'God just wants our heart',
  'You washed us clean with your Blood',
  'Call to Worship & Praise',
  'Intimate Surrender & Holy Spirit',
  'Maintain purity and be Holy',
  'Giving our best to God (Offertory)',
];

export default function AdminSongsPage() {
  const { churchId } = useApp();
  const [songs, setSongs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [screenTab, setScreenTab] = useState<'list' | 'setlist' | 'theme' | 'churchOwn'>('list');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingSong, setEditingSong] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    titleEn: '',
    titleTe: '',
    category: 'Stuthi Songs',
    key: 'C',
    tempo: '100',
    prelude: '',
    interlude: '',
    notes: '',
    lyricsEn: '',
    lyricsTe: '',
    youtubeUrl: '',
    isThemeSong: false,
    isChurchOwn: false,
  });

  useEffect(() => {
    if (churchId) fetchSongs();
  }, [churchId]);

  const fetchSongs = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'worshipSongs'));
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      setSongs(data.sort((a: any, b: any) => (a.title || a.titleEn || '').localeCompare(b.title || b.titleEn || '')));
    } catch (err) {
      console.error('Error loading songs:', err);
    } finally {
      setLoading(false);
    }
  };

  const openEditor = (song: any) => {
    setEditingSong(song);
    setMessage(null);
    if (song) {
      setForm({
        titleEn: song.title || song.titleEn || '',
        titleTe: song.titleTelugu || song.titleTe || '',
        category: song.category || 'Stuthi Songs',
        key: song.key || 'C',
        tempo: song.tempo || '',
        prelude: song.prelude || '',
        interlude: song.interlude || '',
        notes: song.notes || '',
        lyricsEn: song.lyrics || song.lyricsEn || '',
        lyricsTe: song.lyricsTelugu || song.lyricsTe || '',
        youtubeUrl: song.youtubeUrl || '',
        isThemeSong: Boolean(song.isThemeSong || song.category === 'Theme Songs'),
        isChurchOwn: Boolean(song.isChurchOwn),
      });
    } else {
      setForm({
        titleEn: '',
        titleTe: '',
        category: screenTab === 'theme' ? 'Theme Songs' : 'Stuthi Songs',
        key: 'C',
        tempo: '100',
        prelude: '',
        interlude: '',
        notes: '',
        lyricsEn: '',
        lyricsTe: '',
        youtubeUrl: '',
        isThemeSong: screenTab === 'theme',
        isChurchOwn: screenTab === 'churchOwn',
      });
    }
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId) return;
    if (!form.titleEn.trim() && !form.titleTe.trim()) {
      setMessage({ text: 'Please enter a song title.', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.titleEn.trim(),
        titleTelugu: form.titleTe.trim(),
        category: form.isThemeSong ? 'Theme Songs' : form.category,
        key: form.key,
        tempo: form.tempo.trim(),
        prelude: form.prelude.trim(),
        interlude: form.interlude.trim(),
        notes: form.notes.trim(),
        lyrics: form.lyricsEn,
        lyricsTelugu: form.lyricsTe,
        youtubeUrl: form.youtubeUrl.trim(),
        isThemeSong: form.isThemeSong || form.category === 'Theme Songs',
        isChurchOwn: form.isChurchOwn,
        updatedAt: new Date().toISOString(),
      };
      if (editingSong?.id) {
        await setDoc(doc(db, 'churches', churchId, 'worshipSongs', editingSong.id), payload, { merge: true });
      } else {
        const newRef = doc(collection(db, 'churches', churchId, 'worshipSongs'));
        await setDoc(newRef, { ...payload, id: newRef.id, createdAt: new Date().toISOString() });
      }
      setMessage({ text: 'Song saved successfully!', type: 'success' });
      setShowModal(false);
      await fetchSongs();
    } catch (err: any) {
      console.error(err);
      setMessage({ text: err.message || 'Failed to save song.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || !churchId) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'worshipSongs', deleteTarget.id));
      setSongs((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setMessage({ text: 'Song deleted.', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to delete song.', type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  };

  const filteredSongs = useMemo(() => {
    return songs.filter((s) => {
      if (screenTab === 'theme' && !(s.isThemeSong || s.category === 'Theme Songs')) return false;
      if (screenTab === 'churchOwn' && !s.isChurchOwn) return false;
      if (selectedCategory !== 'All' && s.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${s.title || ''} ${s.titleTelugu || ''} ${s.category || ''} ${s.lyrics || ''} ${s.key || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [songs, screenTab, selectedCategory, searchQuery]);

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      {/* Mobile-matching Navy Hero Header */}
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
              <ChevronLeft className="w-5 h-5 mr-0.5" />
              Back
            </Link>
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Songs</h1>
              <p className="text-xs text-[#aac4e8]">{songs.length} total worship songs</p>
            </div>
          </div>
          <button
            onClick={() => openEditor(null)}
            className="px-4 py-2 rounded-xl text-sm font-extrabold bg-[#FCD34D] text-[#1a2d5a] hover:bg-[#fbbf24] flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Song
          </button>
        </div>

        {/* Exact Mobile Screen Tabs */}
        <div className="max-w-6xl mx-auto mt-4 flex flex-wrap gap-2">
          {[
            { key: 'list', label: 'All Songs', icon: List },
            { key: 'theme', label: 'Theme Songs', icon: Star },
            { key: 'churchOwn', label: 'Church Own', icon: Sparkles },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setScreenTab(t.key as any)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors ${
                screenTab === t.key ? 'bg-[#D8B369] text-[#1a2d5a]' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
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

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B7593] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search songs by title, Telugu title, key, lyrics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm text-[#1a2d5a]"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-[#DED0AC] bg-white text-sm font-bold text-[#1a2d5a]"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#1a2d5a] text-white border-[#1a2d5a]'
                  : 'bg-white text-[#1a2d5a] border-[#DED0AC] hover:bg-[#F3EAD9]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
          </div>
        ) : filteredSongs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
            <Music className="w-10 h-10 text-[#A67C3D] mx-auto mb-2" />
            No songs found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSongs.map((song) => (
              <div
                key={song.id}
                className="bg-white rounded-2xl border border-[#DED0AC] p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-[#1a2d5a] truncate">
                        {song.title || song.titleEn}
                      </h3>
                      {(song.titleTelugu || song.titleTe) && (
                        <p className="text-sm text-[#475569] truncate">
                          {song.titleTelugu || song.titleTe}
                        </p>
                      )}
                    </div>
                    {song.key && (
                      <span className="px-2.5 py-1 rounded-lg bg-[#1a2d5a] text-[#FCD34D] text-xs font-extrabold flex-shrink-0">
                        {song.key}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px] font-bold mb-3">
                    {song.category && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F3EAD9] text-[#1a2d5a]">
                        {song.category}
                      </span>
                    )}
                    {song.tempo && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                        {song.tempo} BPM
                      </span>
                    )}
                    {song.isThemeSong && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        ★ Theme Song
                      </span>
                    )}
                    {song.isChurchOwn && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        Church Own
                      </span>
                    )}
                  </div>

                  {(song.prelude || song.interlude) && (
                    <div className="text-xs text-[#6B7593] space-y-0.5 mb-3">
                      {song.prelude && <div><strong>Prelude:</strong> {song.prelude}</div>}
                      {song.interlude && <div><strong>Interlude:</strong> {song.interlude}</div>}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#DED0AC]/60 flex items-center justify-end gap-2">
                  <button
                    onClick={() => openEditor(song)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#F3EAD9] hover:bg-[#e7dac0] text-[#1a2d5a] text-xs font-extrabold flex items-center gap-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => setDeleteTarget(song)}
                    className="px-3.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-extrabold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Song Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden my-8">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold font-serif">
                {editingSong ? 'Edit Song' : 'Add Song'}
              </h2>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Song Title (English) *</label>
                  <input
                    type="text"
                    required
                    value={form.titleEn}
                    onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Song Title (Telugu)</label>
                  <input
                    type="text"
                    value={form.titleTe}
                    onChange={(e) => setForm({ ...form, titleTe: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm"
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Key</label>
                    <select
                      value={form.key}
                      onChange={(e) => setForm({ ...form, key: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] text-sm"
                    >
                      {KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Tempo (BPM)</label>
                    <input
                      type="text"
                      value={form.tempo}
                      onChange={(e) => setForm({ ...form, tempo: e.target.value })}
                      placeholder="100"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Tempo Quick Chips */}
              <div className="flex flex-wrap gap-1.5">
                {TEMPO_SUGGESTIONS.map((t) => (
                  <button
                    key={t.bpm}
                    type="button"
                    onClick={() => setForm({ ...form, tempo: t.bpm })}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                      form.tempo === t.bpm ? 'bg-[#1a2d5a] text-white border-[#1a2d5a]' : 'bg-[#FDFBF7] text-[#1a2d5a] border-[#DED0AC]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Prelude & Interlude */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Prelude</label>
                  <input
                    type="text"
                    value={form.prelude}
                    onChange={(e) => setForm({ ...form, prelude: e.target.value })}
                    placeholder="e.g. Keys + Acoustic"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm mb-1.5"
                  />
                  <div className="flex flex-wrap gap-1">
                    {PRELUDE_SUGGESTIONS.map((p) => (
                      <button key={p} type="button" onClick={() => setForm({ ...form, prelude: p })} className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F3EAD9] text-[#1a2d5a]">
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Interlude</label>
                  <input
                    type="text"
                    value={form.interlude}
                    onChange={(e) => setForm({ ...form, interlude: e.target.value })}
                    placeholder="e.g. Keys + Elec (Alt)"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm mb-1.5"
                  />
                  <div className="flex flex-wrap gap-1">
                    {INTERLUDE_SUGGESTIONS.map((i) => (
                      <button key={i} type="button" onClick={() => setForm({ ...form, interlude: i })} className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F3EAD9] text-[#1a2d5a]">
                        {i}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Notes</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm mb-1.5"
                />
                <div className="flex flex-wrap gap-1">
                  {NOTES_SUGGESTIONS.slice(0, 4).map((n) => (
                    <button key={n} type="button" onClick={() => setForm({ ...form, notes: n })} className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F3EAD9] text-[#1a2d5a]">
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">YouTube URL</label>
                <input
                  type="text"
                  value={form.youtubeUrl}
                  onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Lyrics (English)</label>
                  <textarea
                    rows={5}
                    value={form.lyricsEn}
                    onChange={(e) => setForm({ ...form, lyricsEn: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Lyrics (Telugu)</label>
                  <textarea
                    rows={5}
                    value={form.lyricsTe}
                    onChange={(e) => setForm({ ...form, lyricsTe: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 text-sm font-bold text-[#1a2d5a]">
                  <input type="checkbox" checked={form.isThemeSong} onChange={(e) => setForm({ ...form, isThemeSong: e.target.checked })} className="w-4 h-4 accent-[#1a2d5a]" />
                  Theme Song
                </label>
                <label className="flex items-center gap-2 text-sm font-bold text-[#1a2d5a]">
                  <input type="checkbox" checked={form.isChurchOwn} onChange={(e) => setForm({ ...form, isChurchOwn: e.target.checked })} className="w-4 h-4 accent-[#1a2d5a]" />
                  Church Own Song
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#DED0AC]">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Song'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Song?</h3>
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
