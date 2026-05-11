'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, Shield, Clock, CheckCircle, XCircle, Upload, X } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import { api } from '@/lib/api'

interface VerificationStatus {
  verification_status: 'unverified' | 'pending' | 'verified' | 'suspended'
  verification_note?: string
  nin?: string
  cac_number?: string
  verification_docs?: string[]
}

const inputClass = "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
const labelClass = "block text-sm font-medium text-zinc-300 mb-1"

function StatusBadge({ status }: { status: string }) {
  if (status === 'verified') return (
    <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 rounded-2xl p-5">
      <CheckCircle className="w-6 h-6 text-green-400 shrink-0" />
      <div>
        <p className="font-semibold text-green-300">You are verified</p>
        <p className="text-sm text-green-400/70 mt-0.5">Your account has been reviewed and approved. Your listings show the verified badge.</p>
      </div>
    </div>
  )
  if (status === 'pending') return (
    <div className="flex items-center gap-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5">
      <Clock className="w-6 h-6 text-amber-400 shrink-0" />
      <div>
        <p className="font-semibold text-amber-300">Verification under review</p>
        <p className="text-sm text-amber-400/70 mt-0.5">We've received your documents and are reviewing them. This usually takes 1–2 business days.</p>
      </div>
    </div>
  )
  if (status === 'suspended') return (
    <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-2xl p-5">
      <XCircle className="w-6 h-6 text-red-400 shrink-0" />
      <div>
        <p className="font-semibold text-red-300">Verification rejected</p>
        <p className="text-sm text-red-400/70 mt-0.5">Your documents were not accepted. Please resubmit with valid documents.</p>
      </div>
    </div>
  )
  return null
}

function VerifyContent() {
  const [status, setStatus] = useState<VerificationStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const [nin, setNin] = useState('')
  const [cacNumber, setCacNumber] = useState('')
  const [docs, setDocs] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const inputRef = useState<React.RefObject<HTMLInputElement>>(() => ({ current: null }))[0]

  useEffect(() => {
    api.verification.getStatus().then((data) => {
      const d = data as VerificationStatus
      setStatus(d)
      if (d.nin) setNin(d.nin)
      if (d.cac_number) setCacNumber(d.cac_number)
      if (d.verification_docs) setDocs(d.verification_docs)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.files?.length) return
    setUploading(true)
    try {
      const urls = await api.upload.photos(Array.from(e.target.files))
      setDocs((prev) => [...prev, ...urls])
    } catch { setError('Upload failed') }
    finally { setUploading(false) }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!nin.trim()) { setError('NIN is required'); return }
    if (docs.length === 0) { setError('Upload at least one document'); return }
    setError('')
    setSubmitting(true)
    try {
      await api.verification.submit({ nin, cac_number: cacNumber, verification_docs: docs })
      setSuccess(true)
      setStatus((prev) => prev ? { ...prev, verification_status: 'pending' } : null)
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
        <p className="text-zinc-400 text-sm mb-8">Verified landlords get a badge on all listings and rank higher in search results.</p>

        {status && status.verification_status !== 'unverified' && (
          <div className="mb-8">
            <StatusBadge status={status.verification_status} />
            {status.verification_note && (
              <p className="text-sm text-zinc-400 mt-3 px-1">Admin note: {status.verification_note}</p>
            )}
          </div>
        )}

        {success && (
          <div className="mb-6 px-4 py-3 bg-green-500/10 border border-green-500/30 rounded-lg text-sm text-green-400">
            Documents submitted successfully. We'll review within 1–2 business days.
          </div>
        )}

        {error && (
          <div className="mb-6 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400">
            {error}
          </div>
        )}

        {!isLocked && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
              <h2 className="font-semibold text-white">Identity documents</h2>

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

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
              <h2 className="font-semibold text-white mb-1">Supporting documents</h2>
              <p className="text-sm text-zinc-400 mb-4">Upload a government-issued ID (NIN slip, passport, driver's licence) and proof of property ownership.</p>

              {docs.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {docs.map((url) => (
                    <div key={url} className="relative group h-24 rounded-xl overflow-hidden bg-zinc-800">
                      <img src={url} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setDocs(docs.filter((u) => u !== url))}
                        className="absolute top-1 right-1 w-5 h-5 bg-zinc-900/90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <label className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-700 rounded-xl p-6 text-center hover:border-indigo-500 transition-colors cursor-pointer">
                {uploading ? (
                  <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-zinc-600 mb-2" />
                    <p className="text-sm text-zinc-400">Click to upload documents</p>
                    <p className="text-xs text-zinc-600 mt-1">PNG, JPG up to 10MB</p>
                  </>
                )}
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Submitting…' : 'Submit for verification'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function VerifyPage() {
  return (
    <RequireAuth>
      <VerifyContent />
    </RequireAuth>
  )
}
