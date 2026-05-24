'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Shield, Clock, CheckCircle, XCircle, ChevronLeft, ExternalLink, CheckCircle2, Circle } from 'lucide-react'
import Link from 'next/link'
import RequireAuth from '@/components/auth/RequireAuth'
import { API_BASE_URL } from '@/lib/api'

interface Applicant {
  _id: string
  full_name: string
  email: string
  phone: string
  role: string
  nin?: string
  cac_number?: string
  verification_docs?: string[]
  verification_status: string
  createdAt: string
}

function QueueContent() {
  const [applicants, setApplicants] = useState<Applicant[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [selected, setSelected] = useState<Applicant | null>(null)

  useEffect(() => {
    fetchQueue()
  }, [])

  async function fetchQueue() {
    try {
      const data = await request('/admin/verifications')
      setApplicants(data as Applicant[])
    } catch {} finally { setLoading(false) }
  }

  async function handleDecision(id: string, status: 'verified' | 'suspended') {
    setUpdating(id)
    try {
      await request(`/admin/verifications/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      setApplicants((prev) => prev.filter((a) => a._id !== id))
      if (selected?._id === id) setSelected(null)
    } catch {} finally { setUpdating(null) }
  }

  function verificationLevels(applicant: Applicant) {
    return [
      { label: 'Contact details on file', passed: Boolean(applicant.phone) },
      { label: 'NIN submitted', passed: Boolean(applicant.nin) },
      { label: 'Property or agency documents uploaded', passed: Boolean(applicant.verification_docs?.length) },
      { label: 'CAC supplied', passed: Boolean(applicant.cac_number) },
    ]
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <Link href="/admin" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-6 w-fit transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Admin dashboard
        </Link>
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center">
            <Shield className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Verification queue</h1>
            <p className="text-zinc-400 text-sm mt-0.5">{applicants.length} pending</p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-zinc-900 rounded-2xl animate-pulse" />)}
          </div>
        ) : applicants.length === 0 ? (
          <div className="text-center py-24 bg-zinc-900 border border-zinc-800 rounded-2xl">
            <CheckCircle className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">No pending verifications</p>
          </div>
        ) : (
          <div className="flex gap-6">
            {/* List */}
            <div className="flex-1 space-y-3">
              {applicants.map((a) => (
                <button
                  key={a._id}
                  onClick={() => setSelected(a)}
                  className={`w-full text-left bg-zinc-900 border rounded-2xl p-5 hover:border-zinc-600 transition-colors ${selected?._id === a._id ? 'border-indigo-500' : 'border-zinc-800'}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-white">{a.full_name}</p>
                      <p className="text-sm text-zinc-500 mt-0.5">{a.email} · {a.role}</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full">
                      <Clock className="w-3 h-3" />
                      Pending
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Detail panel */}
            {selected && (
              <div className="w-96 shrink-0 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 h-fit sticky top-6">
                <h2 className="font-semibold text-white mb-4">{selected.full_name}</h2>
                <div className="space-y-3 text-sm mb-6">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Email</span>
                    <span className="text-zinc-300">{selected.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Phone</span>
                    <span className="text-zinc-300">{selected.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Role</span>
                    <span className="text-zinc-300 capitalize">{selected.role}</span>
                  </div>
                  {selected.nin && (
                    <div className="flex justify-between">
                      <span className="text-zinc-500">NIN</span>
                      <span className="text-zinc-300 font-mono">{selected.nin}</span>
                    </div>
                  )}
                  {selected.cac_number && (
                    <div className="flex justify-between">
                      <span className="text-zinc-500">CAC</span>
                      <span className="text-zinc-300">{selected.cac_number}</span>
                    </div>
                  )}
                </div>

                {selected.verification_docs && selected.verification_docs.length > 0 && (
                  <div className="mb-6">
                    <p className="text-xs font-medium text-zinc-400 mb-2">Documents ({selected.verification_docs.length})</p>
                    <div className="grid grid-cols-2 gap-2">
                      {selected.verification_docs.map((url) => (
                        <a key={url} href={url} target="_blank" rel="noreferrer" className="relative group h-24 rounded-xl overflow-hidden bg-zinc-800 block">
                          <Image src={url} alt="" fill sizes="192px" className="object-cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <ExternalLink className="w-4 h-4 text-white" />
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mb-6">
                  <p className="text-xs font-medium text-zinc-400 mb-2">Verification levels</p>
                  <div className="space-y-2">
                    {verificationLevels(selected).map((level) => {
                      const Icon = level.passed ? CheckCircle2 : Circle
                      return (
                        <div key={level.label} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${level.passed ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-200' : 'border-zinc-800 bg-zinc-950 text-zinc-500'}`}>
                          <Icon className="h-3.5 w-3.5" />
                          {level.label}
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => handleDecision(selected._id, 'suspended')}
                    disabled={updating === selected._id}
                    className="flex-1 flex items-center justify-center gap-2 border border-red-500/50 text-red-400 py-2.5 rounded-xl text-sm font-medium hover:bg-red-500/10 transition-colors disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </button>
                  <button
                    onClick={() => handleDecision(selected._id, 'verified')}
                    disabled={updating === selected._id}
                    className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-green-500 transition-colors disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Approve
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// inline request helper (admin routes need auth)
async function request(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message)
  return data
}

export default function VerificationsPage() {
  return (
    <RequireAuth role="admin">
      <QueueContent />
    </RequireAuth>
  )
}
