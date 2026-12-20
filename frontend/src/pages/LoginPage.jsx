import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, UserCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import SnowParticles from '../components/SnowParticles'
import KohraLogo from '../components/KohraLogo'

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
    <div className="aurora-bg min-h-screen text-[var(--text)] flex items-center justify-center p-4 relative">
      <SnowParticles />
      <div className="relative z-10 glass-card max-w-md w-full p-6 space-y-6">
        <div className="text-center space-y-2 flex flex-col items-center">
          <KohraLogo size="lg" />
          <p className="text-xs text-[var(--muted)]">
            Open access by default — no AWS account or credentials needed
          </p>
        </div>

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
            className="w-full kr-btn-secondary py-2.5 rounded-xl text-sm font-semibold min-h-[44px]"
          >
            Continue as Guest Dispatcher
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--faint)]">
          <span className="flex-1 h-px bg-[var(--border)]" />
          <span>or optional local account</span>
          <span className="flex-1 h-px bg-[var(--border)]" />
        </div>

        <div className="flex gap-2 bg-[var(--surface-2)] border border-[var(--border)] p-1 rounded-xl">
          {['login', 'signup'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                mode === m
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--muted)]'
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
              className="w-full kr-input rounded-xl px-3 py-2.5 text-sm"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full kr-input rounded-xl px-3 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full kr-input rounded-xl px-3 py-2.5 text-sm"
          />
          {mode === 'signup' && (
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full kr-input rounded-xl px-3 py-2.5 text-sm"
            >
              <option value="rider">Role: Rider</option>
              <option value="dispatcher">Role: Dispatcher</option>
            </select>
          )}
          {error && <p className="text-xs text-[var(--danger)] font-semibold">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full kr-btn-secondary py-2.5 rounded-xl text-sm font-semibold min-h-[44px]"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Local Account'}
          </button>
        </form>
      </div>
    </div>
  )
}
