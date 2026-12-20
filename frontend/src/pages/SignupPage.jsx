import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { CITY_SAMPLES } from '../data/samples'
import AuthSplitShell from '../components/AuthSplitShell'

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const BLOCKED_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'fake.com',
  'dummy.com',
  'invalid.com',
  'localhost',
  'local',
  'mailinator.com',
  'tempmail.com',
  'throwawaymail.com',
  'yopmail.com',
  'guerrillamail.com',
  '10minutemail.com',
  'trashmail.com',
  'sharklasers.com',
])

function isValidRealEmail(raw) {
  const cleaned = raw.trim().toLowerCase()
  if (!cleaned || cleaned.includes('..') || !EMAIL_RE.test(cleaned)) {
    return 'Enter a valid email address (e.g. name@domain.com).'
  }
  const domain = cleaned.split('@')[1]
  if (
    BLOCKED_DOMAINS.has(domain) ||
    domain.endsWith('.local') ||
    domain.endsWith('.invalid') ||
    domain.endsWith('.test')
  ) {
    return 'Please use a real email domain (placeholder or disposable emails are blocked).'
  }
  return ''
}

function passwordStrength(pw) {
  let score = 0
  if (pw.length >= 8 && /[A-Za-z]/.test(pw) && /[0-9]/.test(pw)) score++
  if (pw.length >= 10) score++
  if (/[A-Z]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++
  return score
}

export default function SignupPage() {
  const { signup, continueAsGuest } = useAuth()
  const { pushToast } = useToast()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [role, setRole] = useState('rider')
  const [homeCity, setHomeCity] = useState('Chennai')
  const [acceptedSim, setAcceptedSim] = useState(false)

  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const strength = passwordStrength(password)
  const strengthLabel = ['Too short', 'Weak', 'Good', 'Strong'][strength]

  const validate = () => {
    const next = {}
    if (name.trim().length < 2) next.name = 'Full name (at least 2 characters) is required.'
    const emailErr = isValidRealEmail(email)
    if (emailErr) next.email = emailErr
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      next.password = 'Password must be at least 8 characters and include a letter and a number.'
    }
    if (!acceptedSim) next.accepted = 'Please confirm you understand this demo uses simulated data.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      await signup(name.trim(), email.trim(), password, role)
      localStorage.setItem(
        'kohra_prefs',
        JSON.stringify({ defaultCity: homeCity, language: 'en', demoFogDefault: true }),
      )
      setDone(true)
      pushToast('Account created locally!', 'success')
      setTimeout(() => navigate('/app'), 650)
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setLoading(false)
    }
  }

  const handleGuest = () => {
    continueAsGuest(role)
    pushToast(`Continuing as Guest (${role})`, 'success')
    navigate('/app')
  }

  return (
    <AuthSplitShell>
      <div className="glass-card p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--text)]">Create your account</h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Local salted-hash account &middot; optional when login is disabled
          </p>
        </div>

        {done ? (
          <div className="py-10 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[var(--safe)] mx-auto" />
            <p className="font-bold text-[var(--text)]">Account ready! Opening dashboard...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="su-name" className="text-xs font-semibold text-[var(--text)]">
                Full name
              </label>
              <input
                id="su-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'su-name-err' : undefined}
                placeholder="Aarav Kumar"
                className="w-full kr-input rounded-xl px-3.5 py-2.5 text-sm"
              />
              {errors.name && (
                <p id="su-name-err" className="text-xs text-[var(--danger)] font-medium">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="su-email" className="text-xs font-semibold text-[var(--text)]">
                Email
              </label>
              <input
                id="su-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'su-email-err' : undefined}
                placeholder="aarav@company.in"
                className="w-full kr-input rounded-xl px-3.5 py-2.5 text-sm"
              />
              {errors.email && (
                <p id="su-email-err" className="text-xs text-[var(--danger)] font-medium">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="su-pw" className="text-xs font-semibold text-[var(--text)]">
                Password
              </label>
              <div className="relative">
                <input
                  id="su-pw"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'su-pw-err' : undefined}
                  placeholder="Min 8 chars, letters + numbers"
                  className="w-full kr-input rounded-xl px-3.5 py-2.5 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)] p-1"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${(strength / 3) * 100}%`,
                        background:
                          strength <= 1
                            ? 'var(--danger)'
                            : strength === 2
                            ? 'var(--accent)'
                            : 'var(--safe)',
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-[var(--muted)]">
                    {strengthLabel}
                  </span>
                </div>
              )}
              {errors.password && (
                <p id="su-pw-err" className="text-xs text-[var(--danger)] font-medium">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-[var(--text)]">Role</span>
                <div
                  role="group"
                  aria-label="Select role"
                  className="grid grid-cols-2 bg-[var(--surface-2)] border border-[var(--border)] p-1 rounded-xl"
                >
                  {['rider', 'dispatcher'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`py-1.5 rounded-lg text-xs font-semibold capitalize ${
                        role === r
                          ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="su-city" className="text-xs font-semibold text-[var(--text)]">
                  Home city
                </label>
                <select
                  id="su-city"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  className="w-full kr-input rounded-xl px-3 py-2 text-sm"
                >
                  {Object.keys(CITY_SAMPLES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="flex items-start gap-2.5 text-xs text-[var(--muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedSim}
                  onChange={(e) => setAcceptedSim(e.target.checked)}
                  aria-describedby={errors.accepted ? 'su-acc-err' : undefined}
                  className="mt-0.5 accent-[var(--accent)]"
                />
                <span>I understand this is a demo with simulated data and not a safety guarantee.</span>
              </label>
              {errors.accepted && (
                <p id="su-acc-err" className="text-xs text-[var(--danger)] font-medium">
                  {errors.accepted}
                </p>
              )}
            </div>

            {errors.form && (
              <p className="text-xs text-[var(--danger)] font-semibold">{errors.form}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full aurora-btn py-3 rounded-xl font-semibold text-sm min-h-[44px]"
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-[var(--border)] text-center space-y-2 text-xs">
          <p className="text-[var(--muted)]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[var(--text)] underline">
              Log in
            </Link>
          </p>
          <button
            type="button"
            onClick={handleGuest}
            className="text-[var(--muted)] hover:text-[var(--text)] font-semibold underline"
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
