"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Sparkles, Copy, Check, BookOpen, Wand2 } from 'lucide-react';

export default function AISermonAssistantPage() {
  const [topic, setTopic] = useState('');
  const [scripture, setScripture] = useState('');
  const [audience, setAudience] = useState('Sunday Congregation');
  const [language, setLanguage] = useState('English');
  const [duration, setDuration] = useState('35 mins');
  const [outline, setOutline] = useState('');
  const [copied, setCopied] = useState(false);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    const refText = scripture.trim() || 'Romans 8:28';
    setOutline(
      `SERMON OUTLINE — ${topic.toUpperCase()}\n` +
      `Primary Scripture: ${refText}\n` +
      `Audience: ${audience} | Duration: ${duration} | Language: ${language}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
      `1. OPENING HOOK & INTRODUCTION (5 min)\n` +
      `   • Relatable real-life story introducing "${topic}"\n` +
      `   • Read ${refText} aloud with congregation\n\n` +
      `2. BIBLICAL CONTEXT & OBSERVATION (8 min)\n` +
      `   • Historical background of ${refText}\n` +
      `   • Key promise or principle revealed by God\n\n` +
      `3. THREE CORE POINTS (15 min)\n` +
      `   • Point 1: Understanding God's Heart in ${topic}\n` +
      `   • Point 2: Overcoming Daily Obstacles Through Faith\n` +
      `   • Point 3: Walking in Practical Obedience This Week\n\n` +
      `4. APPLICATION & CALL TO ACTION (5 min)\n` +
      `   • One reflection question for small groups / Care Cells\n` +
      `   • Personal challenge for the week ahead\n\n` +
      `5. CLOSING PRAYER & BENEDICTION (2 min)\n` +
      `   • Invite the congregation to commit their week to the Lord.`
    );
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(outline);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-full bg-[#F4F0EA]">
      <div className="bg-[#3A2A6B] text-white px-4 sm:px-8 py-5 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <Link href="/dashboard/admin" className="flex items-center text-sm font-semibold text-white/90 hover:text-white"><ChevronLeft className="w-5 h-5 mr-0.5" /> Back</Link>
          <span className="text-white/30 text-2xl font-light">|</span>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-serif flex items-center gap-2"><Sparkles className="w-5 h-5 text-[#FCD34D]" /> AI Sermon Assistant</h1>
            <p className="text-xs text-purple-200">Build structured sermon outlines, points, and prayer calls</p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleGenerate} className="bg-white rounded-2xl border border-[#DED0AC] p-6 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Sermon Topic / Title *</label>
            <input type="text" required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Walking in God's Peace" className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm" />
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1 flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> Primary Scripture</label>
            <input type="text" value={scripture} onChange={(e) => setScripture(e.target.value)} placeholder="e.g. Philippians 4:6-7" className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Audience</label>
              <select value={audience} onChange={(e) => setAudience(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] text-sm">
                <option>Sunday Congregation</option>
                <option>Youth Meeting</option>
                <option>Women&apos;s Ministry</option>
                <option>Bible Study</option>
                <option>Revival Meeting</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Language</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-[#DED0AC] text-sm">
                <option>English</option>
                <option>Telugu</option>
                <option>Bilingual (English + Telugu)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#1a2d5a] uppercase mb-1">Duration</label>
            <input type="text" value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED0AC] text-sm" />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-[#3A2A6B] hover:bg-[#2d2054] text-white text-sm font-extrabold flex items-center justify-center gap-2">
            <Wand2 className="w-4 h-4 text-[#FCD34D]" /> Generate Sermon Outline
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-[#DED0AC] p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-[#1a2d5a] uppercase tracking-wider">Generated Outline</h3>
            {outline && (
              <button onClick={handleCopy} className="text-xs font-bold text-[#3A2A6B] flex items-center gap-1 bg-purple-50 px-3 py-1 rounded-lg">
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
          {outline ? (
            <pre className="flex-1 whitespace-pre-wrap text-xs sm:text-sm text-slate-800 bg-[#FDFBF7] border border-[#DED0AC] rounded-xl p-4 font-sans leading-relaxed">
              {outline}
            </pre>
          ) : (
            <div className="flex-1 flex items-center justify-center text-center text-sm text-[#6B7593] bg-[#FDFBF7] border border-dashed border-[#DED0AC] rounded-xl p-8">
              Enter a sermon topic and scripture to generate a structured outline.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
