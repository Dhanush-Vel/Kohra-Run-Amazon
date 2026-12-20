import React, { useState } from 'react'
import { RotateCcw, Save } from 'lucide-react'
import { api } from '../api/client'
import { CITY_SAMPLES } from '../data/samples'
import { useToast } from '../context/ToastContext'
import { useTheme } from '../context/ThemeContext'

export default function SettingsPage() {
  const { pushToast } = useToast()
  const { theme, setTheme } = useTheme()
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
        reducedMotion: false,
        demoFogDefault: true,
      }
    }
  })

  const save = () => {
    localStorage.setItem('kohra_prefs', JSON.stringify(prefs))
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
        <span className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">
          Local Configuration
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          Settings
        </h1>
      </div>

      <div className="glass-card p-5 space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[var(--muted)]">Theme</span>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="w-full kr-input rounded-xl px-3 py-2"
            >
              <option value="light">Light (White &amp; Sandal)</option>
              <option value="dark">Dark (Navy)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[var(--muted)]">Default City</span>
            <select
              value={prefs.defaultCity}
              onChange={(e) => setPrefs({ ...prefs, defaultCity: e.target.value })}
              className="w-full kr-input rounded-xl px-3 py-2"
            >
              {Object.keys(CITY_SAMPLES).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[var(--muted)]">Default Language</span>
            <select
              value={prefs.language}
              onChange={(e) => setPrefs({ ...prefs, language: e.target.value })}
              className="w-full kr-input rounded-xl px-3 py-2"
            >
              <option value="en">English</option>
              <option value="ta">Tamil</option>
              <option value="hi">Hindi</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[var(--muted)]">Fog Danger Cutoff (meters)</span>
            <input
              type="number"
              value={prefs.dangerCutoffM}
              onChange={(e) => setPrefs({ ...prefs, dangerCutoffM: Number(e.target.value) })}
              className="w-full kr-input rounded-xl px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[var(--muted)]">Assumed Base Speed (km/h)</span>
            <input
              type="number"
              value={prefs.baseSpeedKmh}
              onChange={(e) => setPrefs({ ...prefs, baseSpeedKmh: Number(e.target.value) })}
              className="w-full kr-input rounded-xl px-3 py-2"
            />
          </label>
        </div>

        <label className="flex items-center gap-2 text-[var(--muted)] cursor-pointer">
          <input
            type="checkbox"
            checked={prefs.demoFogDefault}
            onChange={(e) => setPrefs({ ...prefs, demoFogDefault: e.target.checked })}
            className="accent-[var(--accent)]"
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
            className="px-4 py-2 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] text-sm font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" /> Reset Local Data
          </button>
        </div>
      </div>
    </div>
  )
}
