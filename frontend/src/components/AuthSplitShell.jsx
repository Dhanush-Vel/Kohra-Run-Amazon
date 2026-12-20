import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react'
import KohraLogo from './KohraLogo'

const BULLETS = [
  'Re-sequence 8–12 stops around <200 m visibility hours',
  'Generate calm rider briefs in English, Tamil, and Hindi',
  'Replay routes in the Time Machine and Fleet Dispatch',
]

export default function AuthSplitShell({ children }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg)] text-[var(--text)]">
      {/* Mobile / Tablet Compact Top Banner (<1024px) */}
      <div className="lg:hidden bg-[#1B274A] text-[#F6EEDD] px-4 py-4 flex items-center justify-between gap-3">
        <Link to="/" aria-label="Kohra Run Home">
          <KohraLogo variant="dark" size="sm" />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#E7D7BA] min-h-[38px]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Home
        </Link>
      </div>

      {/* Desktop Left Navy Panel (>=1024px) */}
      <aside className="hidden lg:flex lg:col-span-5 bg-[#1B274A] text-[#F6EEDD] p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#F38C2B]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-[#E7D7BA]/10 blur-3xl"
        />

        {/* Top: Logo + Back link */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <Link to="/" aria-label="Kohra Run Home" className="inline-block">
            <KohraLogo variant="dark" size="lg" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#E7D7BA] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Home
          </Link>
        </div>

        {/* Middle: Headline + Glass Feature Card + 3 -> 0 Metric */}
        <div className="relative z-10 space-y-6 my-auto py-8">
          <h1 className="font-display text-3xl xl:text-4xl font-extrabold text-white leading-[1.08] tracking-tight">
            Plan every winter morning with{' '}
            <em className="font-serif italic font-normal text-[#F38C2B]">confidence.</em>
          </h1>

          <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3 backdrop-blur-sm">
            <ul className="space-y-3 text-sm text-[#E7D7BA]">
              {BULLETS.map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#F38C2B] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 text-[#E7D7BA] font-medium">
              <ShieldCheck className="w-4 h-4 text-[#F38C2B]" /> Chennai 06:00 demo
            </span>
            <span className="font-display font-bold text-white">
              3 in danger &rarr; <span className="text-[#F38C2B]">0</span>
            </span>
          </div>
        </div>

        {/* Bottom: Winter Rider SVG */}
        <div className="relative z-10 pt-2" aria-hidden="true">
          <svg viewBox="0 0 360 96" className="w-full max-w-sm h-20">
            <path
              d="M10 74 Q 90 60, 180 72 T 350 68"
              fill="none"
              stroke="#E7D7BA"
              strokeWidth="2"
              opacity="0.35"
              strokeDasharray="6 6"
            />
            <circle cx="75" cy="68" r="13" fill="none" stroke="#F38C2B" strokeWidth="3" />
            <circle cx="145" cy="68" r="13" fill="none" stroke="#F38C2B" strokeWidth="3" />
            <path
              d="M75 68 L102 46 L132 46 L145 68 M102 46 L96 34 H112"
              fill="none"
              stroke="#F6EEDD"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="118" cy="28" r="6.5" fill="#F38C2B" />
            <path d="M162 62 L220 54 L220 74 Z" fill="rgba(243,140,43,0.18)" />
          </svg>
          <p className="text-[11px] text-[#E7D7BA]/70 mt-1">
            Simulated winter delivery dispatch &middot; Local mode enabled
          </p>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="lg:col-span-7 aurora-bg flex items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-[460px]">{children}</div>
      </main>
    </div>
  )
}
