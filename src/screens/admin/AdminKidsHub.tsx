"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, Plus, Baby, Users, BookOpen, Calendar, Trash2, X, Save } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

export default function AdminKidsHubPage() {
  const { churchId } = useApp();
  const [activeTab, setActiveTab] = useState<'classes' | 'children' | 'teachers' | 'curriculum'>('classes');
  const [classes, setClasses] = useState<any[]>([]);
  const [children, setChildren] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [curriculum, setCurriculum] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', ageGroup: '4–6 years', teacherName: '', room: '', schedule: 'Sunday 10:00 AM' });

  useEffect(() => {
    if (churchId) fetchAll();
  }, [churchId]);

  const fetchAll = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const [clSnap, chSnap, tSnap, cuSnap] = await Promise.all([
        getDocs(collection(db, 'churches', churchId, 'kidsClasses')).catch(() => null),
        getDocs(collection(db, 'churches', churchId, 'kidsProfiles')).catch(() => null),
        getDocs(collection(db, 'churches', churchId, 'kidsTeachers')).catch(() => null),
        getDocs(collection(db, 'churches', churchId, 'kidsCurriculum')).catch(() => null),
      ]);
      setClasses(clSnap ? clSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
      setChildren(chSnap ? chSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
      setTeachers(tSnap ? tSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
      setCurriculum(cuSnap ? cuSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
    } finally {
      setLoading(false);
    }
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId || !form.name.trim()) return;
    setSaving(true);
    try {
      const newRef = doc(collection(db, 'churches', churchId, 'kidsClasses'));
      const payload = { ...form, id: newRef.id, name: form.name.trim(), createdAt: new Date().toISOString() };
      await setDoc(newRef, payload);
      setClasses((prev) => [payload, ...prev]);
      setForm({ name: '', ageGroup: '4–6 years', teacherName: '', room: '', schedule: 'Sunday 10:00 AM' });
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  const deleteClass = async (id: string) => {
    if (!churchId || !window.confirm('Delete this class?')) return;
    await deleteDoc(doc(db, 'churches', churchId, 'kidsClasses', id));
    setClasses((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white"><ChevronLeft className="w-5 h-5 mr-0.5" /> Back</Link>
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Kids Ministry</h1>
              <p className="text-xs text-[#aac4e8]">{classes.length} classes · {children.length} children · {teachers.length} teachers</p>
            </div>
          </div>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] text-sm font-extrabold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add Class</button>
        </div>

        <div className="max-w-6xl mx-auto mt-4 flex flex-wrap gap-2">
          {[
            { key: 'classes', label: 'Classes', icon: Baby },
            { key: 'children', label: 'Child Profiles', icon: Users },
            { key: 'teachers', label: 'Teachers', icon: Calendar },
            { key: 'curriculum', label: 'Curriculum', icon: BookOpen },
          ].map((t) => (
            <button key={t.key} onClick={() => setActiveTab(t.key as any)} className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${activeTab === t.key ? 'bg-[#D8B369] text-[#1a2d5a]' : 'bg-white/10 text-white hover:bg-white/20'}`}>
              <t.icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6">
        {loading ? (
          <div className="py-16 flex justify-center"><div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" /></div>
        ) : activeTab === 'classes' ? (
          classes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold"><Baby className="w-10 h-10 text-[#047857] mx-auto mb-2" />No Kids Ministry classes yet.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {classes.map((c) => (
                <div key={c.id} className="bg-white rounded-2xl border border-[#DED0AC] p-5 shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <div><h3 className="text-base font-extrabold text-[#1a2d5a]">{c.name}</h3><p className="text-xs font-bold text-[#047857]">{c.ageGroup}</p></div>
                    <button onClick={() => deleteClass(c.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    {c.teacherName && <div><strong>Teacher:</strong> {c.teacherName}</div>}
                    {c.room && <div><strong>Room:</strong> {c.room}</div>}
                    <div><strong>Schedule:</strong> {c.schedule}</div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-6 space-y-2">
            {((activeTab === 'children' ? children : activeTab === 'teachers' ? teachers : curriculum) as any[]).length === 0 ? (
              <p className="text-sm text-[#6B7593]">No {activeTab} records yet.</p>
            ) : (
              ((activeTab === 'children' ? children : activeTab === 'teachers' ? teachers : curriculum) as any[]).map((item) => (
                <div key={item.id} className="p-3 rounded-xl bg-[#FDFBF7] border border-[#DED0AC] text-sm flex justify-between items-center">
                  <span className="font-bold text-[#1a2d5a]">{item.name || item.title || item.childName || item.id}</span>
                  <span className="text-xs text-[#6B7593]">{item.ageGroup || item.role || item.date || ''}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between"><h3 className="text-lg font-bold font-serif">Add Kids Class</h3><button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button></div>
            <form onSubmit={handleAddClass} className="p-6 space-y-3.5">
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Class Name *</label><input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Age Group</label><input type="text" value={form.ageGroup} onChange={(e) => setForm({ ...form, ageGroup: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Room</label><input type="text" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              </div>
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Teacher Name</label><input type="text" value={form.teacherName} onChange={(e) => setForm({ ...form, teacherName: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Schedule</label><input type="text" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-1.5"><Save className="w-4 h-4" />{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
