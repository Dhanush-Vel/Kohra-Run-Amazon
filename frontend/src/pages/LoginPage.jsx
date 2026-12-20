import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import AuthSplitShell from '../components/AuthSplitShell'

export default function LoginPage() {
  const { continueAsGuest, login } = useAuth()
  const { pushToast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmed)) {
      setError('Please enter a valid email address.')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      return
    }
    setLoading(true)
    setError('')
    try {
      await login(trimmed, password)
      pushToast('Signed in!', 'success')
      navigate('/app')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleGuest = () => {
    continueAsGuest('rider')
    pushToast('Continuing as Guest Rider', 'success')
    navigate('/app')
  }

  return (
    <AuthSplitShell>
      <div className="glass-card p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-[28px] font-extrabold text-[var(--text)]">
            Welcome back
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Sign in with your local account or continue as a guest
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="li-email" className="text-xs font-semibold text-[var(--text)]">
              Email
            </label>
            <input
              id="li-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@company.in"
              className="w-full kr-input rounded-xl px-3.5 py-2.5 text-base sm:text-sm min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="li-pw" className="text-xs font-semibold text-[var(--text)]">
              Password
            </label>
            <div className="relative">
              <input
                id="li-pw"
                type={showPw ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full kr-input rounded-xl px-3.5 py-2.5 pr-11 text-base sm:text-sm min-h-[44px]"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)] p-2 min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && <p className="text-xs text-[var(--danger)] font-semibold">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full aurora-btn py-3 rounded-xl font-semibold text-sm min-h-[44px]"
          >
            {loading ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <div className="pt-3 border-t border-[var(--border)] text-center space-y-2.5 text-xs">
          <p className="text-[var(--muted)]">
            Need an account?{' '}
            <Link to="/signup" className="font-semibold text-[var(--text)] underline">
              Sign up
            </Link>
          </p>
          <button
            type="button"
            onClick={handleGuest}
            className="w-full kr-btn-secondary py-2.5 rounded-xl text-xs font-semibold min-h-[44px]"
          >
            Continue as guest
          </button>
          <p className="text-[11px] text-[var(--faint)] leading-relaxed pt-1">
            Hosted demo uses temporary storage; accounts and plans may reset.
          </p>
        </div>
      </div>
    </AuthSplitShell>
  )
}
