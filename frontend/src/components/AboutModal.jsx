import React from 'react'
import { X, ExternalLink, ShieldAlert } from 'lucide-react'

export default function AboutModal({ open, onClose }) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-title"
    >
      <div className="glass-card max-w-lg w-full rounded-2xl p-6 space-y-4 shadow-2xl border border-white/15">
        <div className="flex items-center justify-between">
          <h2 id="about-title" className="font-display text-xl font-bold text-white">
            About Kohra Run
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 p-3.5 text-sm text-rose-100 flex gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
          <div>
            <strong>Disclaimers:</strong> This is a decision aid only, not a safety guarantee.
            Orders and routes are simulated. Kohra Run is not affiliated with Amazon.
          </div>
        </div>

        <div className="space-y-2 text-sm text-slate-300">
          <h3 className="font-semibold text-white">Architecture &amp; Stack</h3>
          <ul className="list-disc list-inside space-y-1 text-slate-300">
            <li><strong>AI Brief:</strong> Strands Agents SDK (AWS open source) with Bedrock / Ollama / deterministic template fallback</li>
            <li><strong>Cloud Design:</strong> AWS SAM (`template.yaml`), Lambda, API Gateway HTTP API, DynamoDB, EventBridge Scheduler + SNS</li>
            <li><strong>Weather:</strong> Open-Meteo hourly visibility &amp; temperature + Demo fog scenario overlay</li>
            <li><strong>Frontend:</strong> React, Vite, Tailwind CSS, CartoDB Dark Matter + Leaflet</li>
          </ul>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
          <a
            href="https://github.com/Dhanush-Vel/Kohra-Run-Amazon"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm font-semibold text-teal-300 hover:text-teal-200"
          >
            GitHub Repository <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="aurora-btn px-4 py-2 rounded-xl text-sm font-bold"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}
