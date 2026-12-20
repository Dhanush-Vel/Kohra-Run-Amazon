import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, UserCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import SnowParticles from '../components/SnowParticles'

export default function LoginPage() {
  const { continueAsGuest, login, signup } = useAuth()
  const { pushToast } = useToast()
  const navigate = useNavigate()

  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('rider')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleGuest = (chosenRole) => {
    continueAsGuest(chosenRole)
    pushToast(`Continuing as Guest (${chosenRole})`, 'success')
    navigate('/app')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (mode === 'signup') {
        await signup(name, email, password, role)
        pushToast('Account created locally!', 'success')
      } else {
        await login(email, password)
        pushToast('Signed in!', 'success')
      }
      navigate('/app')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="aurora-bg min-h-screen text-slate-100 flex items-center justify-center p-4 relative">
      <SnowParticles />
      <div className="relative z-10 glass-card max-w-md w-full rounded-2xl p-6 space-y-6 shadow-2xl">
        <div className="text-center space-y-1">
          <h1 className="font-display text-2xl font-extrabold text-white">
            Welcome to <span className="aurora-gradient-text">Kohra Run</span>
          </h1>
          <p className="text-xs text-slate-400">
            Open access by default — no AWS account or credentials needed
          </p>
        </div>

        {/* Prominent Guest Access */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => handleGuest('rider')}
            className="w-full aurora-btn py-3 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 min-h-[44px]"
          >
            <UserCheck className="w-4 h-4" /> Continue as Guest Rider <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleGuest('dispatcher')}
            className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold text-teal-200 min-h-[44px]"
          >
            Continue as Guest Dispatcher
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="flex-1 h-px bg-white/10" />
          <span>or optional local account</span>
          <span className="flex-1 h-px bg-white/10" />
        </div>

        <div className="flex gap-2 bg-slate-900/70 p-1 rounded-xl">
          {['login', 'signup'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                mode === m ? 'bg-teal-300 text-slate-950' : 'text-slate-300'
              }`}
            >
              {m === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <input
              type="text"
              required
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
          />
          {mode === 'signup' && (
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
            >
              <option value="rider">Role: Rider</option>
              <option value="dispatcher">Role: Dispatcher</option>
            </select>
          )}
          {error && <p className="text-xs text-rose-300">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-sm font-semibold text-white min-h-[44px]"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Local Account'}
          </button>
        </form>
      </div>
    </div>
  )
}
