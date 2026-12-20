import React from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import KohraLogo from './KohraLogo'

const BULLETS = [
  'Re-sequence 8–12 stops around <200 m visibility hours',
  'Generate calm rider briefs in English, Tamil, and Hindi',
  'Replay routes in the Time Machine and Fleet Dispatch',
]

export default function AuthSplitShell({ children }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg)] text-[var(--text)]">
      {/* Left Navy Panel */}
      <aside className="lg:col-span-5 bg-[#1B274A] text-[#F6EEDD] p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#F38C2B]/15 blur-3xl"
        />
        <div className="relative z-10 space-y-8">
          <Link to="/" aria-label="Kohra Run Home" className="inline-block">
            <KohraLogo variant="dark" size="lg" />
          </Link>

          <div className="space-y-4">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Plan every winter morning with confidence.
            </h1>
            <ul className="space-y-3 text-sm text-[#E7D7BA]">
              {BULLETS.map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#F38C2B] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Custom Winter Rider SVG Illustration */}
        <div className="relative z-10 pt-8 hidden sm:block" aria-hidden="true">
          <svg viewBox="0 0 360 120" className="w-full max-w-sm h-28">
            <path d="M10 92 Q 90 78, 180 90 T 350 86" fill="none" stroke="#E7D7BA" strokeWidth="2" opacity="0.35" strokeDasharray="6 6" />
            <path d="M10 105 Q 110 95, 210 104 T 350 100" fill="none" stroke="#E7D7BA" strokeWidth="2" opacity="0.2" />
            <circle cx="75" cy="86" r="14" fill="none" stroke="#F38C2B" strokeWidth="3" />
            <circle cx="145" cy="86" r="14" fill="none" stroke="#F38C2B" strokeWidth="3" />
            <path d="M75 86 L102 64 L132 64 L145 86 M102 64 L96 52 H112" fill="none" stroke="#F6EEDD" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="118" cy="46" r="7" fill="#F38C2B" />
            <path d="M162 80 L220 72 L220 92 Z" fill="rgba(243,140,43,0.18)" />
          </svg>
          <p className="text-[11px] text-[#E7D7BA]/70 mt-1">
            Simulated winter delivery dispatch &middot; Local mode enabled
          </p>
        </div>
      </aside>

      {/* Right White Form Panel */}
      <main className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12 bg-[var(--bg)]">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}
