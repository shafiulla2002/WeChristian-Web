"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Plus,
  Image as ImageIcon,
  Trash2,
  Upload,
  X,
  Save,
  FolderOpen,
  Calendar,
} from 'lucide-react';
import { db, storage } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useApp } from '@/context/AppContext';

export default function AdminGalleryDashboardPage() {
  const { churchId } = useApp();
  const [albums, setAlbums] = useState<any[]>([]);
  const [selectedAlbum, setSelectedAlbum] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    eventDate: new Date().toISOString().split('T')[0],
    coverUrl: '',
  });

  useEffect(() => {
    if (churchId) fetchAlbums();
  }, [churchId]);

  const fetchAlbums = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'galleryAlbums'));
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      setAlbums(data.sort((a, b) => String(b.eventDate || b.createdAt || '').localeCompare(String(a.eventDate || a.createdAt || ''))));
    } catch (err) {
      console.error('Error loading albums:', err);
    } finally {
      setLoading(false);
    }
  };

  const openAlbum = async (album: any) => {
    if (!churchId) return;
    setSelectedAlbum(album);
    setLoadingPhotos(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'galleryAlbums', album.id, 'photos'));
      setPhotos(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error(err);
      setPhotos([]);
    } finally {
      setLoadingPhotos(false);
    }
  };

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId || !form.title.trim()) return;
    setSaving(true);
    try {
      const newRef = doc(collection(db, 'churches', churchId, 'galleryAlbums'));
      const payload = {
        id: newRef.id,
        title: form.title.trim(),
        description: form.description.trim(),
        eventDate: form.eventDate,
        coverUrl: form.coverUrl.trim(),
        photoCount: 0,
        createdAt: new Date().toISOString(),
      };
      await setDoc(newRef, payload);
      setAlbums((prev) => [payload, ...prev]);
      setForm({ title: '', description: '', eventDate: new Date().toISOString().split('T')[0], coverUrl: '' });
      setShowCreateModal(false);
      setMessage({ text: 'Album created!', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to create album.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length || !churchId || !selectedAlbum) return;
    setUploading(true);
    try {
      const added: any[] = [];
      for (const file of Array.from(files)) {
        const storageRef = ref(storage, `churches/${churchId}/gallery/${selectedAlbum.id}/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        const url = await getDownloadURL(storageRef);
        const pRef = doc(collection(db, 'churches', churchId, 'galleryAlbums', selectedAlbum.id, 'photos'));
        const pData = { id: pRef.id, url, fileName: file.name, createdAt: new Date().toISOString() };
        await setDoc(pRef, pData);
        added.push(pData);
      }
      const nextPhotos = [...added, ...photos];
      setPhotos(nextPhotos);
      const patch: any = { photoCount: nextPhotos.length };
      if (!selectedAlbum.coverUrl && added[0]?.url) patch.coverUrl = added[0].url;
      await setDoc(doc(db, 'churches', churchId, 'galleryAlbums', selectedAlbum.id), patch, { merge: true });
      setSelectedAlbum({ ...selectedAlbum, ...patch });
      setAlbums((prev) => prev.map((a) => (a.id === selectedAlbum.id ? { ...a, ...patch } : a)));
      setMessage({ text: `Uploaded ${added.length} photo(s)!`, type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to upload photos.', type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const deleteAlbum = async (album: any) => {
    if (!churchId || !window.confirm(`Delete album "${album.title}"?`)) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'galleryAlbums', album.id));
      setAlbums((prev) => prev.filter((a) => a.id !== album.id));
      if (selectedAlbum?.id === album.id) setSelectedAlbum(null);
      setMessage({ text: 'Album deleted.', type: 'success' });
    } catch (err) {
      console.error(err);
    }
  };

  const deletePhoto = async (photo: any) => {
    if (!churchId || !selectedAlbum || !window.confirm('Delete this photo?')) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'galleryAlbums', selectedAlbum.id, 'photos', photo.id));
      const next = photos.filter((p) => p.id !== photo.id);
      setPhotos(next);
      await setDoc(doc(db, 'churches', churchId, 'galleryAlbums', selectedAlbum.id), { photoCount: next.length }, { merge: true });
      setAlbums((prev) => prev.map((a) => (a.id === selectedAlbum.id ? { ...a, photoCount: next.length } : a)));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {selectedAlbum ? (
              <button onClick={() => setSelectedAlbum(null)} className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
                <ChevronLeft className="w-5 h-5 mr-0.5" /> Back to Albums
              </button>
            ) : (
              <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white">
                <ChevronLeft className="w-5 h-5 mr-0.5" /> Back
              </Link>
            )}
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">
                {selectedAlbum ? selectedAlbum.title : 'Gallery'}
              </h1>
              <p className="text-xs text-[#aac4e8]">
                {selectedAlbum ? `${photos.length} photo(s)` : `${albums.length} album(s)`}
              </p>
            </div>
          </div>
          {selectedAlbum ? (
            <label className="cursor-pointer px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] text-sm font-extrabold flex items-center gap-1.5">
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Upload Photos'}
              <input type="file" accept="image/*" multiple onChange={handleUploadPhotos} className="hidden" disabled={uploading} />
            </label>
          ) : (
            <button onClick={() => setShowCreateModal(true)} className="px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] text-sm font-extrabold flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Create Album
            </button>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-5">
        {message && (
          <div className={`p-4 rounded-xl text-sm font-bold border flex items-center justify-between ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)} className="text-xs underline">Dismiss</button>
          </div>
        )}

        {!selectedAlbum ? (
          loading ? (
            <div className="py-16 flex justify-center"><div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" /></div>
          ) : albums.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
              <FolderOpen className="w-10 h-10 text-[#4F46E5] mx-auto mb-2" />
              No photo albums yet. Create your first album!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {albums.map((album) => (
                <div key={album.id} className="bg-white rounded-2xl border border-[#DED0AC] overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col">
                  <button onClick={() => openAlbum(album)} className="h-44 bg-[#1a2d5a] relative w-full text-left overflow-hidden">
                    {album.coverUrl ? (
                      <img src={album.coverUrl} alt={album.title} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center"><ImageIcon className="w-12 h-12 text-white/30" /></div>
                    )}
                    <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                      {album.photoCount || 0} photos
                    </span>
                  </button>
                  <div className="p-4 flex items-start justify-between gap-2">
                    <button onClick={() => openAlbum(album)} className="text-left min-w-0">
                      <h3 className="text-base font-extrabold text-[#1a2d5a] truncate">{album.title}</h3>
                      {album.eventDate && (
                        <div className="text-xs text-[#6B7593] flex items-center gap-1 mt-0.5"><Calendar className="w-3 h-3" /> {album.eventDate}</div>
                      )}
                    </button>
                    <button onClick={() => deleteAlbum(album)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : loadingPhotos ? (
          <div className="py-16 flex justify-center"><div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" /></div>
        ) : photos.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
            No photos in this album yet. Click &quot;Upload Photos&quot; above.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {photos.map((photo) => (
              <div key={photo.id} className="group relative aspect-square rounded-2xl overflow-hidden bg-white border border-[#DED0AC] shadow-sm">
                <img src={photo.url} alt={photo.fileName || 'Photo'} className="w-full h-full object-cover" />
                <button
                  onClick={() => deletePhoto(photo)}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-opacity shadow"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold font-serif">Create Album</h3>
              <button onClick={() => setShowCreateModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateAlbum} className="p-6 space-y-3.5">
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Album Title *</label>
                <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Event Date</label>
                <input type="date" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Cover Image URL (Optional)</label>
                <input type="text" value={form.coverUrl} onChange={(e) => setForm({ ...form, coverUrl: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-1.5">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Create Album'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
