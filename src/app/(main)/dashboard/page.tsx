'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { Plus, Eye, MessageSquare, Clock, AlertCircle, Shield, ArrowRight, Bookmark, KeyRound, Landmark } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import { TiltCard, GradientText } from '@/components/motion/Interactions'

function useCountUp(target: number, active: boolean, duration = 850) {
  const [count, setCount] = useState(0)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (!active) return
    if (target === 0) { setCount(0); return }

    const start = performance.now()
    function step(now: number) {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.round(eased * target))
      if (progress < 1) rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [target, duration, active])

  return count
}

type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'suspended'

interface Stats {
  listings: number
  conversations: number
  viewings: number
}

interface ListingItem {
  _id: string
  title: string
  property_type: string
  price_per_year: number
  status: string
  views: number
  inquiries: number
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
}

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
}

function StatCard({ label, value, icon: Icon, loading }: { label: string; value: number; icon: React.ElementType; loading: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const displayed = useCountUp(value, inView && !loading)

  return (
    <motion.div ref={ref} variants={fadeUp} transition={{ duration: 0.4 }}>
      <TiltCard className="group h-full rounded-2xl border border-zinc-800 bg-zinc-900 p-5 transition-colors hover:border-indigo-500/40" max={8}>
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/20 transition-transform duration-300 group-hover:scale-110">
          <Icon className="w-5 h-5 text-indigo-400" />
        </div>
        {loading ? (
          <div className="skeleton h-8 w-12 mb-1" />
        ) : (
          <p className="text-2xl font-bold text-white">{displayed}</p>
        )}
        <p className="text-sm text-zinc-400 mt-0.5">{label}</p>
      </TiltCard>
    </motion.div>
  )
}

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

function PayNowButton({ listingId }: { listingId: string }) {
  const [loading, setLoading] = useState(false)

  async function handlePay() {
    setLoading(true)
    try {
      const { authorization_url } = await api.payments.initialize(listingId) as { authorization_url: string }
      window.location.href = authorization_url
    } catch {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handlePay}
      disabled={loading}
      className="text-xs bg-amber-500 text-zinc-900 font-semibold px-3 py-1 rounded-lg hover:bg-amber-400 transition-colors disabled:opacity-60"
    >
      {loading ? 'Loading…' : 'Pay ₦10,000'}
    </button>
  )
}

function DashboardContent() {
  const { user } = useAuth()
  const firstName = user?.full_name?.trim().split(' ')[0] || 'there'
  const [stats, setStats] = useState<Stats>({ listings: 0, conversations: 0, viewings: 0 })
  const [myListings, setMyListings] = useState<ListingItem[]>([])
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('unverified')
  const [securedCount, setSecuredCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const requests: Promise<unknown>[] = [
          api.messages.getAll() as Promise<unknown[]>,
          user?.role !== 'student' ? api.listings.getMine() as Promise<ListingItem[]> : Promise.resolve([]),
          user?.role !== 'student' ? api.verification.getStatus() : Promise.resolve(null),
          user?.role === 'student' ? api.saved.getIds() : Promise.resolve({ ids: [] }),
          api.viewings.getAll() as Promise<unknown[]>,
        ]
        const [convData, listingsData, verData, savedData, viewingsData] = await Promise.all(requests)
        setStats({
          listings: user?.role === 'student'
            ? (savedData as { ids: string[] }).ids.length
            : (listingsData as ListingItem[]).length,
          conversations: (convData as unknown[]).length,
          viewings: (viewingsData as unknown[]).length,
        })
        setMyListings((listingsData as ListingItem[]).slice(0, 5))
        if (verData) setVerificationStatus((verData as { verification_status: VerificationStatus }).verification_status)
      } catch {}
      finally { setLoading(false) }
    }
    load()
  }, [user])

  useEffect(() => {
    if (user?.role !== 'landlord' && user?.role !== 'agent') return
    api.reservations.received()
      .then((data) => setSecuredCount((data as { status: string }[]).filter((r) => r.status === 'held').length))
      .catch(() => {})
  }, [user])

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative mb-8 overflow-hidden rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-600/15 via-zinc-900 to-zinc-900 p-6 sm:p-8"
        >
          <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-12 h-48 w-48 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-indigo-300">Dashboard</p>
              <h1 className="mt-1.5 break-words text-3xl font-bold text-white sm:text-4xl">
                Welcome back, <GradientText>{firstName}</GradientText>
              </h1>
              <p className="mt-2 text-sm text-zinc-400">Here&apos;s what&apos;s happening on your Spacia account.</p>
            </div>
            {user?.role !== 'student' && (
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="shrink-0">
                <Link
                  href="/dashboard/listings/new"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-indigo-600/25 transition-colors hover:bg-indigo-500 sm:w-auto"
                >
                  <Plus className="w-4 h-4" />
                  New listing
                </Link>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Verification banner — landlords/agents only */}
        {user?.role !== 'student' && !loading && verificationStatus !== 'verified' && (
          <div className={`rounded-2xl p-4 mb-6 flex items-center gap-3 ${
            verificationStatus === 'pending'
              ? 'bg-indigo-500/10 border border-indigo-500/30'
              : verificationStatus === 'suspended'
              ? 'bg-red-500/10 border border-red-500/30'
              : 'bg-amber-500/10 border border-amber-500/30'
          }`}>
            <AlertCircle className={`w-5 h-5 shrink-0 ${
              verificationStatus === 'pending' ? 'text-indigo-400'
              : verificationStatus === 'suspended' ? 'text-red-400'
              : 'text-amber-400'
            }`} />
            <div className="flex-1">
              {verificationStatus === 'pending' ? (
                <>
                  <p className="text-sm font-medium text-indigo-300">Verification under review</p>
                  <p className="text-xs text-indigo-400/70 mt-0.5">We&apos;re reviewing your documents. This usually takes 1–2 business days.</p>
                </>
              ) : verificationStatus === 'suspended' ? (
                <>
                  <p className="text-sm font-medium text-red-300">Verification rejected</p>
                  <p className="text-xs text-red-400/70 mt-0.5">Your documents were not accepted. Please resubmit.</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-amber-300">Your account is not yet verified</p>
                  <p className="text-xs text-amber-400/70 mt-0.5">Complete verification to gain the verified badge on your listings.</p>
                </>
              )}
            </div>
            {verificationStatus !== 'pending' && (
              <Link href="/dashboard/verify" className="bg-amber-500 text-zinc-900 px-4 py-2 rounded-lg text-xs font-medium hover:bg-amber-400 transition-colors shrink-0">
                {verificationStatus === 'suspended' ? 'Resubmit' : 'Get verified'}
              </Link>
            )}
          </div>
        )}

        {/* Stats */}
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          variants={stagger}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
        >
          <StatCard
            label={user?.role === 'student' ? 'Saved listings' : 'Your listings'}
            value={stats.listings}
            icon={Eye}
            loading={loading}
          />
          <StatCard label="Conversations" value={stats.conversations} icon={MessageSquare} loading={loading} />
          <StatCard label="Viewings" value={stats.viewings} icon={Clock} loading={loading} />
        </motion.div>

        {/* Verification CTA card — landlords who are unverified or rejected */}
        {user?.role !== 'student' && !loading && (verificationStatus === 'unverified' || verificationStatus === 'suspended') && (
          <Link
            href="/dashboard/verify"
            className="flex items-center gap-4 bg-indigo-600/10 border border-indigo-500/30 rounded-2xl p-5 mb-6 hover:border-indigo-400 transition-colors group"
          >
            <div className="w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center shrink-0">
              <Shield className="w-6 h-6 text-indigo-400" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-white">
                {verificationStatus === 'suspended' ? 'Resubmit your verification documents' : 'Get your account verified'}
              </p>
              <p className="text-sm text-zinc-400 mt-0.5">
                {verificationStatus === 'suspended'
                  ? 'Your previous submission was rejected. Upload valid documents to try again.'
                  : 'Verified landlords get a badge on listings, rank higher in search, and build tenant trust faster.'}
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-indigo-400 shrink-0 group-hover:translate-x-1 transition-transform" />
          </Link>
        )}

        {/* Saved listings CTA — students only */}
        {user?.role === 'student' && (
          <Link
            href="/dashboard/saved"
            className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6 hover:border-zinc-600 transition-colors group"
          >
            <div className="w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center shrink-0">
              <Bookmark className="w-6 h-6 text-indigo-400" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-white">Your saved listings</p>
              <p className="text-sm text-zinc-400 mt-0.5">View all the listings you&apos;ve bookmarked</p>
            </div>
            <ArrowRight className="w-5 h-5 text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
          </Link>
        )}

        {/* Secured spaces CTA — students only */}
        {user?.role === 'student' && (
          <Link
            href="/dashboard/secured"
            className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6 hover:border-zinc-600 transition-colors group"
          >
            <div className="w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center shrink-0">
              <KeyRound className="w-6 h-6 text-indigo-400" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-white">Your secured spaces</p>
              <p className="text-sm text-zinc-400 mt-0.5">Confirm move-in or request a refund on rooms you locked with a deposit</p>
            </div>
            <ArrowRight className="w-5 h-5 text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
          </Link>
        )}

        {/* Secured rooms awaiting move-in — landlords/agents */}
        {user?.role !== 'student' && user?.role !== 'admin' && securedCount > 0 && (
          <Link
            href="/dashboard/secured"
            className="flex items-center gap-4 bg-indigo-600/10 border border-indigo-500/30 rounded-2xl p-5 mb-6 hover:border-indigo-400 transition-colors group"
          >
            <div className="relative w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center shrink-0">
              <KeyRound className="w-6 h-6 text-indigo-400" />
              <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-indigo-500 text-white text-xs font-bold flex items-center justify-center">{securedCount}</span>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-white">{securedCount} room{securedCount === 1 ? '' : 's'} secured — awaiting move-in</p>
              <p className="text-sm text-zinc-400 mt-0.5">A student paid a deposit. View their contact and arrange move-in.</p>
            </div>
            <ArrowRight className="w-5 h-5 text-indigo-400 shrink-0 group-hover:translate-x-1 transition-transform" />
          </Link>
        )}

        {/* Payout setup CTA — landlords/agents */}
        {user?.role !== 'student' && user?.role !== 'admin' && (
          <Link
            href="/dashboard/payout"
            className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6 hover:border-zinc-600 transition-colors group"
          >
            <div className="w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center shrink-0">
              <Landmark className="w-6 h-6 text-indigo-400" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-white">Set up your payout account</p>
              <p className="text-sm text-zinc-400 mt-0.5">Add your bank details so released deposits reach you automatically when a tenant moves in</p>
            </div>
            <ArrowRight className="w-5 h-5 text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
          </Link>
        )}

        {/* Listings table — landlords/agents only */}
        {user?.role !== 'student' && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
              <h2 className="font-semibold text-white">Your listings</h2>
              <Link href="/dashboard/listings" className="text-sm text-indigo-400 hover:text-indigo-300">View all</Link>
            </div>

            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-12 rounded-xl" />
                ))}
              </div>
            ) : myListings.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Plus className="w-8 h-8 text-zinc-600" />
                </div>
                <p className="text-zinc-500 text-sm mb-4">No listings yet. Create your first listing to get started.</p>
                <Link
                  href="/dashboard/listings/new"
                  className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create listing
                </Link>
              </div>
            ) : (
              <motion.div
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
                className="divide-y divide-zinc-800"
              >
                {myListings.map((listing) => (
                  <motion.div
                    key={listing._id}
                    variants={{ hidden: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0 } }}
                    transition={{ duration: 0.35 }}
                    className="px-6 py-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{listing.title}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{TYPE_LABELS[listing.property_type]} · ₦{listing.price_per_year.toLocaleString('en-NG')}/yr</p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 text-xs text-zinc-500">
                      <span>{listing.views} views</span>
                      <span>{listing.inquiries} inquiries</span>
                      <span className={`px-2 py-0.5 rounded-full font-medium ${
                        listing.status === 'active' ? 'bg-green-500/20 text-green-400' :
                        listing.status === 'pending' ? 'bg-amber-500/20 text-amber-400' :
                        'bg-zinc-700 text-zinc-400'
                      }`}>
                        {listing.status}
                      </span>
                      {listing.status === 'pending' ? (
                        <PayNowButton listingId={listing._id} />
                      ) : (
                        <Link href={`/listings/${listing._id}`} className="text-indigo-400 hover:text-indigo-300">View</Link>
                      )}
                      <Link href={`/dashboard/listings/${listing._id}/edit`} className="text-zinc-400 hover:text-white transition-colors">Edit</Link>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <RequireAuth>
      <DashboardContent />
    </RequireAuth>
  )
}
