'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronLeft, Shield, Clock, CheckCircle, XCircle, Upload, X, Camera, RefreshCw, CheckCircle2, Circle } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import { api } from '@/lib/api'

interface VerificationStatus {
  verification_status: 'unverified' | 'pending' | 'verified' | 'suspended'
  verification_note?: string
  verification_method?: 'in_person' | 'automated'
  pilot_available?: boolean
  automated_available?: boolean
  email_verified: boolean
  cac_number?: string
  verification_levels?: Array<{ key: string; label: string; passed: boolean }>
}

const inputClass = "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
const labelClass = "block text-sm font-medium text-zinc-300 mb-1"

function StatusBadge({ status }: { status: string }) {
  if (status === 'verified') return (
    <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 rounded-2xl p-5">
      <CheckCircle className="w-6 h-6 text-[var(--ls-good)] shrink-0" />
      <div>
        <p className="font-semibold text-ink">You are verified</p>
        <p className="text-sm text-zinc-300 mt-0.5">Your account has been reviewed and approved. Your listings show the verified badge.</p>
      </div>
    </div>
  )
  if (status === 'pending') return (
    <div className="flex items-center gap-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5">
      <Clock className="w-6 h-6 text-[var(--ls-warn)] shrink-0" />
      <div>
        <p className="font-semibold text-ink">Verification under review</p>
        <p className="text-sm text-zinc-300 mt-0.5">We&apos;ve received your documents and are reviewing them. This usually takes 1–2 business days.</p>
      </div>
    </div>
  )
  if (status === 'suspended') return (
    <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-2xl p-5">
      <XCircle className="w-6 h-6 text-[var(--ls-bad)] shrink-0" />
      <div>
        <p className="font-semibold text-ink">Verification rejected</p>
        <p className="text-sm text-zinc-300 mt-0.5">Your documents were not accepted. Please resubmit with valid documents.</p>
      </div>
    </div>
  )
  return null
}

function SelfieCapture({ onCapture }: { onCapture: (base64: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [streaming, setStreaming] = useState(false)
  const [captured, setCaptured] = useState<string | null>(null)
  const [cameraError, setCameraError] = useState('')
  const streamRef = useRef<MediaStream | null>(null)

  async function startCamera() {
    setCameraError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported on this browser. Use Chrome, Safari, or Edge on a secure HTTPS connection.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
      streamRef.current = stream
      setStreaming(true)
    } catch (err) {
      const name = err instanceof DOMException ? err.name : ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError('Camera permission was blocked. Allow camera access in your browser settings and try again.')
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError('No camera was found on this device.')
      } else {
        setCameraError('Could not access camera. Use HTTPS, close other apps using the camera, then try again.')
      }
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    setStreaming(false)
  }

  function capture() {
    if (!videoRef.current || !canvasRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    const base64 = canvas.toDataURL('image/jpeg', 0.85).split(',')[1]
    setCaptured(canvas.toDataURL('image/jpeg', 0.85))
    onCapture(base64)
    stopCamera()
  }

  function retake() {
    setCaptured(null)
    onCapture('')
    startCamera()
  }

  useEffect(() => {
    if (!streaming || !videoRef.current || !streamRef.current) return

    const video = videoRef.current
    video.srcObject = streamRef.current
    video.play().catch(() => {
      setCameraError('Camera opened, but video playback was blocked. Tap Access camera again.')
      stopCamera()
    })
  }, [streaming])

  useEffect(() => () => { streamRef.current?.getTracks().forEach((t) => t.stop()) }, [])

  return (
    <div className="flex flex-col items-center">
      <canvas ref={canvasRef} className="hidden" />

      {captured ? (
        <div className="relative w-full max-w-xs">
          <Image src={captured} alt="Selfie" width={320} height={320} unoptimized className="w-full rounded-2xl border-2 border-green-500/50" />
          <div className="absolute top-2 right-2 w-7 h-7 bg-green-500 rounded-full flex items-center justify-center">
            <CheckCircle className="w-4 h-4 text-white" />
          </div>
          <button
            type="button"
            onClick={retake}
            className="mt-3 w-full flex items-center justify-center gap-2 border border-zinc-700 text-zinc-400 py-2 rounded-xl text-sm hover:bg-zinc-800 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Retake
          </button>
        </div>
      ) : streaming ? (
        <div className="w-full max-w-xs">
          <video ref={videoRef} className="w-full rounded-2xl border border-zinc-700" autoPlay muted playsInline />
          <button
            type="button"
            onClick={capture}
            className="mt-3 w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors"
          >
            <Camera className="w-4 h-4" />
            Take photo
          </button>
        </div>
      ) : (
        <div className="w-full">
          {cameraError && (
            <p className="text-xs text-red-400 mb-3 text-center">{cameraError}</p>
          )}
          <button
            type="button"
            onClick={startCamera}
            className="w-full flex flex-col items-center justify-center border-2 border-dashed border-zinc-700 rounded-xl p-8 hover:border-indigo-500 transition-colors"
          >
            <Camera className="w-8 h-8 text-zinc-600 mb-2" />
            <p className="text-sm text-zinc-400">Access camera</p>
            <p className="text-xs text-zinc-600 mt-1">Make sure your face is well lit</p>
          </button>
        </div>
      )}
    </div>
  )
}

function VerifyContent() {
  const [status, setStatus] = useState<VerificationStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [ninName, setNinName] = useState('')

  const [nin, setNin] = useState('')
  const [cacNumber, setCacNumber] = useState('')
  const [docs, setDocs] = useState<File[]>([])
  const [selfieBase64, setSelfieBase64] = useState('')
  const [consent, setConsent] = useState(false)

  useEffect(() => {
    api.verification.getStatus().then((data) => {
      const d = data as VerificationStatus
      setStatus(d)
      if (d.cac_number) setCacNumber(d.cac_number)
    }).catch(() => setError('Could not load your status. Please refresh.')).finally(() => setLoading(false))
  }, [])

  // Verification links commonly open in a second tab. Keep the form intact on return.
  useEffect(() => {
    if (status?.email_verified !== false) return
    let active = true
    async function refreshEmail() {
      try {
        const result = await api.verification.getStatus() as VerificationStatus
        if (active && result.email_verified) {
          setStatus(prev => prev && { ...prev, email_verified: true })
        }
      } catch { /* Keep the last known status until the next focus. */ }
    }
    window.addEventListener('focus', refreshEmail)
    return () => {
      active = false
      window.removeEventListener('focus', refreshEmail)
    }
  }, [status?.email_verified])

  async function requestReview() {
    if (!window.confirm('I consent to Spacia checking my original ID and property authorisation in person and recording the result.')) return
    setSubmitting(true)
    setError('')
    try {
      await api.verification.requestInPerson()
      setStatus(prev => prev ? { ...prev, verification_status: 'pending', verification_method: 'in_person', verification_levels: undefined } : null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not request review.')
    } finally { setSubmitting(false) }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (docs.length + files.length > 3 || files.some(f => f.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png'].includes(f.type))) {
      setError('Use up to three JPG or PNG files, 5 MB each.')
      return
    }
    setError('')
    setDocs([...docs, ...files])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!nin.trim()) { setError('NIN is required'); return }
    if (!selfieBase64) { setError('Please take a selfie for facial verification'); return }
    if (docs.length === 0) { setError('Upload at least one document'); return }
    setError('')
    setSubmitting(true)
    try {
      const form = new FormData()
      form.set('nin', nin.trim())
      form.set('cac_number', cacNumber)
      form.set('selfie', selfieBase64)
      form.set('consent', consent ? 'yes' : 'no')
      docs.forEach(file => form.append('documents', file))
      const result = await api.verification.submit(form)
      setNin('')
      setDocs([])
      setSelfieBase64('')
      setSuccess(true)
      if (result.nin_name) setNinName(result.nin_name)
      setStatus((prev) => prev ? { ...prev, verification_status: 'pending', verification_method: 'automated', verification_levels: undefined } : null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed')
    } finally { setSubmitting(false) }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const isLocked = status?.verification_status === 'verified' || status?.verification_status === 'pending'

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-2xl mx-auto px-6 py-8">
        <Link href="/dashboard" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-6 w-fit transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Back to dashboard
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center">
            <Shield className="w-5 h-5 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">Get verified</h1>
        </div>
        <p className="text-zinc-400 text-sm mb-8">Verification is required to publish rooms.</p>

        {status && status.verification_status !== 'unverified' && (
          <div className="mb-8">
            {status.verification_status === 'pending' && status.verification_method === 'in_person' ? (
              <p role="status" className="text-ink">In-person review requested. Bring your original photo ID and property authorisation to your meeting with Spacia.</p>
            ) : <StatusBadge status={status.verification_status} />}
            {status.verification_status === 'verified' && <Link className="mt-4 block underline" href="/dashboard/listings/new">Create a listing</Link>}
            {status.verification_note && (
              <p className="text-sm text-zinc-400 mt-3 px-1">Admin note: {status.verification_note}</p>
            )}
          </div>
        )}

        {status?.verification_levels?.length ? (
          <div className="mb-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="font-semibold text-white">Verification levels</h2>
            <p className="mt-1 text-sm text-zinc-500">Complete more checks to build student trust and rank higher.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[...status.verification_levels.slice(0, 1),
                { key: 'email', label: 'Email verified', passed: status.email_verified },
                ...status.verification_levels.slice(1)].map((level) => {
                const Icon = level.passed ? CheckCircle2 : Circle
                return (
                  <div
                    key={level.key}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${
                      level.passed
                        ? 'border-[var(--mo-signal)]/40 bg-[var(--mo-signal)]/5'
                        : 'border-zinc-800 bg-zinc-950'
                    }`}
                  >
                    <Icon aria-hidden="true" className={`h-4 w-4 shrink-0 ${level.passed ? 'text-[var(--mo-signal)]' : 'text-zinc-500'}`} />
                    <span className={`text-sm ${level.passed ? 'font-medium text-ink' : 'text-zinc-400'}`}>
                      <span className="sr-only">{level.passed ? 'Complete: ' : 'Pending: '}</span>{level.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        ) : null}

        {success && (
          <div className="mb-6 px-4 py-3 bg-green-500/10 border border-green-500/30 rounded-lg text-sm text-ink">
            NIN verified{ninName ? ` — matched to ${ninName}` : ''} and face confirmed. Documents submitted. We&apos;ll complete the review within 1–2 business days.
          </div>
        )}

        {error && (
          <div className="mb-6 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400">
            {error}
          </div>
        )}

        {!isLocked && status?.email_verified === false && (
          <p className="text-ink">Verify your email first. <Link href="/check-email" className="font-medium underline decoration-[var(--mo-signal)] underline-offset-4">Check email or resend link</Link></p>
        )}
        {!isLocked && status?.email_verified && status.pilot_available && (
          <section className="mb-6 space-y-3 rounded-lg border border-zinc-800 p-5">
            <h2 className="font-semibold text-white">Pilot agent</h2>
            <p className="text-sm text-zinc-300">Meet Spacia with your original photo ID and signed property authorisation. No ID upload required.</p>
            <button type="button" disabled={submitting} onClick={requestReview} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Request in-person review</button>
          </section>
        )}
        {!isLocked && status?.email_verified && !status.pilot_available && status.automated_available === false && (
          <p role="status">Online verification is temporarily unavailable. Please contact Spacia.</p>
        )}
        {!isLocked && status?.email_verified && status.automated_available !== false && (
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Step 1 — NIN & CAC */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-6 h-6 bg-indigo-600 rounded-full text-xs font-bold text-white flex items-center justify-center shrink-0">1</span>
                <h2 className="font-semibold text-white">Identity information</h2>
              </div>

              <div>
                <label className={labelClass}>National Identification Number (NIN) <span className="text-red-400">*</span></label>
                <input
                  type="text"
                  placeholder="Enter your 11-digit NIN"
                  value={nin}
                  onChange={(e) => setNin(e.target.value)}
                  maxLength={11}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>CAC Registration Number <span className="text-zinc-500">(optional — for agents)</span></label>
                <input
                  type="text"
                  placeholder="e.g. RC-123456"
                  value={cacNumber}
                  onChange={(e) => setCacNumber(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Step 2 — Selfie */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-6 h-6 bg-indigo-600 rounded-full text-xs font-bold text-white flex items-center justify-center shrink-0">2</span>
                <h2 className="font-semibold text-white">Facial verification</h2>
              </div>
              <p className="text-sm text-zinc-400 mb-4">Take a clear selfie. Your face will be matched against your NIN record.</p>
              <SelfieCapture onCapture={setSelfieBase64} />
            </div>

            {/* Step 3 — Documents */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-6 h-6 bg-indigo-600 rounded-full text-xs font-bold text-white flex items-center justify-center shrink-0">3</span>
                <h2 className="font-semibold text-white">Supporting documents</h2>
              </div>
              <p className="text-sm text-zinc-400 mb-4">Provide proof of ownership or an agency authorisation letter. Do not upload an identity card.</p>

              {docs.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {docs.map((file, i) => (
                    <button key={i} type="button" className="flex min-w-0 items-center gap-2 text-sm text-white" onClick={() => setDocs(docs.filter((_, index) => index !== i))} aria-label={`Remove ${file.name}`}>
                      <span className="truncate">{file.name}</span><X className="h-4 w-4 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
              <label className="flex flex-col items-center rounded-lg border border-dashed border-zinc-700 p-6 text-center cursor-pointer">
                <Upload className="h-6 w-6 text-zinc-400" />
                <span className="text-sm text-zinc-300">Choose documents</span>
                <span className="text-xs text-zinc-400">Up to 3 JPG or PNG files, 5 MB each</span>
                <input type="file" accept="image/jpeg,image/png" multiple className="sr-only" onChange={handleFileChange} />
              </label>
              <label className="mt-4 flex items-start gap-2 text-sm text-zinc-300">
                <input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)} />
                I consent to Spacia sending my NIN and selfie to YouVerify to verify my identity and reviewing my property documents.
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || !consent}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Verifying identity…' : 'Submit for verification'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function VerifyPage() {
  return (
    <RequireAuth role="landlord">
      <VerifyContent />
    </RequireAuth>
  )
}
