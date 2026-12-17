'use client'

import { use, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Bookmark, CalendarDays, Car, Check, Droplets, Flag, Lock, MessageCircle, Phone, Shield, Star, Wifi, X, Zap } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useSWRConfig } from 'swr'
import dynamic from 'next/dynamic'

import RevealLines from '@/components/landing/RevealLines'
import SfMediaStage from '@/components/listings/sf/SfMediaStage'
import SfFeeReceipt from '@/components/listings/sf/SfFeeReceipt'
import SfListingCard from '@/components/listings/sf/SfListingCard'
import type { ListingData } from '@/components/listings/ListingCard'
import { TONE_COLOR, areaFromAddress, freshness as freshnessOf, naira, proofRankOf, proofTone as rankTone, type Tone } from '@/components/listings/sf/listing-utils'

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

function whatsappHref(phone: string, title: string) {
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('0')) digits = `234${digits.slice(1)}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(`Hi, I found "${title}" on Spacia. Is it still available?`)}`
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

function StarRow({ value, onChange, size = 5 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: size }, (_, i) => i + 1).map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${n <= value ? 'fill-[var(--mo-signal)] text-[var(--mo-signal)]' : 'text-ink-muted/50'} ${onChange ? 'cursor-pointer' : ''}`}
          onClick={() => onChange?.(n)}
          aria-hidden={!onChange}
        />
      ))}
    </div>
  )
}

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { user } = useAuth()
  const { mutate } = useSWRConfig()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(true)
  const [showTour, setShowTour] = useState(false)

  // Contact
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [safetyAccepted, setSafetyAccepted] = useState(false)
  const [showSafetyGate, setShowSafetyGate] = useState(false)
  const [pendingSafetyAction, setPendingSafetyAction] = useState<'message' | 'viewing' | 'whatsapp' | null>(null)

  // Saved + similar rooms
  const [saved, setSaved] = useState(false)
  const [savingSave, setSavingSave] = useState(false)
  const [similar, setSimilar] = useState<ListingData[]>([])
  const [showMessage, setShowMessage] = useState(false)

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
  const [secureStatus, setSecureStatus] = useState<'idle' | 'verifying' | 'secured' | 'processing' | 'refunded' | 'refunding' | 'refund_failed' | 'unknown'>('idle')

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
    if (user?.role !== 'student') return
    api.saved.getIds().then(({ ids }) => setSaved(ids.includes(id))).catch(() => {})
  }, [user, id])

  // Similar rooms: same school, this one left out.
  const university = listing?.nearest_university
  useEffect(() => {
    if (!university) return
    api.listings.getAll({ university, sort: 'verified', page: '1' })
      .then((data) => {
        const result = data as { listings: ListingData[] }
        setSimilar(result.listings.filter((l) => l._id !== id).slice(0, 3))
      })
      .catch(() => {})
  }, [university, id])

  async function toggleSave() {
    if (!user) { router.push('/login'); return }
    if (user.role !== 'student' || savingSave) return
    setSavingSave(true)
    try {
      const { saved: now } = await api.saved.toggle(id)
      setSaved(now)
      void mutate('savedIds', undefined)
      void mutate('saved', undefined)
    } catch {}
    finally { setSavingSave(false) }
  }

  function startWhatsApp() {
    if (!user) { router.push('/login'); return }
    if (!safetyAccepted) {
      setPendingSafetyAction('whatsapp')
      setShowSafetyGate(true)
      return
    }
    openWhatsApp()
  }

  function openWhatsApp() {
    const phone = listing?.landlord_id?.phone
    if (!phone || !listing) return
    window.open(whatsappHref(phone, listing.title), '_blank', 'noopener,noreferrer')
  }

  useEffect(() => {
    if (searchParams.get('review') === '1') setShowReviewForm(true)
  }, [searchParams])

  // Returning from Paystack after securing a space — confirm the deposit landed.
  useEffect(() => {
    const ref = searchParams.get('secure_ref')
    if (!ref) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const check = async (remaining: number) => {
      try {
        const result = await api.reservations.verify(ref)
        if (cancelled) return
        const state = result.listing_id === id ? result.state : 'unknown'
        setSecureStatus(state)
        if (state === 'processing' && remaining > 0) timer = setTimeout(() => check(remaining - 1), 3000)
      } catch {
        if (!cancelled) setSecureStatus('unknown')
      }
    }
    setSecureStatus('verifying')
    void check(5)
    return () => { cancelled = true; clearTimeout(timer) }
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
      void mutate('messages', undefined)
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

    if (action === 'whatsapp') {
      openWhatsApp()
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
      void mutate('viewings', undefined)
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
      <div className="mx-auto max-w-[1600px] px-4 pb-24 pt-6 sm:px-6 lg:px-10" aria-busy="true">
        <div className="ls-skeleton h-4 w-40 rounded" />
        <div className="ls-skeleton mt-6 aspect-[4/3.4] rounded-[24px] sm:aspect-[16/9] lg:aspect-auto lg:h-[min(64vh,700px)]" />
        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="ls-skeleton h-3 w-48 rounded" />
            <div className="ls-skeleton h-14 w-4/5 rounded" />
            <div className="ls-skeleton h-4 w-2/3 rounded" />
          </div>
          <div className="ls-skeleton h-72 rounded-[20px] lg:col-span-4 lg:col-start-9" />
        </div>
      </div>
    )
  }

  if (searchParams.get('secure_ref')) {
    const message = {
      idle: 'Checking your deposit…', verifying: 'Checking your deposit…',
      secured: 'Your space is secured.', processing: 'Your deposit is still processing.',
      refunding: 'The room was unavailable. Your refund is processing.',
      refunded: 'Your refund has been processed.', refund_failed: 'Your refund needs attention.',
      unknown: 'We couldn’t confirm your deposit. Check your secured spaces before paying again.',
    }[secureStatus]
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center" role="status">
        <h1 className="text-2xl font-semibold">{message}</h1>
        <Link className="mt-6 inline-block underline" href="/dashboard/secured">View secured spaces</Link>
      </div>
    )
  }

  if (!listing) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-[1600px] flex-col justify-center px-4 sm:px-6 lg:px-10">
        <p className="-rotate-2 font-hand text-3xl text-[var(--mo-signal)]">gone already?</p>
        <h1 className="mt-3 text-[clamp(2.5rem,6vw,5rem)] font-semibold leading-[0.95] tracking-[-0.05em]">This room isn&apos;t listed.</h1>
        <p className="mt-3 max-w-md text-ink-muted">It may have been taken or removed by the lister.</p>
        <Link href="/listings" className="mt-8 w-fit rounded-full bg-[var(--mo-signal)] px-5 py-2.5 text-sm font-semibold text-[var(--mo-on-signal)]">Browse rooms</Link>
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
  const proofRank = proofRankOf(listing, verified)
  const proofRankTone = rankTone(proofRank.score)
  const trust = listing.landlord_id?.trust_summary ?? listing.trust_summary
  const fresh = freshnessOf(listing.availability_confirmed_at)
  const riskFlags: { label: string; tone: Tone }[] = [
    verified
      ? { label: 'Verified lister', tone: 'good' }
      : { label: 'Unverified lister', tone: 'warn' },
    (trust?.unresolved_reports ?? 0) === 0
      ? { label: '0 open reports', tone: 'good' }
      : { label: `${trust?.unresolved_reports} open report${trust?.unresolved_reports === 1 ? '' : 's'}`, tone: 'bad' },
    fresh.tone === 'warn'
      ? { label: 'Availability needs caution', tone: 'warn' }
      : { label: fresh.label, tone: 'good' },
    listing.proof_verified
      ? { label: 'Room proof verified', tone: 'good' }
      : { label: 'Room proof not admin-verified', tone: 'warn' },
    (listing.agency_fee ?? 0) === 0
      ? { label: 'No agency fee listed', tone: 'good' }
      : { label: `Agency fee: ${naira(listing.agency_fee ?? 0)}`, tone: 'warn' },
  ]
  const severeRisk = riskFlags.some((flag) => flag.tone === 'bad')
  const cautionCount = riskFlags.filter((flag) => flag.tone === 'warn').length
  const riskLevel = listing.status === 'flagged' || severeRisk ? 'Needs caution' : cautionCount >= 2 ? 'Review carefully' : 'Lower risk'
  const riskTone: Tone = riskLevel === 'Lower risk' ? 'good' : riskLevel === 'Review carefully' ? 'warn' : 'bad'
  const proofRows = [
    { key: 'bedroom', label: 'Bedroom' },
    { key: 'bathroom', label: 'Bathroom' },
    { key: 'kitchen', label: 'Kitchen' },
    { key: 'entrance', label: 'Compound / entrance' },
    { key: 'water_source', label: 'Water source' },
    { key: 'meter', label: 'Meter / power' },
  ] as const
  const area = areaFromAddress(listing.address)
  const gate = listing.nearest_gate || `${listing.nearest_university} campus`
  const phone = listing.landlord_id?.phone
  const typeLabel = TYPE_LABELS[listing.property_type] ?? listing.property_type
  const facts = [
    { label: 'Walk', value: `${listing.distance_minutes} min`, sub: `to ${gate}` },
    { label: 'Bathroom', value: listing.bathroom_type === 'private' ? 'Private' : 'Shared' },
    { label: 'Furnishing', value: listing.furnishing.replace('_', '-'), cap: true },
    { label: 'Tenants', value: GENDER_LABELS[listing.gender_policy] ?? listing.gender_policy },
    { label: 'Rooms left', value: String(listing.rooms_available) },
    ...(listing.min_stay_months ? [{ label: 'Min stay', value: `${listing.min_stay_months} mo` }] : []),
  ]
  let section = 0
  const tag = () => `[${String(++section).padStart(2, '0')}]`

  const actionPanel = isOwner ? (
    <div>
      <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">●</span> Your listing</p>
      <p className="mt-3 text-ink-muted">Students use this page to message you and request viewings.</p>
      <Link href={`/dashboard/listings/${listing._id}/edit`} className="mt-5 block rounded-full bg-[var(--mo-signal)] py-3 text-center text-sm font-semibold text-[var(--mo-on-signal)] hover:opacity-90">Edit listing</Link>
      <Link href="/dashboard/viewings" className="mt-2 block rounded-full border border-line py-3 text-center text-sm font-medium text-ink hover:border-ink">View requests</Link>
    </div>
  ) : (
    <div>
      {/* Viewing */}
      {viewingSuccess ? (
        <div className="flex items-center gap-3 rounded-full border border-line px-4 py-3 text-sm" style={{ color: 'var(--ls-good)' }}>
          <Check className="h-4 w-4" aria-hidden="true" /> Viewing request sent. Track it in Viewings.
        </div>
      ) : showViewingForm ? (
        <form onSubmit={handleViewingRequest} className="space-y-3">
          <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">●</span> Request a viewing</p>
          <label className="block">
            <span className="font-label text-[10px] uppercase tracking-[0.12em] text-ink-muted">Preferred date</span>
            <input type="date" required min={new Date().toISOString().split('T')[0]} value={viewingDate} onChange={(e) => setViewingDate(e.target.value)} className="ls-box mt-1 [color-scheme:inherit]" />
          </label>
          <textarea rows={2} placeholder="A note for the lister (optional)" value={viewingMsg} onChange={(e) => setViewingMsg(e.target.value)} className="ls-box resize-none" />
          <div className="flex gap-2">
            <button type="button" onClick={() => setShowViewingForm(false)} className="flex-1 rounded-full border border-line py-2.5 text-sm text-ink hover:border-ink">Cancel</button>
            <button type="submit" disabled={submittingViewing} className="flex-1 rounded-full bg-[var(--mo-signal)] py-2.5 text-sm font-semibold text-[var(--mo-on-signal)] disabled:opacity-50">{submittingViewing ? 'Sending…' : 'Send request'}</button>
          </div>
        </form>
      ) : canRequestViewing || !user ? (
        <button type="button" onClick={startViewingRequest} className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--mo-signal)] py-3.5 text-[15px] font-semibold text-[var(--mo-on-signal)] transition hover:opacity-90">
          <CalendarDays className="h-4 w-4" aria-hidden="true" /> Request a viewing
        </button>
      ) : (
        <p className="text-sm text-ink-muted">Viewing requests are for student accounts.</p>
      )}

      <div className={`mt-2 grid gap-2 ${phone ? 'grid-cols-3' : 'grid-cols-2'}`}>
        <button type="button" onClick={() => (user ? setShowMessage((v) => !v) : router.push('/login'))} aria-expanded={showMessage} className={`flex items-center justify-center gap-2 rounded-full border py-2.5 text-sm font-medium transition-colors ${showMessage ? 'border-ink bg-ink text-paper' : 'border-line text-ink hover:border-ink'}`}>
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> Message
        </button>
        {phone && (
          <button type="button" onClick={startWhatsApp} className="flex items-center justify-center gap-2 rounded-full border border-line py-2.5 text-sm font-medium text-ink hover:border-ink">
            <Phone className="h-4 w-4" aria-hidden="true" /> WhatsApp
          </button>
        )}
        <button type="button" onClick={toggleSave} disabled={savingSave || (Boolean(user) && user?.role !== 'student')} aria-pressed={saved} className="flex items-center justify-center gap-2 rounded-full border border-line py-2.5 text-sm font-medium text-ink hover:border-ink disabled:opacity-40">
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-[var(--mo-signal)] text-[var(--mo-signal)]' : ''}`} aria-hidden="true" /> {saved ? 'Saved' : 'Save'}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showMessage && (
          <motion.form
            onSubmit={handleContact}
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="space-y-2 pt-3">
              <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Hi, is this room still available? I'd like to arrange a viewing." className="ls-box resize-none text-base sm:text-sm" />
              <button type="submit" disabled={sending || !message.trim()} className="w-full rounded-full bg-ink py-2.5 text-sm font-semibold text-paper disabled:opacity-40">
                {sending ? 'Sending…' : 'Send message'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Secure this space */}
      {secureStatus === 'secured' ? (
        <div className="mt-6 border-t border-line pt-5">
          <p className="flex items-center gap-2 font-semibold" style={{ color: 'var(--ls-good)' }}><Check className="h-4 w-4" aria-hidden="true" /> Space secured</p>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            {securingUnitLabel === 'this apartment' ? 'This apartment is' : 'A room is'} held for you. Your {naira(secureDeposit)} deposit goes to the landlord only after you confirm move-in, and comes back to you if the place is not as described.
          </p>
        </div>
      ) : canSecure ? (
        <div className="mt-6 border-t border-line pt-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="flex items-center gap-2 font-semibold text-ink"><Lock className="h-4 w-4 text-[var(--mo-signal)]" aria-hidden="true" /> Secure this space</p>
            <p className="font-label text-[11px] uppercase tracking-[0.08em] text-ink tabular-nums">{naira(secureDeposit)}</p>
          </div>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            Take {securingUnitLabel} off the market with a refundable deposit, 2% of the yearly rent. It counts toward your rent.
          </p>
          {secureError && <p className="mt-2 text-sm" style={{ color: 'var(--ls-bad)' }}>{secureError}</p>}
          {canSecure && (
            <button type="button" onClick={handleSecure} disabled={securing || secureStatus === 'verifying'} className="mt-3 w-full rounded-full border border-ink py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-paper disabled:opacity-50">
              {securing ? 'Starting…' : secureStatus === 'verifying' ? 'Confirming…' : 'Secure this space'}
            </button>
          )}
        </div>
      ) : null}

      <p className="mt-5 flex items-start gap-2 text-[13px] leading-5 text-ink-muted">
        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: TONE_COLOR[riskTone] }} aria-hidden="true" />
        <span><span className="text-ink">{riskLevel}.</span> Never pay outside Spacia before you inspect the room.</span>
      </p>
      {user && (
        <button type="button" onClick={() => setShowReportModal(true)} className="mt-3 inline-flex items-center gap-1.5 font-label text-[10px] uppercase tracking-[0.12em] text-ink-muted hover:text-ink">
          <Flag className="h-3 w-3" aria-hidden="true" /> Report this listing
        </button>
      )}
    </div>
  )

  return (
    <div className="pb-28 lg:pb-0">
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
          className="fixed inset-0 z-[90] flex flex-col bg-[#0b0b0a] text-[#f1efe8]"
          style={{ height: '100dvh' }}
        >
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <p className="min-w-0 truncate font-label text-[11px] uppercase tracking-[0.12em] text-[#8e8b83]"><span className="text-[var(--mo-signal)]">360°</span> · {listing.title}</p>
            <div className="flex shrink-0 items-center gap-4">
              <a href={externalTourUrl} target="_blank" rel="noreferrer" className="font-label text-[11px] uppercase tracking-[0.12em] hover:text-[var(--mo-signal)]">[Open tour]</a>
              <button type="button" onClick={() => setShowTour(false)} className="inline-flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.12em] hover:text-[var(--mo-signal)]">
                <X className="h-4 w-4" aria-hidden="true" /> Close
              </button>
            </div>
          </div>
          <iframe
            src={externalTourUrl}
            title={`${listing.title} 3D Tour`}
            className="w-full flex-1"
            allow="fullscreen; autoplay; xr-spatial-tracking; gyroscope; accelerometer"
            allowFullScreen
          />
        </motion.div>
      )}
      </AnimatePresence>

      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <nav aria-label="Breadcrumb" className="flex items-center justify-between gap-4 py-5 font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted">
          <Link href={`/listings${listing.nearest_university ? `?university=${encodeURIComponent(listing.nearest_university)}` : ''}`} className="inline-flex items-center gap-2 hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All rooms
          </Link>
          <p className="hidden min-w-0 truncate sm:block">
            {listing.nearest_university} <span className="text-[var(--mo-signal)]">/</span> {area} <span className="text-[var(--mo-signal)]">/</span> {typeLabel}
          </p>
        </nav>

        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
          <SfMediaStage
            title={listing.title}
            photos={listing.photos}
            hasTour={hasTour}
            tourCount={tourPhotos.length}
            onOpenTour={() => setShowTour(true)}
            route={{ minutes: listing.distance_minutes, gate, university: listing.nearest_university, area }}
          />
        </motion.div>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-10 lg:mt-14 lg:grid-cols-12">
          {/* Title, price and facts */}
          <header className="min-w-0 lg:col-span-7">
            <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              <span className="text-[var(--mo-signal)]">{typeLabel}</span> · {listing.nearest_university} · {area}
            </p>
            <RevealLines
              as="h1"
              immediate
              delay={0.15}
              className="mt-4 font-display text-[clamp(2.4rem,5vw,5rem)] font-semibold leading-[0.95] tracking-[-0.05em] text-ink"
              lines={[listing.title]}
            />
            <p className="mt-4 text-ink-muted">{listing.address}</p>

            <ul className="mt-5 flex flex-wrap gap-2">
              {verified && <Badge tone="good">Verified lister</Badge>}
              {listing.lister_type && <Badge>{LISTER_LABELS[listing.lister_type] ?? listing.lister_type}</Badge>}
              {(listing.agency_fee ?? 0) === 0 && <Badge tone="good">No agency fee</Badge>}
              {listing.proof_verified && <Badge tone="good">Proof verified</Badge>}
              {listing.visited_by_spacia && <Badge tone="good">Visited by Spacia</Badge>}
              {listing.is_demo && <Badge tone="warn">Pilot demo</Badge>}
              {listing.suspicious && <Badge tone="bad">Needs review</Badge>}
              {avgRating !== null && (
                <li className="inline-flex items-center gap-2 px-1 text-sm text-ink-muted">
                  <StarRow value={Math.round(avgRating)} /> {avgRating.toFixed(1)} · {reviews.length} review{reviews.length !== 1 ? 's' : ''}
                </li>
              )}
            </ul>

            <dl className="mt-8 grid grid-cols-2 border-y border-line sm:grid-cols-3 xl:grid-cols-6">
              {facts.map((f, i) => (
                <div key={f.label} className={`py-4 pr-4 ${i % 2 === 1 ? 'pl-4 sm:pl-0' : ''} ${i > 0 ? 'xl:border-l xl:border-line xl:pl-4' : ''} ${i >= 2 ? 'border-t border-line sm:border-t-0' : ''} ${i >= 3 ? 'sm:border-t xl:border-t-0' : ''}`}>
                  <dt className="font-label text-[10px] uppercase tracking-[0.12em] text-ink-muted">{f.label}</dt>
                  <dd className={`mt-1.5 text-lg font-semibold tracking-[-0.02em] text-ink ${f.cap ? 'capitalize' : ''}`}>{f.value}</dd>
                  {f.sub && <dd className="font-label text-[10px] uppercase tracking-[0.08em] text-ink-muted">{f.sub}</dd>}
                </div>
              ))}
            </dl>

            {(listing.status === 'flagged' || (trust?.unresolved_reports ?? 0) > 0) && (
              <Notice tone="bad" title={listing.status === 'flagged' ? 'This listing is flagged for review' : 'This listing has an open report'}>
                Check the lister profile and avoid any payment until the issue is cleared.
              </Notice>
            )}
            {listing.is_demo && (
              <Notice tone="warn" title="Pilot demo listing">
                Used to test the Spacia pilot. Confirm availability directly before visiting or paying anyone.
              </Notice>
            )}
          </header>

          {/* Sticky price and actions */}
          <aside id="enquire" className="min-w-0 scroll-mt-24 lg:col-span-4 lg:col-start-9 lg:row-span-2">
            <div className="lg:sticky lg:top-[92px]">
              <div className="rounded-[20px] border border-line bg-paper-2/60 p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted">Rent per year</p>
                  <p className="flex items-center gap-1.5 font-label text-[10px] uppercase tracking-[0.1em]" style={{ color: TONE_COLOR[fresh.tone] }}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> {fresh.label}
                  </p>
                </div>
                <p className="mt-2 text-[clamp(2.4rem,3.6vw,3.25rem)] font-semibold leading-none tracking-[-0.05em] tabular-nums text-ink">{naira(listing.price_per_year)}</p>
                <a href="#cost" className="mt-3 flex items-baseline gap-2 font-label text-[11px] uppercase tracking-[0.06em] text-ink-muted hover:text-ink">
                  <span className="shrink-0">Total move-in</span>
                  <span className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-current opacity-50" aria-hidden="true" />
                  <span className="shrink-0 tabular-nums text-ink">{naira(totalMoveInCost)}</span>
                </a>
                <div className="mt-6">{actionPanel}</div>
              </div>
            </div>
          </aside>

          {/* Sections */}
          <div className="min-w-0 lg:col-span-7">
            <Section id="cost" tag={tag()} title={<>Every naira, <em className="font-editorial font-normal italic text-[var(--mo-signal)]">upfront</em>.</>}>
              <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <p className="max-w-sm text-ink-muted">
                  Rent and every fee the lister has declared, with the total you pay before you get the keys. Anything else asked for later is worth reporting.
                </p>
                <SfFeeReceipt title={listing.title} rows={feeRows} total={totalMoveInCost} />
              </div>
            </Section>

            <Section id="walk" tag={tag()} title={<>The walk <em className="font-editorial font-normal italic text-[var(--mo-signal)]">to</em> {listing.nearest_university}.</>}>
              <dl className="grid gap-px overflow-hidden rounded-[16px] border border-line bg-[var(--sp-line)] sm:grid-cols-3">
                <Spec label="Nearest gate" value={gate} />
                <Spec label="On foot" value={`${listing.distance_minutes} min`} />
                <Spec label="Transport" value={listing.transport_cost ? `About ${naira(listing.transport_cost)}` : 'Walkable'} />
              </dl>
              {listing.route_note && <p className="mt-4 max-w-xl text-ink-muted">{listing.route_note}</p>}
            </Section>

            <Section id="proof" tag={tag()} title={<>What&apos;s <em className="font-editorial font-normal italic text-[var(--mo-signal)]">been</em> checked.</>}>
              <div className="grid gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12">
                <div>
                  <p className="font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted">ProofRank</p>
                  <p className="mt-1 text-[5.5rem] font-semibold leading-[0.85] tracking-[-0.06em] tabular-nums text-ink">{proofRank.score}</p>
                  <p className="mt-2 font-editorial text-2xl italic" style={{ color: proofRankTone === 'ok' ? 'var(--mo-signal)' : TONE_COLOR[proofRankTone] }}>{proofRank.tier}</p>
                  <div className="mt-3 h-1 w-40 overflow-hidden rounded-full bg-[var(--sp-line)]">
                    <motion.div className="h-full origin-left rounded-full bg-[var(--mo-signal)]" initial={{ scaleX: 0 }} whileInView={{ scaleX: proofRank.score / 100 }} viewport={{ once: true }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted">Shown in photos</p>
                  <ul className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                    {proofRows.map((item) => {
                      const shown = Boolean(listing.room_proof?.[item.key])
                      return (
                        <li key={item.key} className={`flex items-center gap-3 border-b border-line py-2.5 text-[15px] ${shown ? 'text-ink' : 'text-ink-muted line-through decoration-ink-muted/40'}`}>
                          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${shown ? 'bg-[var(--mo-signal)] text-[var(--mo-on-signal)]' : 'border border-line'}`} aria-hidden="true">
                            {shown && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                          {item.label}
                          <span className="sr-only">{shown ? 'shown' : 'not shown'}</span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>

              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                <SignalList title="In its favour" tone="good" items={proofRank.reasons.length ? proofRank.reasons : ['Basic listing details available']} />
                <SignalList title="Worth checking" tone="warn" items={proofRank.warnings.length ? proofRank.warnings : ['No major caution signals right now']} />
              </div>
              {listing.ai_proof?.status && listing.ai_proof.status !== 'not_run' && (
                <p className="mt-6 border-t border-line pt-4 text-sm leading-6 text-ink-muted">
                  <span className="font-label text-[10px] uppercase tracking-[0.12em] text-ink">Photo check {listing.ai_proof.score}/100</span>
                  {listing.ai_proof.summary ? ` · ${listing.ai_proof.summary}` : ''}
                  {Boolean(listing.ai_proof.warnings?.length) && (
                    <span className="block" style={{ color: 'var(--ls-warn)' }}>Needs review: {listing.ai_proof.warnings?.slice(0, 2).join('; ')}</span>
                  )}
                </p>
              )}
            </Section>

            {(listing.amenities.length > 0 || listing.house_rules) && (
              <Section id="place" tag={tag()} title={<>The <em className="font-editorial font-normal italic text-[var(--mo-signal)]">place</em>.</>}>
                {listing.amenities.length > 0 && (
                  <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                    {listing.amenities.map((a) => {
                      const Icon = AMENITY_ICONS[a] ?? Shield
                      return (
                        <li key={a} className="flex items-center gap-3 border-b border-line py-3 text-[15px] text-ink">
                          <Icon className="h-4 w-4 text-[var(--mo-signal)]" aria-hidden="true" />
                          {a}
                        </li>
                      )
                    })}
                  </ul>
                )}
                {listing.house_rules && (
                  <div className="mt-8">
                    <p className="font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted">House rules</p>
                    <p className="mt-3 max-w-2xl whitespace-pre-line leading-7 text-ink">{listing.house_rules}</p>
                  </div>
                )}
              </Section>
            )}

            <Section id="lister" tag={tag()} title={<>Who&apos;s <em className="font-editorial font-normal italic text-[var(--mo-signal)]">behind</em> it.</>}>
              <div className="flex flex-wrap items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-xl font-semibold text-paper">
                    {listing.landlord_id?.full_name?.[0] ?? 'L'}
                  </span>
                  <div>
                    <Link href={`/listers/${listing.landlord_id._id}`} className="text-xl font-semibold tracking-[-0.02em] text-ink decoration-[var(--mo-signal)] decoration-2 underline-offset-4 hover:underline">
                      {listing.landlord_id?.full_name}
                    </Link>
                    <p className="mt-1 font-label text-[11px] uppercase tracking-[0.1em]" style={{ color: verified ? 'var(--ls-good)' : 'var(--ls-warn)' }}>
                      {verified ? 'Verified' : 'Not verified yet'}
                      {listing.lister_type && <span className="text-ink-muted"> · {LISTER_LABELS[listing.lister_type] ?? listing.lister_type}</span>}
                    </p>
                  </div>
                </div>
                {trust && (
                  <p className="text-right">
                    <span className="block font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted">Lister trust</span>
                    <span className="text-4xl font-semibold tracking-[-0.04em] tabular-nums text-ink">{trust.trust_score}%</span>
                  </p>
                )}
              </div>
              {trust && (
                <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[16px] border border-line bg-[var(--sp-line)] sm:grid-cols-4">
                  <Spec label="Rating" value={trust.rating ? `${trust.rating}/5` : 'None yet'} />
                  <Spec label="Viewings done" value={String(trust.confirmed_viewings)} />
                  <Spec label="Open reports" value={String(trust.unresolved_reports)} tone={(trust.unresolved_reports ?? 0) === 0 ? 'good' : 'bad'} />
                  <Spec label="Active listings" value={String(trust.active_listings)} />
                </dl>
              )}
            </Section>

            <Section id="reviews" tag={tag()} title={<>From <em className="font-editorial font-normal italic text-[var(--mo-signal)]">students</em>.</>} action={
              user?.role === 'student' && !alreadyReviewed && !showReviewForm ? (
                <button type="button" onClick={() => setShowReviewForm(true)} className="font-label text-[11px] uppercase tracking-[0.12em] text-[var(--mo-signal)] hover:underline">[Write a review]</button>
              ) : null
            }>
              {showReviewForm && (
                <form onSubmit={handleReviewSubmit} className="mb-8 space-y-5 rounded-[20px] border border-line p-5 sm:p-6">
                  <div>
                    <p className="font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted">Overall</p>
                    <div className="mt-2"><StarRow value={newReview.rating} onChange={(v) => setNewReview((r) => ({ ...r, rating: v }))} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {SUB_RATINGS.map(({ key, label }) => (
                      <div key={key}>
                        <p className="font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted">{label}</p>
                        <div className="mt-2"><StarRow value={newReview[key]} onChange={(v) => setNewReview((r) => ({ ...r, [key]: v }))} /></div>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-6">
                    <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" className="ls-check" checked={newReview.room_matched_photos} onChange={(e) => setNewReview((r) => ({ ...r, room_matched_photos: e.target.checked }))} /> Room matched photos</label>
                    <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" className="ls-check" checked={newReview.safe_area} onChange={(e) => setNewReview((r) => ({ ...r, safe_area: e.target.checked }))} /> Area felt safe</label>
                    <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" className="ls-check" checked={newReview.hidden_fees_reported} onChange={(e) => setNewReview((r) => ({ ...r, hidden_fees_reported: e.target.checked }))} /> Hidden fees requested</label>
                  </div>
                  <textarea rows={3} placeholder="How was the room, the lister and the area?" value={newReview.comment} onChange={(e) => setNewReview((r) => ({ ...r, comment: e.target.value }))} className="ls-box resize-none" />
                  {reviewError && <p className="text-sm" style={{ color: 'var(--ls-bad)' }}>{reviewError}</p>}
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setShowReviewForm(false)} className="flex-1 rounded-full border border-line py-2.5 text-sm text-ink hover:border-ink">Cancel</button>
                    <button type="submit" disabled={submittingReview} className="flex-1 rounded-full bg-[var(--mo-signal)] py-2.5 text-sm font-semibold text-[var(--mo-on-signal)] disabled:opacity-50">{submittingReview ? 'Submitting…' : 'Submit review'}</button>
                  </div>
                </form>
              )}

              {reviews.length === 0 ? (
                <p className="text-ink-muted">No reviews yet. Students who view this room can leave one.</p>
              ) : (
                <ul>
                  {reviews.map((r) => (
                    <li key={r._id} className="border-t border-line py-6 first:border-t-0 first:pt-0">
                      <div className="flex items-baseline justify-between gap-4">
                        <p className="font-semibold text-ink">{r.student_id.full_name}</p>
                        <p className="font-label text-[10px] uppercase tracking-[0.12em] text-ink-muted">{new Date(r.createdAt).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })}</p>
                      </div>
                      <div className="mt-2"><StarRow value={r.rating} /></div>
                      <p className="mt-3 max-w-2xl leading-7 text-ink">{r.comment}</p>
                      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-label text-[10px] uppercase tracking-[0.1em]">
                        <span style={{ color: r.room_matched_photos === false ? 'var(--ls-warn)' : 'var(--ls-good)' }}>{r.room_matched_photos === false ? 'Photos did not match' : 'Matched photos'}</span>
                        <span style={{ color: r.safe_area === false ? 'var(--ls-bad)' : 'var(--ls-good)' }}>{r.safe_area === false ? 'Safety concern' : 'Safe area'}</span>
                        {r.hidden_fees_reported && <span style={{ color: 'var(--ls-bad)' }}>Hidden fees reported</span>}
                        {SUB_RATINGS.map(({ key, label }) => (
                          <span key={key} className="text-ink-muted">{label} {r[key]}/5</span>
                        ))}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </div>

        {similar.length > 0 && (
          <section aria-labelledby="similar" className="mt-8 border-t border-line py-16 lg:py-24">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">[+]</span> Also near {listing.nearest_university}</p>
                <h2 id="similar" className="mt-3 text-[clamp(2.2rem,4.5vw,4rem)] font-semibold leading-[0.95] tracking-[-0.05em] text-ink">
                  Similar <em className="font-editorial font-normal italic text-[var(--mo-signal)]">rooms</em>.
                </h2>
              </div>
              <Link href={`/listings?university=${encodeURIComponent(listing.nearest_university)}`} className="font-label text-[11px] uppercase tracking-[0.12em] text-ink hover:text-[var(--mo-signal)]">[See all →]</Link>
            </div>
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.15 }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
              className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
            >
              {similar.map((l, i) => <SfListingCard key={l._id} listing={l} index={i} />)}
            </motion.div>
          </section>
        )}
      </div>

      {/* Mobile enquiry bar */}
      {!isOwner && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">{naira(listing.price_per_year)}<span className="text-xs font-normal text-ink-muted"> /yr</span></p>
              <p className="mt-1 truncate font-label text-[10px] uppercase tracking-[0.08em] text-ink-muted">{naira(totalMoveInCost)} move-in</p>
            </div>
            <button type="button" onClick={toggleSave} aria-label={saved ? 'Remove from saved' : 'Save listing'} aria-pressed={saved} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-ink">
              <Bookmark className={`h-4 w-4 ${saved ? 'fill-[var(--mo-signal)] text-[var(--mo-signal)]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                startViewingRequest()
                document.getElementById('enquire')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className="shrink-0 rounded-full bg-[var(--mo-signal)] px-5 py-3 text-sm font-semibold text-[var(--mo-on-signal)]"
            >
              Request viewing
            </button>
          </div>
        </div>
      )}

      <AnimatePresence>
      {showSafetyGate && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:px-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="safety-title"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[24px] border border-line bg-paper p-6 text-ink shadow-2xl sm:rounded-[24px]"
          >
            <div className="flex items-start justify-between gap-4">
              <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">[!]</span> Before you continue</p>
              <button type="button" onClick={() => { setShowSafetyGate(false); setPendingSafetyAction(null) }} className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-ink" aria-label="Close safety check">[X]</button>
            </div>
            <h3 id="safety-title" className="mt-3 text-3xl font-semibold leading-[1] tracking-[-0.04em]">
              <span style={{ color: TONE_COLOR[riskTone] }}>{riskLevel}</span>.
            </h3>
            <p className="mt-3 text-ink-muted">
              Total move-in shown is <span className="font-semibold text-ink">{naira(totalMoveInCost)}</span>. Confirm this exact amount before paying anything.
            </p>
            <ul className="mt-5 border-t border-line">
              {riskFlags.map((flag) => (
                <li key={flag.label} className="flex items-center gap-3 border-b border-line py-2.5 text-[15px]">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: TONE_COLOR[flag.tone] }} aria-hidden="true" />
                  {flag.label}
                </li>
              ))}
            </ul>
            <p className="mt-5 rounded-[14px] border p-4 text-sm leading-6" style={{ borderColor: 'var(--ls-bad)', color: 'var(--sp-ink)' }}>
              <span className="font-semibold" style={{ color: 'var(--ls-bad)' }}>Don&apos;t pay outside Spacia</span> for inspection, agency, agreement, caution or booking until you have seen the exact room and confirmed the lister.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
              <button type="button" onClick={() => { setShowSafetyGate(false); setPendingSafetyAction(null) }} className="flex-1 rounded-full border border-line py-3 text-sm font-medium text-ink hover:border-ink">Cancel</button>
              <button type="button" onClick={continueAfterSafetyGate} className="flex-1 rounded-full bg-[var(--mo-signal)] py-3 text-sm font-semibold text-[var(--mo-on-signal)]">I understand, continue</button>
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
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:px-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Report listing"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rounded-t-[24px] border border-line bg-paper p-6 text-ink sm:rounded-[24px]"
          >
            {reportDone ? (
              <div className="py-2">
                <p className="text-2xl font-semibold tracking-[-0.03em]">Report sent.</p>
                <p className="mt-2 text-ink-muted">Our team will review it shortly. Thanks for keeping Spacia safe.</p>
                <button type="button" onClick={() => { setShowReportModal(false); setReportDone(false) }} className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper">Close</button>
              </div>
            ) : (
              <form onSubmit={handleReport}>
                <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">[!]</span> Report listing</p>
                <h3 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">What&apos;s wrong?</h3>
                <div className="mt-5 space-y-3">
                  <select required value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="ls-box" aria-label="Reason">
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
                  <textarea rows={3} placeholder="Details (optional)" value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} className="ls-box resize-none" />
                </div>
                <div className="mt-5 flex gap-2">
                  <button type="button" onClick={() => setShowReportModal(false)} className="flex-1 rounded-full border border-line py-2.5 text-sm text-ink hover:border-ink">Cancel</button>
                  <button type="submit" disabled={submittingReport || !reportReason} className="flex-1 rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-50" style={{ background: 'var(--ls-bad)' }}>
                    {submittingReport ? 'Sending…' : 'Send report'}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  )
}

function Section({ id, tag, title, action, children }: { id: string; tag: string; title: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t border-line py-12 first:border-t-0 first:pt-2 lg:py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">{tag}</span></p>
          <h2 id={`${id}-title`} className="mt-3 text-[clamp(2rem,3.6vw,3.25rem)] font-semibold leading-[0.95] tracking-[-0.045em] text-ink">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function Spec({ label, value, tone }: { label: string; value: string; tone?: Tone }) {
  return (
    <div className="bg-paper p-4">
      <dt className="font-label text-[10px] uppercase tracking-[0.12em] text-ink-muted">{label}</dt>
      <dd className="mt-1.5 text-lg font-semibold tracking-[-0.02em]" style={{ color: tone ? TONE_COLOR[tone] : 'var(--sp-ink)' }}>{value}</dd>
    </div>
  )
}

function Badge({ children, tone }: { children: React.ReactNode; tone?: Tone }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 font-label text-[10px] uppercase tracking-[0.1em] text-ink">
      {tone && <span className="h-1.5 w-1.5 rounded-full" style={{ background: TONE_COLOR[tone] }} aria-hidden="true" />}
      {children}
    </li>
  )
}

function Notice({ tone, title, children }: { tone: Tone; title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 border-l-2 py-1 pl-4" style={{ borderColor: TONE_COLOR[tone] }}>
      <p className="font-semibold" style={{ color: TONE_COLOR[tone] }}>{title}</p>
      <p className="mt-1 text-sm leading-6 text-ink-muted">{children}</p>
    </div>
  )
}

function SignalList({ title, tone, items }: { title: string; tone: Tone; items: string[] }) {
  return (
    <div>
      <p className="font-label text-[10px] uppercase tracking-[0.14em]" style={{ color: TONE_COLOR[tone] }}>{tone === 'good' ? '+' : '!'} {title}</p>
      <ul className="mt-2">
        {items.map((item) => (
          <li key={item} className="border-b border-line py-2.5 text-[15px] leading-6 text-ink">{item}</li>
        ))}
      </ul>
    </div>
  )
}
