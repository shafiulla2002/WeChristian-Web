"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, Plus, Briefcase, MapPin, Building2, Trash2, X, Save } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useApp } from '@/context/AppContext';

export default function AdminJobCircleDashboardPage() {
  const { churchId } = useApp();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    company: '',
    location: '',
    jobType: 'Full-Time',
    salary: '',
    contactEmail: '',
    description: '',
    status: 'Open',
  });

  useEffect(() => {
    if (churchId) fetchJobs();
  }, [churchId]);

  const fetchJobs = async () => {
    if (!churchId) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'churches', churchId, 'jobOpportunities'));
      setJobs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchId || !form.title.trim()) return;
    setSaving(true);
    try {
      const newRef = doc(collection(db, 'churches', churchId, 'jobOpportunities'));
      const payload = { ...form, id: newRef.id, title: form.title.trim(), createdAt: new Date().toISOString() };
      await setDoc(newRef, payload);
      setJobs((prev) => [payload, ...prev]);
      setForm({ title: '', company: '', location: '', jobType: 'Full-Time', salary: '', contactEmail: '', description: '', status: 'Open' });
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!churchId || !window.confirm('Delete this opportunity?')) return;
    await deleteDoc(doc(db, 'churches', churchId, 'jobOpportunities', id));
    setJobs((prev) => prev.filter((j) => j.id !== id));
  };

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="bg-[#1a2d5a] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white"><ChevronLeft className="w-5 h-5 mr-0.5" /> Back</Link>
            <span className="text-white/30 text-2xl font-light">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif">Job Circle</h1>
              <p className="text-xs text-[#aac4e8]">{jobs.length} opportunity listing(s)</p>
            </div>
          </div>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-xl bg-[#FCD34D] text-[#1a2d5a] text-sm font-extrabold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Post Opportunity</button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6">
        {loading ? (
          <div className="py-16 flex justify-center"><div className="animate-spin rounded-full h-10 w-10 border-4 border-[#DED0AC] border-t-[#1a2d5a]" /></div>
        ) : jobs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DED0AC] p-12 text-center text-[#6B7593] font-semibold"><Briefcase className="w-10 h-10 text-[#047857] mx-auto mb-2" />No Job Circle opportunities posted yet.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {jobs.map((job) => (
              <div key={job.id} className="bg-white rounded-2xl border border-[#DED0AC] p-5 shadow-sm flex flex-col">
                <div className="flex justify-between items-start gap-2 mb-2">
                  <div>
                    <h3 className="text-base font-extrabold text-[#1a2d5a]">{job.title}</h3>
                    <div className="text-xs font-bold text-[#047857] flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> {job.company || 'Company'}</div>
                  </div>
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">{job.status || 'Open'}</span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-[#6B7593] mb-2">
                  {job.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {job.location}</span>}
                  <span>{job.jobType}</span>
                  {job.salary && <span>{job.salary}</span>}
                </div>
                {job.description && <p className="text-sm text-slate-600 line-clamp-2 mb-3">{job.description}</p>}
                <div className="mt-auto pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
                  <span className="text-[#6B7593]">{job.contactEmail}</span>
                  <button onClick={() => handleDelete(job.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="bg-[#1a2d5a] text-white px-6 py-4 flex items-center justify-between"><h3 className="text-lg font-bold font-serif">Post Opportunity</h3><button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button></div>
            <form onSubmit={handleSave} className="p-6 space-y-3.5">
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Job Title *</label><input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Company</label><input type="text" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Location</label><input type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Job Type</label><select value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm"><option>Full-Time</option><option>Part-Time</option><option>Internship</option><option>Remote</option><option>Contract</option></select></div>
                <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Salary / Package</label><input type="text" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              </div>
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Contact Email / Phone</label><input type="text" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div><label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Description</label><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" /></div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#1a2d5a] text-white text-sm font-extrabold flex items-center gap-1.5"><Save className="w-4 h-4" />{saving ? 'Posting...' : 'Post'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
