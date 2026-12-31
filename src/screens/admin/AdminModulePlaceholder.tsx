"use client";
import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Smartphone, Layers } from 'lucide-react';

interface AdminModulePlaceholderProps {
  title: string;
  phase: number;
  mobileSource: string;
  description: string;
}

export default function AdminModulePlaceholder({
  title,
  phase,
  mobileSource,
  description,
}: AdminModulePlaceholderProps) {
  return (
    <div className="min-h-full bg-[#F4F0EA] p-6 md:p-10">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/dashboard/admin"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#1a2d5a] hover:text-[#b45309] mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Admin Dashboard
        </Link>

        <div className="bg-white rounded-3xl border border-[#DED0AC] shadow-sm p-8 md:p-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fef3c7] border border-[#f59e0b]/30 text-[#b45309] text-xs font-extrabold uppercase tracking-wider mb-5">
            <Layers className="w-3.5 h-3.5" />
            Scheduled for Phase {phase}
          </div>

          <h1 className="text-3xl font-bold text-[#1a2d5a] font-serif mb-3">
            {title}
          </h1>
          <p className="text-[#475569] text-base leading-relaxed mb-6">
            {description}
          </p>

          <div className="bg-[#FDFBF7] border border-[#DED0AC] rounded-2xl p-4 flex items-start gap-3">
            <Smartphone className="w-5 h-5 text-[#1a2d5a] mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <div className="font-bold text-[#1a2d5a] mb-0.5">
                Mobile App Source Ready
              </div>
              <code className="text-xs text-[#6B7593] break-all">
                {mobileSource}
              </code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
