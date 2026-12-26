import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, Mail, User, ArrowRight, Sparkles, ShieldCheck, Store, Globe } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BrandLogo } from '../components/Layout'

export function LoginPage() {
  const { signIn, signUp, resetPassword, demoSignIn, isDemoMode } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState(isDemoMode ? 'admin@nurinventory.ng' : '')
  const [password, setPassword] = useState(isDemoMode ? 'demo1234' : '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)
    try {
      if (mode === 'login') {
        const res = await signIn(email, password)
        if (res.error) setError(res.error)
        else navigate('/')
      } else if (mode === 'signup') {
        const res = await signUp(email, password, fullName)
        if (res.error) setError(res.error)
        else {
          setMessage(res.message || '')
          if (isDemoMode) navigate('/')
        }
      } else {
        const res = await resetPassword(email)
        if (res.error) setError(res.error)
        else setMessage(res.message || '')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoEnter = () => {
    demoSignIn()
    navigate('/')
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#11191d] text-slate-100">
      {/* Subtle ambient glow matching reference banner */}
      <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-emerald-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-[420px] w-[420px] rounded-full bg-teal-600/10 blur-[110px]" />

      {/* Left Showcase Panel */}
      <div className="hidden lg:flex lg:w-[48%] flex-col justify-between border-r border-[#24343b] bg-[#162227]/80 p-12 backdrop-blur">
        <div>
          <BrandLogo />
          <p className="mt-1.5 text-xs tracking-wide text-slate-400">
            NurInventory • Onsite &amp; Online Store Operations
          </p>
        </div>

        <div className="max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" /> Built for Nigerian Retail (NGN ₦)
          </div>
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-white">
            Track every item across your store and online orders.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300/80">
            Real-time stock alerts, wholesale &amp; retail margins, onsite POS sales, online order fulfillment, shipping tracking, and downloadable reports in one unified dashboard.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { icon: Store, label: 'Onsite Sales', desc: 'Fast POS flow' },
              { icon: Globe, label: 'Online Orders', desc: 'Shipping sync' },
              { icon: ShieldCheck, label: 'Supabase RLS', desc: 'Secure roles' },
            ].map(({ icon: Icon, label, desc }) => (
              <div
                key={label}
                className="rounded-xl border border-[#2a3e46] bg-[#1c2b31]/70 p-3.5"
              >
                <Icon className="h-4 w-4 text-emerald-400" />
                <p className="mt-2 text-xs font-semibold text-white">{label}</p>
                <p className="text-[11px] text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} NurInventory • React + Supabase
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <BrandLogo />
          </div>

          <div className="rounded-2xl border border-[#2a3e46] bg-[#182328]/95 p-7 shadow-2xl">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white">
                {mode === 'login'
                  ? 'Welcome back'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Reset password'}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {mode === 'login'
                  ? 'Sign in to manage products, orders, and shipments.'
                  : mode === 'signup'
                    ? 'First registered user automatically gets Admin access.'
                    : 'Enter your email to receive a password reset link.'}
              </p>
            </div>

            {isDemoMode && (
              <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                <p className="font-semibold text-emerald-300">Demo Mode Active (No Supabase Keys Yet)</p>
                <p className="mt-1 text-emerald-200/80">
                  Explore everything immediately with 20 rich NGN products, 21 orders, and 7 shipments. Connect Supabase anytime via <code className="rounded bg-black/30 px-1">.env</code>.
                </p>
                <button
                  type="button"
                  onClick={handleDemoEnter}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] transition hover:bg-[#00b05e]"
                >
                  Enter Demo Dashboard <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Amina Abdullahi"
                      className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500/70 focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Email Address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@nurinventory.ng"
                    className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500/70 focus:ring-2 focus:ring-emerald-500/15"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-300">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot')
                          setError('')
                          setMessage('')
                        }}
                        className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500/70 focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {error}
                </div>
              )}

              {message && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00c86b] px-4 py-2.5 text-sm font-semibold text-[#062114] transition hover:bg-[#00b05e] disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Send Reset Link'}
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-slate-400">
              {mode === 'login' ? (
                <>
                  Need an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup')
                      setError('')
                      setMessage('')
                    }}
                    className="font-semibold text-emerald-400 hover:text-emerald-300"
                  >
                    Create one
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setError('')
                    setMessage('')
                  }}
                  className="font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  Back to Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
