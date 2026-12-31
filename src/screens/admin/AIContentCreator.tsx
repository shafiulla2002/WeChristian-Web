"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Wand2, Download } from 'lucide-react';

const BG_PRESETS = [
  { label: 'Royal Indigo', value: 'linear-gradient(135deg, #1a2d5a 0%, #3A2A6B 100%)' },
  { label: 'Golden Dusk', value: 'linear-gradient(135deg, #78350F 0%, #B45309 100%)' },
  { label: 'Emerald Faith', value: 'linear-gradient(135deg, #064E3B 0%, #0F766E 100%)' },
  { label: 'Ruby Grace', value: 'linear-gradient(135deg, #831843 0%, #9C4325 100%)' },
  { label: 'Midnight', value: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%)' },
];

export default function AIContentCreatorPage() {
  const [badge, setBadge] = useState('SUNDAY SERVICE');
  const [title, setTitle] = useState('Walking in Divine Peace');
  const [subtitle, setSubtitle] = useState('Philippians 4:6–7 · Pastor Message');
  const [bg, setBg] = useState(BG_PRESETS[0].value);
  const [aspect, setAspect] = useState<'16/9' | '1/1'>('16/9');

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="bg-[#3A2A6B] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white"><ChevronLeft className="w-5 h-5 mr-0.5" /> Back</Link>
          <span className="text-white/30 text-2xl font-light">|</span>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-serif flex items-center gap-2"><Wand2 className="w-5 h-5 text-[#FCD34D]" /> AI Thumbnail Creation</h1>
            <p className="text-xs text-purple-200">Design sermon, daily promise, and event graphics</p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DED0AC] p-6 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Top Badge</label>
            <input type="text" value={badge} onChange={(e) => setBadge(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Main Headline</label>
            <textarea rows={2} value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Subtitle / Scripture</label>
            <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-[#DED0AC] text-sm" />
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Format</label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setAspect('16/9')} className={`py-2 rounded-xl text-xs font-bold border ${aspect === '16/9' ? 'bg-[#1a2d5a] text-white border-[#1a2d5a]' : 'border-[#DED0AC] text-[#1a2d5a]'}`}>YouTube (16:9)</button>
              <button type="button" onClick={() => setAspect('1/1')} className={`py-2 rounded-xl text-xs font-bold border ${aspect === '1/1' ? 'bg-[#1a2d5a] text-white border-[#1a2d5a]' : 'border-[#DED0AC] text-[#1a2d5a]'}`}>Post / Square (1:1)</button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1.5">Theme Gradient</label>
            <div className="flex flex-wrap gap-2">
              {BG_PRESETS.map((p) => (
                <button key={p.label} type="button" title={p.label} onClick={() => setBg(p.value)} className={`w-9 h-9 rounded-xl border-2 ${bg === p.value ? 'border-[#1a2d5a] scale-110' : 'border-white shadow'}`} style={{ background: p.value }} />
              ))}
            </div>
          </div>
          <button onClick={() => window.print()} className="w-full py-2.5 rounded-xl bg-[#3A2A6B] text-white text-sm font-extrabold flex items-center justify-center gap-2">
            <Download className="w-4 h-4" /> Save / Print Thumbnail
          </button>
        </div>

        <div className="lg:col-span-7 flex items-center justify-center">
          <div
            className="w-full rounded-3xl shadow-2xl p-8 sm:p-12 flex flex-col items-center justify-center text-center text-white border border-white/20"
            style={{ background: bg, aspectRatio: aspect === '16/9' ? '16 / 9' : '1 / 1', maxWidth: aspect === '1/1' ? '440px' : '100%' }}
          >
            <span className="px-4 py-1 rounded-full bg-[#FCD34D] text-[#1a2d5a] text-xs font-extrabold uppercase tracking-widest mb-5">
              {badge}
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold font-serif leading-tight mb-4">
              {title}
            </h2>
            <div className="w-16 h-1 bg-[#FCD34D] rounded-full mb-4" />
            <p className="text-sm sm:text-base text-white/85 font-semibold tracking-wide">
              {subtitle}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
