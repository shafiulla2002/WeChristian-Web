"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, Plus, Headset, Phone, Mail, MessageCircle, Trash2, X, Save } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

export default function AdminSupportTeamPage() {
  const { churchId } = useApp();
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    name: '',
    role: 'Support Coordinator',
    phone: '',
    whatsapp: '',
    email: '',
    availability: 'Mon–Sat, 9 AM – 6 PM',
  });

  useEffect(() => {
    if (churchId) fetchContacts();
  }, [churchId]);

  const fetchContacts = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'supportTeam'));
      setContacts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Error loading support team:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId || !form.name.trim()) return;
    setSaving(true);
    try {
      const newRef = doc(collection(db, 'churches', churchId, 'supportTeam'));
      const payload = { ...form, id: newRef.id, name: form.name.trim(), createdAt: new Date().toISOString() };
      await setDoc(newRef, payload);
      setContacts((prev) => [payload, ...prev]);
      setForm({ name: '', role: 'Support Coordinator', phone: '', whatsapp: '', email: '', availability: 'Mon–Sat, 9 AM – 6 PM' });
      setShowModal(false);
      setMessage({ text: 'Support contact added!', type: 'success' });
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to add contact.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!churchId || !window.confirm('Remove this support team contact?')) return;
    try {
      await deleteDoc(doc(db, 'churches', churchId, 'supportTeam', id));
      setContacts((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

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
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Support Team</h1>
              <p className="text-xs text-[#aac4e8]">{contacts.length} contact(s)</p>
            </div>
          </div>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] text-sm font-extrabold flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            Add Contact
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

        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" />
          </div>
        ) : contacts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold">
            <Headset className="w-10 h-10 text-[#0284C7] mx-auto mb-2" />
            No support contacts added yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {contacts.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl border border-[#DED0AC] p-5 shadow-sm flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[#1a2d5a]">{c.name}</h3>
                    <p className="text-xs font-bold text-[#0284C7]">{c.role}</p>
                  </div>
                  <button onClick={() => handleDelete(c.id)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-1.5 text-xs text-slate-600">
                  {c.phone && <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-[#1a2d5a]" /> {c.phone}</div>}
                  {c.whatsapp && <div className="flex items-center gap-1.5"><MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> {c.whatsapp}</div>}
                  {c.email && <div className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-[#1a2d5a]" /> {c.email}</div>}
                  {c.availability && <div className="text-[11px] text-[#6B7593] pt-1">{c.availability}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold font-serif">Add Support Contact</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3.5">
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Name *</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Role</label>
                <input type="text" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Phone</label>
                  <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">WhatsApp</label>
                  <input type="text" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Availability</label>
                <input type="text" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-1.5">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Contact'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
