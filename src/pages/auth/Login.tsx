import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Spinner } from '@/components/ui/Spinner'
import {
  Layers, ArrowRight, TestTube2, Bug, ClipboardList,
  BarChart3, Shield, Users, Eye, EyeOff, CheckCircle2,
} from 'lucide-react'
import toast from 'react-hot-toast'

const FEATURES = [
  {
    icon: <TestTube2 size={18} className="text-blue-400" />,
    title: 'Test Case Management',
    desc: 'Organise, execute, and track test cases across every project.',
  },
  {
    icon: <Bug size={18} className="text-rose-400" />,
    title: 'Issue Tracking',
    desc: 'Log bugs and issues with severity levels and full traceability.',
  },
  {
    icon: <ClipboardList size={18} className="text-amber-400" />,
    title: 'Task Management',
    desc: 'Keep your team aligned with tasks tied directly to test work.',
  },
  {
    icon: <BarChart3 size={18} className="text-emerald-400" />,
    title: 'Release Readiness',
    desc: 'Real-time reports and pass-rate dashboards before every release.',
  },
]

export default function Login() {
  const { signIn, signUp, signInWithGoogle, currentUser, loading } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!loading && currentUser) navigate('/dashboard', { replace: true })
  }, [currentUser, loading, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (mode === 'login') await signIn(email, password)
      else await signUp(email, password, name)
      navigate('/dashboard')
    } catch (err: any) {
      const code = err.code
      toast.error(
        code === 'auth/invalid-credential' || code === 'auth/wrong-password' ? 'Invalid email or password'
        : code === 'auth/email-already-in-use' ? 'Email already in use'
        : code === 'auth/weak-password' ? 'Password must be at least 6 characters'
        : code === 'auth/user-not-found' ? 'No account found with this email'
        : 'Authentication failed. Please try again.'
      )
    } finally { setSubmitting(false) }
  }

  const handleGoogle = async () => {
    setSubmitting(true)
    try {
      await signInWithGoogle()
      navigate('/dashboard')
    } catch (err: any) {
      const code = err?.code
      toast.error(
        code === 'auth/account-exists-with-different-credential'
          ? 'An account already exists with a different sign-in method'
          : 'Google sign-in failed. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-[#070b14] flex items-center justify-center">
      <Spinner size={32} />
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#070b14]">
      <div className="hidden lg:flex flex-col w-[52%] relative overflow-hidden px-14 py-10">
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0d1627] via-[#0f1e3d] to-[#0d1627]" />
        <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] bg-blue-700/10 rounded-full blur-[100px] pointer-events-none animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none animate-pulse" style={{ animationDuration: '12s' }} />
        <div className="absolute top-[40%] right-[10%] w-[200px] h-[200px] bg-blue-500/5 rounded-full blur-[60px] pointer-events-none" />

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Layers size={20} className="text-white" />
          </div>
          <span className="text-xl font-extrabold text-white tracking-tight">LaunchPad</span>
        </div>

        {/* Hero */}
        <div className="relative z-10 flex-1 flex flex-col justify-center max-w-lg">
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 rounded-full px-3 py-1 mb-6 w-fit">
            <Shield size={12} className="text-blue-400" />
            <span className="text-xs text-blue-300 font-medium">Production-grade testing platform</span>
          </div>

          <h1 className="text-[42px] font-extrabold text-white leading-[1.15] mb-5">
            Ship software<br />
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              with confidence
            </span>
          </h1>
          <p className="text-slate-400 text-base leading-relaxed mb-10">
            The all-in-one workspace for test management, issue tracking, and team collaboration. Built for teams that care about quality.
          </p>

          {/* Feature list */}
          <div className="space-y-4">
            {FEATURES.map(f => (
              <div key={f.title} className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-slate-800/80 border border-slate-700/50 flex items-center justify-center flex-shrink-0 mt-0.5">
                  {f.icon}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-200">{f.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Copyright */}
        <p className="relative z-10 text-xs text-slate-600 pt-6 border-t border-slate-800/60">
          © 2026 LaunchPad · All rights reserved
        </p>
      </div>
      <div className="flex-1 flex items-center justify-center p-6 relative">
        {/* Subtle right-side glow */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#070b14] to-[#0a0f1e] pointer-events-none" />

        <div className="relative w-full max-w-[420px]">

          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <Layers size={17} className="text-white" />
            </div>
            <span className="text-lg font-extrabold text-white">LaunchPad</span>
          </div>

          {/* Tab switcher */}
          <div className="flex bg-slate-800/60 border border-slate-700/50 rounded-xl p-1 mb-7">
            {(['login', 'signup'] as const).map(m => (
              <button key={m} onClick={() => setMode(m)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  mode === m
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}>
                {m === 'login' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          {/* Heading */}
          <div className="mb-6">
            <h2 className="text-2xl font-extrabold text-white">
              {mode === 'login' ? 'Welcome back 👋' : 'Create your account'}
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              {mode === 'login'
                ? 'Sign in to continue to your workspace'
                : 'Start managing your testing workflow today'}
            </p>
          </div>

          {/* Google */}
          <button onClick={handleGoogle} disabled={submitting}
            className="w-full flex items-center justify-center gap-3 py-3 bg-white hover:bg-slate-50 active:bg-slate-100 disabled:opacity-50 rounded-xl font-semibold text-[14px] text-slate-800 transition-all mb-5 shadow-sm">
            <svg width="18" height="18" viewBox="0 0 48 48">
              <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
              <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
              <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
              <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-slate-800" />
            <span className="text-xs text-slate-600 font-medium">or with email</span>
            <div className="flex-1 h-px bg-slate-800" />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Full Name</label>
                <input className="w-full px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700/50 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500/50 transition-all"
                  type="text" value={name} onChange={e => setName(e.target.value)}
                  placeholder="Your full name" required autoComplete="name" />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Email</label>
              <input className="w-full px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700/50 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500/50 transition-all"
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@company.com" required autoComplete="email" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Password</label>
                {mode === 'login' && (
                  <button type="button" className="text-xs text-blue-400 hover:text-blue-300 transition-colors">Forgot password?</button>
                )}
              </div>
              <div className="relative">
                <input className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-800/60 border border-slate-700/50 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500/50 transition-all"
                  type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'}
                  required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                <button type="button" onClick={() => setShowPass(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Password strength hint on signup */}
            {mode === 'signup' && password.length > 0 && (
              <div className="flex items-center gap-2 -mt-1">
                {[6, 10, 16].map(len => (
                  <div key={len} className={`flex-1 h-1 rounded-full transition-colors ${
                    password.length >= len ? 'bg-emerald-500' : 'bg-slate-800'
                  }`} />
                ))}
                <span className={`text-[11px] font-medium ${
                  password.length >= 16 ? 'text-emerald-400' : password.length >= 10 ? 'text-amber-400' : 'text-slate-500'
                }`}>
                  {password.length >= 16 ? 'Strong' : password.length >= 10 ? 'Good' : 'Weak'}
                </span>
              </div>
            )}

            <button type="submit" disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-blue-500/20 mt-1">
              {submitting
                ? <Spinner size={17} />
                : <>{mode === 'login' ? 'Sign In' : 'Create Account'}<ArrowRight size={16} /></>
              }
            </button>
          </form>

          {/* Trust signals */}
          {mode === 'signup' && (
            <div className="flex items-center justify-center gap-4 mt-5 text-[11px] text-slate-600">
              <span className="flex items-center gap-1"><CheckCircle2 size={11} className="text-emerald-500" />Free forever</span>
              <span className="flex items-center gap-1"><Shield size={11} className="text-blue-500" />Secure</span>
              <span className="flex items-center gap-1"><Users size={11} className="text-purple-400" />Team ready</span>
            </div>
          )}

          <p className="text-center text-xs text-slate-700 mt-6">
            By continuing you agree to our{' '}
            <span className="text-slate-500 hover:text-slate-300 curso
r-pointer transition-colors">Terms</span>
            {' & '}
            <span className="text-slate-500 hover:text-slate-300 cursor-pointer transition-colors">Privacy Policy</span>
          </p>
        </div>
      </div>
    </div>
  )
}
