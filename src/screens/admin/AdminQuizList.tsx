"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, Plus, Award, Trash2, X, Save } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

export default function AdminQuizListPage() {
  const { churchId } = useApp();
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'Old Testament',
    difficulty: 'Medium',
    reference: '',
    question: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    status: 'Published',
  });

  useEffect(() => {
    if (churchId) fetchQuizzes();
  }, [churchId]);

  const fetchQuizzes = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'bibleQuizzes'));
      setQuizzes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId || !form.title.trim()) return;
    setSaving(true);
    try {
      const newRef = doc(collection(db, 'churches', churchId, 'bibleQuizzes'));
      const payload = {
        id: newRef.id,
        title: form.title.trim(),
        category: form.category,
        difficulty: form.difficulty,
        reference: form.reference.trim(),
        questions: form.question.trim()
          ? [{ question: form.question.trim(), options: form.options, correctIndex: form.correctIndex }]
          : [],
        status: form.status,
        createdAt: new Date().toISOString(),
      };
      await setDoc(newRef, payload);
      setQuizzes((prev) => [payload, ...prev]);
      setShowModal(false);
      setForm({ title: '', category: 'Old Testament', difficulty: 'Medium', reference: '', question: '', options: ['', '', '', ''], correctIndex: 0, status: 'Published' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!churchId || !window.confirm('Delete this quiz?')) return;
    await deleteDoc(doc(db, 'churches', churchId, 'bibleQuizzes', id));
    setQuizzes((prev) => prev.filter((q) => q.id !== id));
  };

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white"><ChevronLeft className="w-5 h-5 mr-0.5" /> Back</Link>
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Bible Quiz</h1>
              <p className="text-xs text-[#aac4e8]">{quizzes.length} quiz(zes)</p>
            </div>
          </div>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] text-sm font-extrabold flex items-center gap-1.5"><Plus className="w-4 h-4" /> New Quiz</button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6">
        {loading ? (
          <div className="py-16 flex justify-center"><div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" /></div>
        ) : quizzes.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold"><Award className="w-10 h-10 text-[#1E3A8A] mx-auto mb-2" />No Bible quizzes yet.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {quizzes.map((q) => (
              <div key={q.id} className="bg-white rounded-2xl border border-[#DED0AC] p-5 shadow-sm flex flex-col">
                <div className="flex justify-between items-start gap-2 mb-2">
                  <div>
                    <h3 className="text-base font-extrabold text-[#1a2d5a]">{q.title}</h3>
                    <p className="text-xs font-bold text-[#A67C3D]">{q.category} · {q.difficulty}</p>
                  </div>
                  <button onClick={() => handleDelete(q.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="text-xs text-[#6B7593] mt-1">
                  {Array.isArray(q.questions) ? `${q.questions.length} question(s)` : '0 questions'}
                  {q.reference ? ` · ${q.reference}` : ''}
                </div>
                <span className="mt-3 self-start text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">{q.status || 'Published'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl my-8">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between"><h3 className="text-lg font-bold font-serif">Create Bible Quiz</h3><button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button></div>
            <form onSubmit={handleSave} className="p-6 space-y-3.5">
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Quiz Title *</label><input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Category</label><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm"><option>Old Testament</option><option>New Testament</option><option>Gospels</option><option>Psalms &amp; Proverbs</option><option>Youth</option></select></div>
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Difficulty</label><select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm"><option>Easy</option><option>Medium</option><option>Hard</option></select></div>
              </div>
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Bible Reference</label><input type="text" placeholder="e.g. Genesis 1" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">First Question (optional)</label><input type="text" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div className="grid grid-cols-2 gap-2">
                {form.options.map((opt, idx) => (
                  <input key={idx} placeholder={`Option ${idx + 1}`} value={opt} onChange={(e) => { const next = [...form.options]; next[idx] = e.target.value; setForm({ ...form, options: next }); }} className="px-3 py-2 rounded-xl border border-[#DED0AC] text-xs" />
                ))}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-1.5"><Save className="w-4 h-4" />{saving ? 'Saving...' : 'Save Quiz'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
