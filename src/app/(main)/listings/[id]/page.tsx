'use client'

import { use, useEffect, useState, Suspense } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, Clock, Wifi, Zap, Droplets, Shield, Camera, ChevronLeft, Car, Lock, Star, X, CalendarDays, Flag, BadgeCheck, CheckCircle2, Circle, AlertTriangle, Bot } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { api } from '@/lib/api'
import { GradientText } from '@/components/motion/Interactions'
import { useAuth } from '@/context/AuthContext'
import dynamic from 'next/dynamic'

const PanoViewer = dynamic(() => import('@/components/listings/PanoViewer'), { ssr: false })

interface Landlord {
  _id: string
  full_name: string
  verification_status: string
  phone?: string
  trust_summary?: ListerTrustSummary
}

interface ListerTrustSummary {
  rating: number | null
  total_reviews: number
  hidden_fee_reports: number
  unresolved_reports: number
  resolved_reports: number
  active_listings: number
  confirmed_viewings: number
  verification_status: string
  trust_score: number
}

interface ProofRank {
  score: number
  tier: 'High Trust' | 'Strong' | 'Needs Review' | 'Risky'
  reasons: string[]
  warnings: string[]
}

interface Listing {
  _id: string
  title: string
  property_type: string
  address: string
  nearest_university: string
  nearest_gate?: string
  transport_cost?: number
  route_note?: string
  distance_minutes: number
  price_per_year: number
  agency_fee?: number
  agreement_fee?: number
  caution_fee?: number
  service_charge?: number
  other_fees?: number
  total_move_in_cost?: number
  lister_type?: 'direct_owner' | 'landlord' | 'agent'
  availability_date: string
  min_stay_months: number
  rooms_available: number
  bathroom_type: string
  furnishing: string
  gender_policy: string
  amenities: string[]
  house_rules?: string
  room_proof?: Partial<Record<'bedroom' | 'bathroom' | 'kitchen' | 'entrance' | 'water_source' | 'meter', boolean>>
  photos: string[]
  has_360_tour: boolean
  tour_photos?: string[]
  tour_url?: string
  landlord_id: Landlord
  status?: string
  updatedAt?: string
  availability_confirmed_at?: string
  proof_verified?: boolean
  visited_by_spacia?: boolean
  is_demo?: boolean
  suspicious?: boolean
  ai_proof?: {
    score: number
    status: 'not_run' | 'pass' | 'review' | 'fail'
    provider: 'openai' | 'heuristic'
    summary?: string
    warnings?: string[]
  }
  trust_summary?: ListerTrustSummary
  proof_rank?: ProofRank
}

interface Review {
  _id: string
  rating: number
  accuracy_rating: number
  responsiveness_rating: number
  value_rating: number
  safety_rating: number
  comment: string
  hidden_fees_reported?: boolean
  room_matched_photos?: boolean
  safe_area?: boolean
  createdAt: string
  student_id: { _id: string; full_name: string }
}

interface ReviewsResponse {
  reviews: Review[]
  avg: number | null
}

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

const GENDER_LABELS: Record<string, string> = {
  mixed: 'Mixed tenants',
  female_only: 'Female only',
  male_only: 'Male only',
}

const LISTER_LABELS: Record<string, string> = {
  direct_owner: 'Direct property owner',
  landlord: 'Landlord',
  agent: 'Agent',
}

const AMENITY_ICONS: Record<string, React.ElementType> = {
  WiFi: Wifi,
  Generator: Zap,
  'Running water': Droplets,
  Security: Shield,
  CCTV: Lock,
  Parking: Car,
}

const SUB_RATINGS = [
  { key: 'accuracy_rating', label: 'Accuracy' },
  { key: 'responsiveness_rating', label: 'Responsiveness' },
  { key: 'value_rating', label: 'Value' },
  { key: 'safety_rating', label: 'Safety' },
] as const

function formatConfirmedAt(value?: string) {
  if (!value) return 'Availability not confirmed'
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
  if (days <= 0) return 'Confirmed available today'
  if (days === 1) return 'Confirmed available yesterday'
  return `Confirmed available ${days} days ago`
}

function freshnessLabel(value?: string) {
  if (!value) return { label: 'Availability has not been confirmed', tone: 'warn' }
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
  if (days <= 0) return { label: 'Fresh today', tone: 'good' }
  if (days <= 3) return { label: `Fresh ${days} days ago`, tone: 'good' }
  if (days <= 7) return { label: `Checked ${days} days ago`, tone: 'ok' }
  return { label: `Stale: checked ${days} days ago`, tone: 'warn' }
}

function normalizeTourUrl(value?: string) {
  if (!value) return ''

  try {
    const url = new URL(value)
    const host = url.hostname.replace(/^www\./, '')

    if (host === 'my.matterport.com') {
      const modelId = url.searchParams.get('m')
      if (modelId) {
        const embedUrl = new URL('https://my.matterport.com/show/')
        embedUrl.searchParams.set('m', modelId)
        embedUrl.searchParams.set('play', '1')
        embedUrl.searchParams.set('qs', '1')
        return embedUrl.toString()
      }
    }

    if (host === 'kuula.co') {
      if (url.pathname.startsWith('/share/')) {
        url.searchParams.set('fs', '1')
        url.searchParams.set('vr', '0')
      }
      return url.toString()
    }

    return url.toString()
  } catch {
    return value
  }
}

function inspectionScore(listing: Listing, verified: boolean) {
  const proofCount = Object.values(listing.room_proof ?? {}).filter(Boolean).length
  const updatedDays = listing.availability_confirmed_at
    ? Math.floor((Date.now() - new Date(listing.availability_confirmed_at).getTime()) / 86400000)
    : listing.updatedAt ? Math.floor((Date.now() - new Date(listing.updatedAt).getTime()) / 86400000) : 99

  return Math.min(100,
    (verified ? 20 : 0) +
    (listing.total_move_in_cost ? 15 : 0) +
    (listing.photos?.length >= 5 ? 15 : 0) +
    ((listing.tour_photos?.length || listing.has_360_tour) ? 15 : 0) +
    (listing.lister_type === 'direct_owner' || listing.lister_type === 'landlord' ? 10 : 0) +
    (listing.nearest_gate ? 10 : 0) +
    Math.min(15, proofCount * 3) +
    (listing.proof_verified ? 10 : 0) +
    (updatedDays <= 14 ? 10 : 0)
  )
}

function proofTone(rank?: ProofRank) {
  const score = rank?.score ?? 0
  if (score >= 85) return {
    border: 'border-emerald-500/25',
    bg: 'bg-emerald-500/5',
    text: 'text-emerald-300',
    bar: 'bg-emerald-400',
  }
  if (score >= 70) return {
    border: 'border-indigo-500/25',
    bg: 'bg-indigo-500/5',
    text: 'text-indigo-300',
    bar: 'bg-indigo-400',
  }
  if (score >= 50) return {
    border: 'border-amber-500/25',
    bg: 'bg-amber-500/5',
    text: 'text-amber-300',
    bar: 'bg-amber-400',
  }
  return {
    border: 'border-red-500/25',
    bg: 'bg-red-500/5',
    text: 'text-red-300',
    bar: 'bg-red-400',
  }
}

function StarRow({ value, onChange, size = 5 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: size }, (_, i) => i + 1).map((n) => (
        <Star
          key={n}
          className={`w-4 h-4 ${n <= value ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'} ${onChange ? 'cursor-pointer' : ''}`}
          onClick={() => onChange?.(n)}
        />
      ))}
    </div>
  )
}

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { user } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(true)
  const [activePhoto, setActivePhoto] = useState(0)
  const [showTour, setShowTour] = useState(false)

  // Contact
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [safetyAccepted, setSafetyAccepted] = useState(false)
  const [showSafetyGate, setShowSafetyGate] = useState(false)
  const [pendingSafetyAction, setPendingSafetyAction] = useState<'message' | 'viewing' | null>(null)

  // Viewing request
  const [showViewingForm, setShowViewingForm] = useState(false)
  const [viewingDate, setViewingDate] = useState('')
  const [viewingMsg, setViewingMsg] = useState('')
  const [submittingViewing, setSubmittingViewing] = useState(false)
  const [viewingSuccess, setViewingSuccess] = useState(false)

  // Report
  const [showReportModal, setShowReportModal] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reportDetails, setReportDetails] = useState('')
  const [submittingReport, setSubmittingReport] = useState(false)
  const [reportDone, setReportDone] = useState(false)

  // Secure this space
  const [securing, setSecuring] = useState(false)
  const [secureError, setSecureError] = useState('')
  const [secureStatus, setSecureStatus] = useState<'idle' | 'verifying' | 'secured' | 'taken'>('idle')

  // Reviews
  const [reviews, setReviews] = useState<Review[]>([])
  const [avgRating, setAvgRating] = useState<number | null>(null)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewError, setReviewError] = useState('')
  const [newReview, setNewReview] = useState({
    rating: 0,
    accuracy_rating: 0,
    responsiveness_rating: 0,
    value_rating: 0,
    safety_rating: 0,
    room_matched_photos: true,
    safe_area: true,
    hidden_fees_reported: false,
    comment: '',
  })

  useEffect(() => {
    api.listings.getOne(id).then((data) => setListing(data as Listing)).catch(() => {}).finally(() => setLoading(false))
    api.reviews.getForListing(id).then((data) => {
      const result = data as ReviewsResponse
      setReviews(result.reviews)
      setAvgRating(result.avg)
    }).catch(() => {})
  }, [id])

  useEffect(() => {
    if (searchParams.get('review') === '1') setShowReviewForm(true)
  }, [searchParams])

  // Returning from Paystack after securing a space — confirm the deposit landed.
  useEffect(() => {
    const ref = searchParams.get('secure_ref')
    if (!ref) return
    setSecureStatus('verifying')
    api.reservations.verify(ref)
      .then((r) => setSecureStatus(r.secured ? 'secured' : 'taken'))
      .catch(() => setSecureStatus('taken'))
      .finally(() => {
        api.listings.getOne(id).then((data) => setListing(data as Listing)).catch(() => {})
      })
  }, [searchParams, id])

  async function handleSecure() {
    if (!user) { router.push('/login'); return }
    if (!listing) return
    setSecureError('')
    setSecuring(true)
    try {
      const { authorization_url } = await api.reservations.secure(listing._id)
      window.location.href = authorization_url
    } catch (err: unknown) {
      setSecureError(err instanceof Error ? err.message : 'Could not start securing this space')
      setSecuring(false)
    }
  }

  async function submitMessage() {
    if (!user) { router.push('/login'); return }
    if (listing?.landlord_id?._id === user.id) return
    if (!message.trim() || !listing) return
    setSending(true)
    try {
      await api.messages.start({ listing_id: listing._id, recipient_id: listing.landlord_id._id, content: message })
      router.push('/messages')
    } catch {}
    finally { setSending(false) }
  }

  async function handleContact(e: React.FormEvent) {
    e.preventDefault()
    if (!user) { router.push('/login'); return }
    if (!safetyAccepted) {
      setPendingSafetyAction('message')
      setShowSafetyGate(true)
      return
    }
    await submitMessage()
  }

  function startViewingRequest() {
    if (!user) { router.push('/login'); return }
    if (!safetyAccepted) {
      setPendingSafetyAction('viewing')
      setShowSafetyGate(true)
      return
    }
    setShowViewingForm(true)
  }

  async function continueAfterSafetyGate() {
    setSafetyAccepted(true)
    setShowSafetyGate(false)
    const action = pendingSafetyAction
    setPendingSafetyAction(null)

    if (action === 'message') {
      await submitMessage()
      return
    }

    if (action === 'viewing') {
      setShowViewingForm(true)
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user) { router.push('/login'); return }
    setReviewError('')
    const { rating, accuracy_rating, responsiveness_rating, value_rating, safety_rating, comment } = newReview
    if (!rating || !accuracy_rating || !responsiveness_rating || !value_rating || !safety_rating) {
      setReviewError('Please fill in all star ratings')
      return
    }
    if (!comment.trim()) { setReviewError('Please write a comment'); return }
    setSubmittingReview(true)
    try {
      const review = await api.reviews.create(id, newReview) as Review
      setReviews((prev) => [review, ...prev])
      setAvgRating((prev) => prev === null ? rating : (prev * reviews.length + rating) / (reviews.length + 1))
      setShowReviewForm(false)
      setNewReview({
        rating: 0,
        accuracy_rating: 0,
        responsiveness_rating: 0,
        value_rating: 0,
        safety_rating: 0,
        room_matched_photos: true,
        safe_area: true,
        hidden_fees_reported: false,
        comment: '',
      })
    } catch (err: unknown) {
      setReviewError(err instanceof Error ? err.message : 'Failed to submit review')
    } finally {
      setSubmittingReview(false)
    }
  }

  async function handleViewingRequest(e: React.FormEvent) {
    e.preventDefault()
    if (!user) { router.push('/login'); return }
    if (user.role !== 'student' || listing?.landlord_id?._id === user.id) return
    if (!listing || !viewingDate) return
    setSubmittingViewing(true)
    try {
      await api.viewings.request({ listing_id: listing._id, requested_date: viewingDate, message: viewingMsg })
      setViewingSuccess(true)
      setShowViewingForm(false)
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to request viewing')
    } finally {
      setSubmittingViewing(false)
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault()
    if (!user || !listing || !reportReason) return
    setSubmittingReport(true)
    try {
      await api.reports.create({ reported_listing_id: listing._id, reason: reportReason, details: reportDetails })
      setReportDone(true)
    } catch {}
    finally { setSubmittingReport(false) }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950">
        <div className="border-b border-zinc-800 px-4 py-4 bg-zinc-900 sm:px-6">
          <div className="h-5 w-32 animate-pulse rounded bg-zinc-800" />
        </div>
        <div className="max-w-5xl mx-auto px-4 py-6 animate-pulse sm:px-6 sm:py-8">
          <div className="mb-8 h-56 rounded-2xl bg-zinc-800 sm:h-80" />
          <div className="flex flex-col gap-8 lg:flex-row">
            <div className="min-w-0 flex-1">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div className="w-full max-w-xl">
                  <div className="mb-3 h-5 w-28 rounded-full bg-zinc-800" />
                  <div className="mb-3 h-8 w-3/4 rounded bg-zinc-800" />
                  <div className="h-4 w-full rounded bg-zinc-800" />
                </div>
                <div className="h-10 w-28 shrink-0 rounded bg-zinc-800" />
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-zinc-800 py-4 sm:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-20 rounded-xl border border-zinc-800 bg-zinc-900" />
                ))}
              </div>
              <div className="space-y-3 border-t border-zinc-800 py-6">
                <div className="h-5 w-32 rounded bg-zinc-800" />
                <div className="h-4 w-5/6 rounded bg-zinc-800" />
                <div className="h-4 w-2/3 rounded bg-zinc-800" />
              </div>
            </div>
            <div className="hidden w-80 shrink-0 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 lg:block">
              <div className="mb-4 h-5 w-40 rounded bg-zinc-800" />
              <div className="mb-3 h-28 rounded-lg bg-zinc-800" />
              <div className="h-11 rounded-xl bg-zinc-800" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center gap-4">
        <p className="text-zinc-400">Listing not found.</p>
        <Link href="/listings" className="text-indigo-400 hover:text-indigo-300 text-sm">Browse listings</Link>
      </div>
    )
  }

  const verified = listing.landlord_id?.verification_status === 'verified'
  const isOwner = Boolean(user && listing.landlord_id?._id === user.id)
  const canRequestViewing = Boolean(user?.role === 'student' && !isOwner)
  const canSecure = canRequestViewing && listing.status === 'active' && listing.rooms_available > 0
  // Deposit = 2% of annual rent (must match SECURE_DEPOSIT_PCT on the server), rounded to ₦100.
  const secureDeposit = Math.round((listing.price_per_year * 0.02) / 100) * 100
  const securingUnitLabel = listing.rooms_available > 1 ? 'one room' : 'this apartment'
  const alreadyReviewed = reviews.some((r) => r.student_id._id === user?.id)
  const tourPhotos = listing.tour_photos?.length ? listing.tour_photos : []
  const externalTourUrl = normalizeTourUrl(listing.tour_url)
  const hasExternalTour = Boolean(externalTourUrl)
  const hasTour = tourPhotos.length > 0 || hasExternalTour
  const totalMoveInCost = listing.total_move_in_cost ?? (
    listing.price_per_year +
    (listing.agency_fee ?? 0) +
    (listing.agreement_fee ?? 0) +
    (listing.caution_fee ?? 0) +
    (listing.service_charge ?? 0) +
    (listing.other_fees ?? 0)
  )
  const feeRows = [
    { label: 'Annual rent', value: listing.price_per_year },
    { label: 'Agency fee', value: listing.agency_fee ?? 0 },
    { label: 'Agreement fee', value: listing.agreement_fee ?? 0 },
    { label: 'Caution fee', value: listing.caution_fee ?? 0 },
    { label: 'Service charge', value: listing.service_charge ?? 0 },
    { label: 'Other fees', value: listing.other_fees ?? 0 },
  ]
  const fallbackScore = inspectionScore(listing, verified)
  const proofRank = listing.proof_rank ?? {
    score: fallbackScore,
    tier: fallbackScore >= 85 ? 'High Trust' : fallbackScore >= 70 ? 'Strong' : fallbackScore >= 50 ? 'Needs Review' : 'Risky',
    reasons: [],
    warnings: [],
  } satisfies ProofRank
  const proofToneClasses = proofTone(proofRank)
  const trust = listing.landlord_id?.trust_summary ?? listing.trust_summary
  const freshness = freshnessLabel(listing.availability_confirmed_at)
  const riskFlags = [
    verified
      ? { label: 'Verified lister', tone: 'good' }
      : { label: 'Unverified lister', tone: 'warn' },
    (trust?.unresolved_reports ?? 0) === 0
      ? { label: '0 open reports', tone: 'good' }
      : { label: `${trust?.unresolved_reports} open report${trust?.unresolved_reports === 1 ? '' : 's'}`, tone: 'bad' },
    freshness.tone === 'warn'
      ? { label: 'Availability needs caution', tone: 'warn' }
      : { label: freshness.label, tone: 'good' },
    listing.proof_verified
      ? { label: 'Room proof verified', tone: 'good' }
      : { label: 'Room proof not admin-verified', tone: 'warn' },
    (listing.agency_fee ?? 0) === 0
      ? { label: 'No agency fee listed', tone: 'good' }
      : { label: `Agency fee: NGN ${(listing.agency_fee ?? 0).toLocaleString('en-NG')}`, tone: 'warn' },
  ]
  const severeRisk = riskFlags.some((flag) => flag.tone === 'bad')
  const cautionCount = riskFlags.filter((flag) => flag.tone === 'warn').length
  const riskLevel = listing.status === 'flagged' || severeRisk ? 'Needs caution' : cautionCount >= 2 ? 'Review carefully' : 'Lower risk'
  const proofRows = [
    { key: 'bedroom', label: 'Bedroom shown' },
    { key: 'bathroom', label: 'Bathroom shown' },
    { key: 'kitchen', label: 'Kitchen shown' },
    { key: 'entrance', label: 'Compound / entrance shown' },
    { key: 'water_source', label: 'Water source shown' },
    { key: 'meter', label: 'Meter / power setup shown' },
  ] as const

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="min-h-screen bg-zinc-950"
    >
      {/* Uploaded 360° photos — PSV viewer */}
      <AnimatePresence>
      {showTour && tourPhotos.length > 0 && (
        <PanoViewer photos={tourPhotos} title={listing.title} onClose={() => setShowTour(false)} />
      )}
      {/* External tour URL — iframe overlay */}
      {showTour && tourPhotos.length === 0 && hasExternalTour && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black flex flex-col"
          style={{ height: '100dvh' }}
        >
          <div className="flex items-center justify-between px-4 py-3 bg-zinc-900 border-b border-zinc-800">
            <span className="text-sm font-medium text-white">{listing.title} — 3D Tour</span>
            <div className="flex items-center gap-2">
              <a
                href={externalTourUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
              >
                Open tour
              </a>
              <button onClick={() => setShowTour(false)} className="p-1.5 rounded-full hover:bg-zinc-800 transition-colors">
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
          </div>
          <iframe
            src={externalTourUrl}
            title={`${listing.title} 3D Tour`}
            className="flex-1 w-full"
            allow="fullscreen; autoplay; xr-spatial-tracking; gyroscope; accelerometer"
            allowFullScreen
          />
        </motion.div>
      )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="border-b border-zinc-800 px-4 py-4 bg-zinc-900 sm:px-6"
      >
        <Link href="/listings" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white transition-colors w-fit">
          <ChevronLeft className="w-4 h-4" />
          Back to listings
        </Link>
      </motion.div>

      <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        {/* Photo gallery */}
        {listing.photos.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="mb-8"
          >
            <div className="relative rounded-2xl overflow-hidden h-56 bg-zinc-800 mb-2 sm:h-80">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePhoto}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="absolute inset-0"
                >
                  <Image
                    src={listing.photos[activePhoto]}
                    alt={listing.title}
                    fill
                    priority
                    sizes="(min-width: 1024px) 960px, 100vw"
                    className="object-cover"
                  />
                </motion.div>
              </AnimatePresence>
              {hasTour && (
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setShowTour(true)}
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-zinc-900/95 backdrop-blur-sm rounded-full px-4 py-2 text-sm font-medium text-white flex items-center gap-2 border border-zinc-700 hover:bg-zinc-800 transition-colors shadow-lg"
                >
                  <Camera className="w-4 h-4 text-indigo-400" />
                  3D Tour {tourPhotos.length > 1 ? `(${tourPhotos.length} rooms)` : ''}
                </motion.button>
              )}
            </div>
            {listing.photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {listing.photos.map((url, i) => (
                  <motion.button
                    key={url}
                    onClick={() => setActivePhoto(i)}
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.95 }}
                    className={`relative shrink-0 w-20 h-14 rounded-lg overflow-hidden border-2 transition-colors ${i === activePhoto ? 'border-indigo-500' : 'border-transparent'}`}
                  >
                    <Image src={url} alt="" fill sizes="80px" className="object-cover" />
                  </motion.button>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          <div className="relative rounded-2xl h-56 bg-zinc-800 flex items-center justify-center mb-8 sm:h-80">
            {hasTour && (
              <button
                onClick={() => setShowTour(true)}
                className="absolute top-3 left-3 bg-zinc-900/90 backdrop-blur-sm rounded-lg px-3 py-1.5 text-xs font-medium text-indigo-400 flex items-center gap-1.5 border border-zinc-700 hover:bg-zinc-800 transition-colors"
              >
                <Camera className="w-3 h-3" />
                View 360° Tour
              </button>
            )}
            <p className="text-zinc-600 text-sm">No photos yet</p>
          </div>
        )}

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Main content */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col items-start justify-between mb-4 gap-4 sm:flex-row">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  {verified && (
                    <span className="bg-green-500/20 text-green-400 text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1 border border-green-500/30">
                      <Shield className="w-3 h-3" />
                      Verified Landlord
                    </span>
                  )}
                  <span className="bg-indigo-500/20 text-indigo-400 text-xs font-medium px-2 py-0.5 rounded-full border border-indigo-500/30">
                    {TYPE_LABELS[listing.property_type] ?? listing.property_type}
                  </span>
                  {listing.lister_type && (
                    <span className="bg-emerald-500/10 text-emerald-300 text-xs font-medium px-2 py-0.5 rounded-full border border-emerald-500/30">
                      {LISTER_LABELS[listing.lister_type] ?? listing.lister_type}
                    </span>
                  )}
                  {(listing.agency_fee ?? 0) === 0 && (
                    <span className="bg-emerald-500/10 text-emerald-300 text-xs font-medium px-2 py-0.5 rounded-full border border-emerald-500/30">
                      No agency fee
                    </span>
                  )}
                  {listing.proof_verified && (
                    <span className="bg-blue-500/10 text-blue-300 text-xs font-medium px-2 py-0.5 rounded-full border border-blue-500/30">
                      Proof verified
                    </span>
                  )}
                  {listing.visited_by_spacia && (
                    <span className="bg-emerald-500/10 text-emerald-300 text-xs font-medium px-2 py-0.5 rounded-full border border-emerald-500/30">
                      Visited by Spacia
                    </span>
                  )}
                  {listing.is_demo && (
                    <span className="bg-amber-500/10 text-amber-300 text-xs font-medium px-2 py-0.5 rounded-full border border-amber-500/30">
                      Pilot demo
                    </span>
                  )}
                  {listing.suspicious && (
                    <span className="bg-red-500/10 text-red-300 text-xs font-medium px-2 py-0.5 rounded-full border border-red-500/30">
                      Needs review
                    </span>
                  )}
                </div>
                <h1 className="text-2xl font-bold text-white mb-1">{listing.title}</h1>
                <div className="flex items-center gap-4 text-sm text-zinc-400 flex-wrap">
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{listing.address}</span>
                  <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{listing.distance_minutes} min walk to {listing.nearest_university}</span>
                  <span>{formatConfirmedAt(listing.availability_confirmed_at)}</span>
                </div>
                {avgRating !== null && (
                  <div className="flex items-center gap-2 mt-2">
                    <StarRow value={Math.round(avgRating)} />
                    <span className="text-sm text-zinc-400">{avgRating.toFixed(1)} · {reviews.length} review{reviews.length !== 1 ? 's' : ''}</span>
                  </div>
                )}
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <p className="text-2xl font-bold"><GradientText>₦{listing.price_per_year.toLocaleString('en-NG')}</GradientText></p>
                <p className="text-sm text-zinc-400">per year</p>
                <p className="mt-2 text-sm font-semibold text-emerald-400">₦{totalMoveInCost.toLocaleString('en-NG')} move-in</p>
              </div>
            </div>

            {(listing.status === 'flagged' || (trust?.unresolved_reports ?? 0) > 0) && (
              <div className="mb-6 rounded-2xl border border-red-500/25 bg-red-500/10 p-4">
                <div className="flex gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />
                  <div>
                    <p className="text-sm font-semibold text-red-100">
                      {listing.status === 'flagged' ? 'This listing is flagged for review' : 'This listing has an open report'}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-red-100/75">
                      Spacia recommends reviewing the lister profile and avoiding any payment until the issue is cleared.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {listing.is_demo && (
              <div className="mb-6 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4">
                <div className="flex gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                  <div>
                    <p className="text-sm font-semibold text-amber-100">Pilot demo listing</p>
                    <p className="mt-1 text-xs leading-5 text-amber-100/75">
                      This listing is being used to test the Spacia pilot experience. Confirm availability directly before visiting or paying anyone.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="mb-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className={`rounded-2xl border p-4 ${proofToneClasses.border} ${proofToneClasses.bg}`}>
                <div className={`mb-2 flex items-center gap-2 ${proofToneClasses.text}`}>
                  <BadgeCheck className="h-4 w-4" />
                  <span className="text-sm font-semibold">ProofRank</span>
                </div>
                <p className="text-3xl font-bold text-white">{proofRank.score}</p>
                <p className={`mt-1 text-sm font-semibold ${proofToneClasses.text}`}>{proofRank.tier}</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div className={`h-full rounded-full ${proofToneClasses.bar}`} style={{ width: `${proofRank.score}%` }} />
                </div>
              </div>
              <div className={`rounded-2xl border p-4 ${
                freshness.tone === 'good'
                  ? 'border-emerald-500/20 bg-emerald-500/5'
                  : freshness.tone === 'ok'
                  ? 'border-indigo-500/20 bg-indigo-500/5'
                  : 'border-amber-500/20 bg-amber-500/5'
              }`}>
                <div className="mb-2 flex items-center gap-2 text-emerald-300">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm font-semibold">No ghost listing</span>
                </div>
                <p className="text-sm font-semibold text-white">{freshness.label}</p>
                <p className="mt-1 text-xs text-zinc-500">Listings that are not reconfirmed are automatically expired.</p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 md:col-span-2">
                <div className="mb-2 flex items-center gap-2 text-indigo-300">
                  <MapPin className="h-4 w-4" />
                  <span className="text-sm font-semibold">Campus route</span>
                </div>
                <p className="text-sm text-white">
                  {listing.nearest_gate || `${listing.nearest_university} campus`}
                  {listing.transport_cost ? <span className="text-zinc-400"> · about ₦{listing.transport_cost.toLocaleString('en-NG')} transport</span> : null}
                </p>
                <p className="mt-2 text-xs leading-5 text-zinc-500">
                  {listing.route_note || `${listing.distance_minutes} min walk from campus area.`}
                </p>
              </div>
            </div>

            <div className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="font-semibold text-white">Why this ProofRank?</h2>
                  <p className="mt-1 text-sm leading-5 text-zinc-500">
                    Spacia scores listings using lister accountability, proof media, fee transparency, availability freshness, reports, and viewing history.
                  </p>
                </div>
                <span className={`w-fit rounded-full border px-3 py-1 text-xs font-semibold ${proofToneClasses.border} ${proofToneClasses.bg} ${proofToneClasses.text}`}>
                  {proofRank.score}/100
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-300">Positive signals</p>
                  <div className="space-y-2">
                    {(proofRank.reasons.length ? proofRank.reasons : ['Basic listing details available']).map((reason) => (
                      <div key={reason} className="flex items-start gap-2 rounded-xl border border-emerald-500/15 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-100">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                        {reason}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-300">Caution signals</p>
                  <div className="space-y-2">
                    {(proofRank.warnings.length ? proofRank.warnings : ['No major caution signals right now']).map((warning) => (
                      <div key={warning} className="flex items-start gap-2 rounded-xl border border-amber-500/15 bg-amber-500/5 px-3 py-2 text-sm text-amber-100">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                        {warning}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-zinc-800 py-6">
              <h2 className="font-semibold text-white mb-4">Move-in cost breakdown</h2>
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {feeRows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm">
                      <span className="text-zinc-400">{row.label}</span>
                      <span className="font-medium text-white">₦{row.value.toLocaleString('en-NG')}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-emerald-500/20 pt-4">
                  <span className="text-sm font-semibold text-emerald-300">Total before move-in</span>
                  <span className="text-xl font-bold text-white">₦{totalMoveInCost.toLocaleString('en-NG')}</span>
                </div>
              </div>
            </div>

            {/* Quick facts */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-t border-zinc-800">
              {[
                { label: 'Bathroom', value: listing.bathroom_type === 'private' ? 'Private' : 'Shared' },
                { label: 'Furnishing', value: listing.furnishing.replace('_', '-') },
                { label: 'Gender', value: GENDER_LABELS[listing.gender_policy] ?? listing.gender_policy },
                { label: 'Rooms left', value: String(listing.rooms_available) },
              ].map(({ label, value }) => (
                <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
                  <p className="text-xs text-zinc-500 mb-1">{label}</p>
                  <p className="text-sm font-medium text-white capitalize">{value}</p>
                </div>
              ))}
            </div>

            {/* Amenities */}
            {listing.amenities.length > 0 && (
              <div className="border-t border-zinc-800 py-6">
                <h2 className="font-semibold text-white mb-4">Amenities</h2>
                <div className="grid grid-cols-2 gap-3">
                  {listing.amenities.map((a) => {
                    const Icon = AMENITY_ICONS[a] ?? Shield
                    return (
                      <div key={a} className="flex items-center gap-2 text-sm text-zinc-300">
                        <Icon className="w-4 h-4 text-indigo-400" />
                        {a}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="border-t border-zinc-800 py-6">
              <h2 className="font-semibold text-white mb-4">Room proof checklist</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {proofRows.map((item) => {
                  const shown = Boolean(listing.room_proof?.[item.key])
                  const Icon = shown ? CheckCircle2 : Circle
                  return (
                    <div key={item.key} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${shown ? 'border-emerald-500/25 bg-emerald-500/5 text-emerald-300' : 'border-zinc-800 bg-zinc-900 text-zinc-500'}`}>
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </div>
                  )
                })}
              </div>
              {listing.ai_proof?.status && listing.ai_proof.status !== 'not_run' && (
                <div className={`mt-4 rounded-2xl border p-4 ${
                  listing.ai_proof.status === 'pass'
                    ? 'border-emerald-500/25 bg-emerald-500/5'
                    : listing.ai_proof.status === 'fail'
                    ? 'border-red-500/25 bg-red-500/5'
                    : 'border-amber-500/25 bg-amber-500/5'
                }`}>
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950/70 text-indigo-300">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">AI Proof score: {listing.ai_proof.score}/100</p>
                      <p className="mt-1 text-xs leading-5 text-zinc-400">{listing.ai_proof.summary}</p>
                      {Boolean(listing.ai_proof.warnings?.length) && (
                        <p className="mt-2 text-xs text-amber-200">
                          Needs review: {listing.ai_proof.warnings?.slice(0, 2).join('; ')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* House rules */}
            {listing.house_rules && (
              <div className="border-t border-zinc-800 py-6">
                <h2 className="font-semibold text-white mb-3">House rules</h2>
                <p className="text-zinc-400 text-sm leading-relaxed whitespace-pre-line">{listing.house_rules}</p>
              </div>
            )}

            {/* Landlord */}
            <div className="border-t border-zinc-800 py-6">
              <h2 className="font-semibold text-white mb-3">Lister accountability</h2>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-zinc-800 rounded-full flex items-center justify-center text-sm font-medium text-white">
                      {listing.landlord_id?.full_name?.[0] ?? 'L'}
                    </div>
                    <div>
                      <Link
                        href={`/listers/${listing.landlord_id._id}`}
                        className="text-sm font-medium text-white transition-colors hover:text-indigo-300"
                      >
                        {listing.landlord_id?.full_name}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {verified ? (
                          <span className="text-xs text-green-400 flex items-center gap-1"><Shield className="w-3 h-3" />Verified lister</span>
                        ) : (
                          <span className="text-xs text-amber-300 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />Not verified yet</span>
                        )}
                        {listing.lister_type && <span className="text-xs text-zinc-500">{LISTER_LABELS[listing.lister_type] ?? listing.lister_type}</span>}
                      </div>
                    </div>
                  </div>
                  {trust && (
                    <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-4 py-3 text-left sm:text-right">
                      <p className="text-xs text-indigo-300">Lister trust score</p>
                      <p className="text-2xl font-bold text-white">{trust.trust_score}%</p>
                    </div>
                  )}
                </div>

                {trust && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                      <p className="text-xs text-zinc-500">Rating</p>
                      <p className="mt-1 text-sm font-semibold text-white">{trust.rating ? `${trust.rating}/5` : 'No ratings yet'}</p>
                    </div>
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                      <p className="text-xs text-zinc-500">Confirmed viewings</p>
                      <p className="mt-1 text-sm font-semibold text-white">{trust.confirmed_viewings}</p>
                    </div>
                    <div className={`rounded-xl border p-3 ${(trust.unresolved_reports ?? 0) === 0 ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                      <p className="text-xs text-zinc-500">Open reports</p>
                      <p className={`mt-1 text-sm font-semibold ${(trust.unresolved_reports ?? 0) === 0 ? 'text-emerald-300' : 'text-red-300'}`}>{trust.unresolved_reports}</p>
                    </div>
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                      <p className="text-xs text-zinc-500">Active listings</p>
                      <p className="mt-1 text-sm font-semibold text-white">{trust.active_listings}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Reviews */}
            <div className="border-t border-zinc-800 py-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-semibold text-white">
                  Reviews {reviews.length > 0 && <span className="text-zinc-500 font-normal text-sm">({reviews.length})</span>}
                </h2>
                {user?.role === 'student' && !alreadyReviewed && !showReviewForm && (
                  <button
                    onClick={() => setShowReviewForm(true)}
                    className="text-sm text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
                  >
                    Write a review
                  </button>
                )}
              </div>

              {showReviewForm && (
                <form onSubmit={handleReviewSubmit} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-6 space-y-4">
                  <div>
                    <p className="text-sm font-medium text-zinc-300 mb-2">Overall rating</p>
                    <StarRow value={newReview.rating} onChange={(v) => setNewReview((r) => ({ ...r, rating: v }))} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {SUB_RATINGS.map(({ key, label }) => (
                      <div key={key}>
                        <p className="text-xs text-zinc-400 mb-1">{label}</p>
                        <StarRow value={newReview[key]} onChange={(v) => setNewReview((r) => ({ ...r, [key]: v }))} />
                      </div>
                    ))}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300">
                      <input
                        type="checkbox"
                        checked={newReview.room_matched_photos}
                        onChange={(e) => setNewReview((r) => ({ ...r, room_matched_photos: e.target.checked }))}
                        className="h-4 w-4 accent-indigo-500"
                      />
                      Room matched photos
                    </label>
                    <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300">
                      <input
                        type="checkbox"
                        checked={newReview.safe_area}
                        onChange={(e) => setNewReview((r) => ({ ...r, safe_area: e.target.checked }))}
                        className="h-4 w-4 accent-indigo-500"
                      />
                      Area felt safe
                    </label>
                    <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300">
                      <input
                        type="checkbox"
                        checked={newReview.hidden_fees_reported}
                        onChange={(e) => setNewReview((r) => ({ ...r, hidden_fees_reported: e.target.checked }))}
                        className="h-4 w-4 accent-indigo-500"
                      />
                      Hidden fees requested
                    </label>
                  </div>
                  <div>
                    <textarea
                      rows={3}
                      placeholder="Share your experience with this property…"
                      value={newReview.comment}
                      onChange={(e) => setNewReview((r) => ({ ...r, comment: e.target.value }))}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    />
                  </div>
                  {reviewError && <p className="text-sm text-red-400">{reviewError}</p>}
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setShowReviewForm(false)} className="flex-1 border border-zinc-700 text-zinc-400 py-2 rounded-lg text-sm hover:bg-zinc-800 transition-colors">
                      Cancel
                    </button>
                    <button type="submit" disabled={submittingReview} className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50">
                      {submittingReview ? 'Submitting…' : 'Submit review'}
                    </button>
                  </div>
                </form>
              )}

              {reviews.length === 0 ? (
                <p className="text-zinc-500 text-sm">No reviews yet. Be the first to leave one.</p>
              ) : (
                <div className="space-y-5">
                  {reviews.map((r) => (
                    <div key={r._id} className="border-b border-zinc-800 pb-5 last:border-0">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-medium text-white">
                            {r.student_id.full_name[0]}
                          </div>
                          <span className="text-sm font-medium text-white">{r.student_id.full_name}</span>
                        </div>
                        <span className="text-xs text-zinc-500">{new Date(r.createdAt).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })}</span>
                      </div>
                      <StarRow value={r.rating} />
                      <p className="text-sm text-zinc-400 mt-2 leading-relaxed">{r.comment}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-[11px] ${r.room_matched_photos === false ? 'bg-amber-500/10 text-amber-300' : 'bg-green-500/10 text-green-300'}`}>
                          {r.room_matched_photos === false ? 'Photos did not match' : 'Room matched photos'}
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] ${r.safe_area === false ? 'bg-red-500/10 text-red-300' : 'bg-green-500/10 text-green-300'}`}>
                          {r.safe_area === false ? 'Safety concern' : 'Safe area'}
                        </span>
                        {r.hidden_fees_reported && (
                          <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] text-red-300">
                            Hidden fees reported
                          </span>
                        )}
                      </div>
                      <div className="flex gap-4 mt-3">
                        {SUB_RATINGS.map(({ key, label }) => (
                          <div key={key} className="text-xs text-zinc-500">
                            {label}: <span className="text-amber-400">{r[key]}★</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="w-full shrink-0 lg:w-80">
            <div className="min-w-0 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6 sticky top-6">
              {isOwner ? (
                <>
                  <h3 className="font-semibold text-white mb-2">This is your listing</h3>
                  <p className="text-sm text-zinc-400 mb-4">
                    Students will use this page to message you and request viewings.
                  </p>
                  <Link
                    href={`/dashboard/listings/${listing._id}/edit`}
                    className="block w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors text-center"
                  >
                    Edit listing
                  </Link>
                  <Link
                    href="/dashboard/viewings"
                    className="mt-3 block w-full border border-zinc-700 text-zinc-300 py-2.5 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors text-center"
                  >
                    View requests
                  </Link>
                </>
              ) : (
                <>
                  {secureStatus === 'secured' ? (
                    <div className="mb-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
                      <div className="flex items-center gap-2 mb-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                        <h3 className="font-semibold text-white">Space secured</h3>
                      </div>
                      <p className="text-xs leading-5 text-emerald-100/80">
                        {securingUnitLabel === 'this apartment' ? 'This apartment is' : 'A room is'} now off the market and held for you. Your ₦{secureDeposit.toLocaleString('en-NG')} deposit is held safely by Spacia — released to the landlord only after you confirm you have moved in, and refunded if the place is not as described.
                      </p>
                    </div>
                  ) : (canSecure || secureStatus === 'taken' || secureStatus === 'verifying') ? (
                    <div className="mb-5 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-4">
                      <div className="flex items-center gap-2 mb-1.5">
                        <Lock className="w-4 h-4 text-indigo-300" />
                        <h3 className="font-semibold text-white">Secure this space</h3>
                      </div>
                      <p className="text-xs leading-5 text-zinc-400 mb-3">
                        Securing takes <span className="text-white font-medium">{securingUnitLabel} off the market</span> and holds it for you — no one else can book it. You pay a <span className="text-white font-medium">₦{secureDeposit.toLocaleString('en-NG')} refundable deposit</span> (2% of the yearly rent), held safely by Spacia. It counts toward your rent, and you get it back if the place is not as described.
                      </p>
                      {secureStatus === 'taken' && (
                        <p className="mb-2 text-xs text-amber-300">This space was just taken — your deposit is being refunded.</p>
                      )}
                      {secureError && <p className="mb-2 text-xs text-red-400">{secureError}</p>}
                      {canSecure && (
                        <button
                          onClick={handleSecure}
                          disabled={securing || secureStatus === 'verifying'}
                          className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50"
                        >
                          {securing ? 'Starting…' : secureStatus === 'verifying' ? 'Confirming payment…' : user ? 'Secure this space' : 'Log in to secure'}
                        </button>
                      )}
                    </div>
                  ) : null}

                  <h3 className="font-semibold text-white mb-4">Interested? Send a message</h3>
                  <form onSubmit={handleContact} className="space-y-3">
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Hi, I'm interested in this property and would like to arrange a viewing…"
                      className="block w-full max-w-full min-w-0 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    />
                    <button
                      type="submit"
                      disabled={sending || !message.trim()}
                      className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50"
                    >
                      {sending ? 'Sending…' : user ? 'Send message' : 'Log in to contact'}
                    </button>
                  </form>
                  <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2">
                    <p className="text-xs font-semibold text-amber-200">{riskLevel}</p>
                    <p className="mt-1 text-[11px] leading-4 text-amber-100/70">
                      Review the safety check before contacting. Do not pay outside Spacia before inspecting and confirming the room.
                    </p>
                  </div>

                  {/* Request viewing */}
                  <div className="mt-4 pt-4 border-t border-zinc-800">
                    {viewingSuccess ? (
                      <div className="flex items-center gap-2 text-green-400 text-sm justify-center py-1">
                        <CalendarDays className="w-4 h-4" />
                        Viewing request sent!
                      </div>
                    ) : showViewingForm ? (
                      <form onSubmit={handleViewingRequest} className="space-y-3">
                        <p className="text-sm font-medium text-white">Request a viewing</p>
                        <div>
                          <label className="text-xs text-zinc-400 mb-1 block">Preferred date</label>
                          <input
                            type="date"
                            required
                            min={new Date().toISOString().split('T')[0]}
                            value={viewingDate}
                            onChange={(e) => setViewingDate(e.target.value)}
                            className="block w-full max-w-full min-w-0 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-base sm:text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Any message for the landlord? (optional)"
                          value={viewingMsg}
                          onChange={(e) => setViewingMsg(e.target.value)}
                          className="block w-full max-w-full min-w-0 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                        />
                        <div className="flex gap-2">
                          <button type="button" onClick={() => setShowViewingForm(false)} className="flex-1 border border-zinc-700 text-zinc-400 py-2 rounded-lg text-sm hover:bg-zinc-800 transition-colors">
                            Cancel
                          </button>
                          <button type="submit" disabled={submittingViewing} className="flex-1 bg-zinc-700 text-white py-2 rounded-lg text-sm font-medium hover:bg-zinc-600 transition-colors disabled:opacity-50">
                            {submittingViewing ? 'Sending…' : 'Request'}
                          </button>
                        </div>
                      </form>
                    ) : canRequestViewing || !user ? (
                      <button
                        onClick={startViewingRequest}
                        className="w-full flex items-center justify-center gap-2 border border-zinc-700 text-zinc-300 py-2.5 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors"
                      >
                        <CalendarDays className="w-4 h-4" />
                        Request a viewing
                      </button>
                    ) : (
                      <p className="text-center text-sm text-zinc-500">Viewing requests are only available to students.</p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Report listing */}
            {user && !isOwner && (
              <div className="mt-3 text-center">
                <button
                  onClick={() => setShowReportModal(true)}
                  className="text-xs text-zinc-600 hover:text-zinc-400 flex items-center gap-1 mx-auto transition-colors"
                >
                  <Flag className="w-3 h-3" />
                  Report this listing
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
      {showSafetyGate && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="w-full max-w-lg rounded-2xl border border-zinc-700 bg-zinc-900 p-5 shadow-2xl shadow-black/40"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300">Safety check</p>
                <h3 className="mt-2 text-xl font-bold text-white">Review before you continue</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  Spacia uses this check to reduce ghost listings, hidden fees, and unsafe lister interactions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => { setShowSafetyGate(false); setPendingSafetyAction(null) }}
                className="rounded-full border border-zinc-700 p-2 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
                aria-label="Close safety check"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className={`mb-4 rounded-2xl border p-4 ${
              riskLevel === 'Lower risk'
                ? 'border-emerald-500/25 bg-emerald-500/5'
                : riskLevel === 'Review carefully'
                ? 'border-amber-500/25 bg-amber-500/5'
                : 'border-red-500/25 bg-red-500/5'
            }`}>
              <p className="text-sm font-semibold text-white">{riskLevel}</p>
              <p className="mt-1 text-xs leading-5 text-zinc-400">
                Total move-in shown: NGN {totalMoveInCost.toLocaleString('en-NG')}. Confirm this exact amount before paying anything.
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {riskFlags.map((flag) => (
                <div
                  key={flag.label}
                  className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                    flag.tone === 'good'
                      ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-200'
                      : flag.tone === 'bad'
                      ? 'border-red-500/20 bg-red-500/5 text-red-200'
                      : 'border-amber-500/20 bg-amber-500/5 text-amber-200'
                  }`}
                >
                  {flag.tone === 'good' ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                  <span>{flag.label}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-red-500/25 bg-red-500/10 p-4">
              <p className="text-sm font-semibold text-red-200">Payment warning</p>
              <p className="mt-1 text-xs leading-5 text-red-100/80">
                Do not pay inspection, agency, agreement, caution, or booking fees outside Spacia before you inspect the exact room and confirm the lister.
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => { setShowSafetyGate(false); setPendingSafetyAction(null) }}
                className="flex-1 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={continueAfterSafetyGate}
                className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
              >
                I understand, continue
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Report modal */}
      <AnimatePresence>
      {showReportModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 w-full max-w-sm"
          >
            {reportDone ? (
              <div className="text-center py-4">
                <p className="text-white font-semibold mb-1">Report submitted</p>
                <p className="text-zinc-400 text-sm mb-4">Our team will review it shortly. Thanks for keeping Spacia safe.</p>
                <button onClick={() => { setShowReportModal(false); setReportDone(false) }} className="bg-zinc-800 text-white px-5 py-2 rounded-xl text-sm hover:bg-zinc-700 transition-colors">
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleReport}>
                <h3 className="font-semibold text-white mb-4">Report listing</h3>
                <div className="space-y-3 mb-4">
                  <div>
                    <label className="text-xs text-zinc-400 mb-1 block">Reason</label>
                    <select
                      required
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">Select a reason</option>
                      <option value="scam">Scam / fraud</option>
                      <option value="hidden_fee">Hidden agency/agreement fee</option>
                      <option value="wrong_location">Wrong location</option>
                      <option value="already_rented">Already rented</option>
                      <option value="unsafe_agent">Unsafe or suspicious agent</option>
                      <option value="price_changed">Price changed after contact</option>
                      <option value="photos_dont_match">Photos do not match the room</option>
                      <option value="fake_listing">Fake or duplicate listing</option>
                      <option value="misleading">Misleading information</option>
                      <option value="harassment">Harassment</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Additional details (optional)"
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowReportModal(false)} className="flex-1 border border-zinc-700 text-zinc-400 py-2.5 rounded-xl text-sm hover:bg-zinc-800 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={submittingReport || !reportReason} className="flex-1 bg-red-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-red-500 transition-colors disabled:opacity-50">
                    {submittingReport ? 'Submitting…' : 'Submit report'}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  )
}
