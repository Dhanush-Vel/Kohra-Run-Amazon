import React, { useState } from 'react'
import { RotateCcw, Save } from 'lucide-react'
import { api } from '../api/client'
import { CITY_SAMPLES } from '../data/samples'
import { useToast } from '../context/ToastContext'

export default function SettingsPage() {
  const { pushToast } = useToast()
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem('kohra_prefs')
      return saved
        ? JSON.parse(saved)
        : {
            language: 'en',
            units: 'metric',
            defaultCity: 'Chennai',
            dangerCutoffM: 200,
            baseSpeedKmh: 25,
            palette: 'kohra',
            reducedMotion: false,
            demoFogDefault: true,
          }
    } catch {
      return {
        language: 'en',
        units: 'metric',
        defaultCity: 'Chennai',
        dangerCutoffM: 200,
        baseSpeedKmh: 25,
        palette: 'kohra',
        reducedMotion: false,
        demoFogDefault: true,
      }
    }
  })

  const save = () => {
    localStorage.setItem('kohra_prefs', JSON.stringify(prefs))
    document.documentElement.dataset.palette = prefs.palette || 'kohra'
    pushToast('Preferences saved locally', 'success')
  }

  const handleReset = async () => {
    await api.resetLocalData()
    localStorage.removeItem('kohra_last_plan')
    pushToast('Local SQLite plans, alerts & check-ins reset', 'info')
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
          Local Configuration
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Settings</h1>
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs text-slate-400">Default City</span>
            <select
              value={prefs.defaultCity}
              onChange={(e) => setPrefs({ ...prefs, defaultCity: e.target.value })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-white"
            >
              {Object.keys(CITY_SAMPLES).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-slate-400">Default Language</span>
            <select
              value={prefs.language}
              onChange={(e) => setPrefs({ ...prefs, language: e.target.value })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-white"
            >
              <option value="en">English</option>
              <option value="ta">Tamil</option>
              <option value="hi">Hindi</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-slate-400">Fog Danger Cutoff (meters)</span>
            <input
              type="number"
              value={prefs.dangerCutoffM}
              onChange={(e) => setPrefs({ ...prefs, dangerCutoffM: Number(e.target.value) })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-slate-400">Assumed Base Speed (km/h)</span>
            <input
              type="number"
              value={prefs.baseSpeedKmh}
              onChange={(e) => setPrefs({ ...prefs, baseSpeedKmh: Number(e.target.value) })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-xs text-slate-400">Brand Palette</span>
            <select
              value={prefs.palette || 'kohra'}
              onChange={(e) => setPrefs({ ...prefs, palette: e.target.value })}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-white"
            >
              <option value="kohra">Kohra (Navy #1B274A · Sandal #E7D7BA · Orange #F38C2B)</option>
              <option value="corbel-pastel">Corbel Pastel (Ice #E6ECEF · Blue #2A6F9A)</option>
              <option value="corbel-mono">Corbel Mono (Monochrome #EFEFED · Ink #121212)</option>
            </select>
          </label>
        </div>

        <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={prefs.demoFogDefault}
            onChange={(e) => setPrefs({ ...prefs, demoFogDefault: e.target.checked })}
            className="accent-teal-300"
          />
          Enable Demo fog scenario by default
        </label>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={save}
            className="aurora-btn px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 text-sm font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" /> Reset Local Data
          </button>
        </div>
      </div>
    </div>
  )
}
