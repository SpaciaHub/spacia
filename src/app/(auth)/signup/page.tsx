'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import { UserRole } from '@/types'

export default function SignupPage() {
  const router = useRouter()
  const { user, loading: authLoading, setAuth } = useAuth()
  const [role, setRole] = useState<UserRole>('student')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [university, setUniversity] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('role') === 'landlord') {
      setRole('landlord')
    }
  }, [])

  useEffect(() => {
    if (authLoading || !user) return

    const params = new URLSearchParams(window.location.search)
    if (params.get('role') === 'landlord') {
      router.replace(user.role === 'student' ? '/dashboard' : '/dashboard/listings/new')
      return
    }

    router.replace(user.role === 'admin' ? '/admin' : '/dashboard')
  }, [authLoading, router, user])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const body: Record<string, unknown> = { full_name: fullName, email, phone, password, role }
      if (role === 'student' && university) body.university = university
      await api.auth.signup(body)
      const { token, user } = await api.auth.login({ email, password }) as { token: string; user: { id: string; full_name: string; email: string; role: string } }
      setAuth(token, user)
      router.push('/check-email')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sign up failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-indigo-600/10 blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-violet-600/8 blur-[100px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-md shadow-2xl shadow-black/40"
      >
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="mb-8"
        >
          <SpaciaLogo size="md" tone="editorial" />
          <h1 className="text-2xl font-bold text-white mt-6 mb-1">Create your account</h1>
          <p className="text-zinc-400 text-sm">Join thousands of students and landlords</p>
        </motion.div>

        {/* Role selector */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.22 }}
          className="grid grid-cols-2 gap-3 mb-6"
        >
          {(['student', 'landlord'] as UserRole[]).map((r) => (
            <motion.button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              whileTap={{ scale: 0.96 }}
              className={`py-3 rounded-xl text-sm font-medium border-2 transition-colors capitalize ${
                role === r
                  ? 'border-indigo-500 bg-indigo-600/20 text-indigo-400'
                  : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
              }`}
            >
              {r === 'landlord' ? 'Landlord / Agent' : 'Student'}
            </motion.button>
          ))}
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -8, height: 0 }}
              transition={{ duration: 0.25 }}
              className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.form
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.28 } } }}
          className="space-y-4"
          onSubmit={handleSubmit}
        >
          {[
            { label: 'Full name', type: 'text', placeholder: 'John Doe', value: fullName, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setFullName(e.target.value) },
            { label: 'Email', type: 'email', placeholder: 'you@example.com', value: email, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value) },
            { label: 'Phone number', type: 'tel', placeholder: '080XXXXXXXX', value: phone, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setPhone(e.target.value) },
          ].map(({ label, type, placeholder, value, onChange }) => (
            <motion.div
              key={label}
              variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.35 }}
            >
              <label className="block text-sm font-medium text-zinc-300 mb-1">{label}</label>
              <input
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                required
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-shadow"
              />
            </motion.div>
          ))}

          <AnimatePresence>
            {role === 'student' && (
              <motion.div
                key="university"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <label className="block text-sm font-medium text-zinc-300 mb-1">University</label>
                <select
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select your university</option>
                  <option value="UNILAG">University of Lagos (UNILAG)</option>
                  <option value="UI">University of Ibadan (UI)</option>
                  <option value="ABU">Ahmadu Bello University (ABU)</option>
                  <option value="UNN">University of Nigeria, Nsukka (UNN)</option>
                  <option value="OAU">Obafemi Awolowo University (OAU)</option>
                </select>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.35 }}
          >
            <label className="block text-sm font-medium text-zinc-300 mb-1">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-shadow"
            />
          </motion.div>

          <motion.div
            variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.35 }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
          >
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <motion.span
                    className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
                  />
                  Creating account…
                </span>
              ) : 'Create account'}
            </button>
          </motion.div>
        </motion.form>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.65 }}
          className="text-center text-sm text-zinc-500 mt-6"
        >
          Already have an account?{' '}
          <Link href="/login" className="text-indigo-400 font-medium hover:text-indigo-300">Log in</Link>
        </motion.p>
      </motion.div>
    </div>
  )
}
