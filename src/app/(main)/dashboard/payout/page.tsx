'use client'

import { useEffect, useState } from 'react'
import { Landmark, CheckCircle2, ShieldCheck } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

interface Bank { name: string; code: string }
interface CurrentAccount { configured: boolean; bank_name: string | null; account_number: string | null; account_name: string | null }

function PayoutContent() {
  const { user } = useAuth()
  const isLister = user?.role === 'landlord' || user?.role === 'agent'

  const [banks, setBanks] = useState<Bank[]>([])
  const [current, setCurrent] = useState<CurrentAccount | null>(null)
  const [loading, setLoading] = useState(true)

  const [bankCode, setBankCode] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [resolvedName, setResolvedName] = useState('')
  const [resolving, setResolving] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!isLister) { setLoading(false); return }
    Promise.all([
      api.payout.getAccount().catch(() => null),
      api.payout.banks().catch(() => ({ banks: [] })),
    ]).then(([acct, bankList]) => {
      if (acct) setCurrent(acct)
      setBanks((bankList as { banks: Bank[] }).banks)
    }).finally(() => setLoading(false))
  }, [isLister])

  async function verify() {
    setError(''); setResolvedName(''); setSaved(false)
    if (!bankCode || accountNumber.length < 10) { setError('Pick a bank and enter a 10-digit account number'); return }
    setResolving(true)
    try {
      const r = await api.payout.resolve(bankCode, accountNumber)
      setResolvedName(r.account_name)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not verify account')
    } finally {
      setResolving(false)
    }
  }

  async function save() {
    setError(''); setSaving(true)
    try {
      const bank = banks.find((b) => b.code === bankCode)
      const r = await api.payout.saveAccount({ bank_code: bankCode, bank_name: bank?.name ?? '', account_number: accountNumber })
      setCurrent({ configured: true, bank_name: r.bank_name, account_number: r.account_number, account_name: r.account_name })
      setSaved(true)
      setResolvedName(''); setBankCode(''); setAccountNumber('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save payout account')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-2xl mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center">
            <Landmark className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Payout account</h1>
            <p className="text-zinc-400 text-sm mt-0.5">Where Spacia sends released deposits when a tenant moves in.</p>
          </div>
        </div>

        {!isLister ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-sm text-zinc-400">
            Payout accounts are for landlords and agents. Students don&apos;t need one.
          </div>
        ) : loading ? (
          <div className="h-48 bg-zinc-900 rounded-2xl animate-pulse" />
        ) : (
          <div className="space-y-5">
            {current?.configured && (
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <p className="text-sm font-semibold text-white">Payout account set</p>
                </div>
                <p className="text-sm text-zinc-300">{current.account_name}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{current.bank_name} · {current.account_number}</p>
              </div>
            )}

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-4">
              <p className="text-sm font-semibold text-white">{current?.configured ? 'Update payout account' : 'Add your payout account'}</p>

              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Bank</label>
                <select
                  value={bankCode}
                  onChange={(e) => { setBankCode(e.target.value); setResolvedName('') }}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select a bank…</option>
                  {banks.map((b) => <option key={b.code + b.name} value={b.code}>{b.name}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Account number</label>
                <input
                  inputMode="numeric"
                  maxLength={10}
                  value={accountNumber}
                  onChange={(e) => { setAccountNumber(e.target.value.replace(/\D/g, '')); setResolvedName('') }}
                  placeholder="0123456789"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {resolvedName && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span className="text-sm font-medium text-white">{resolvedName}</span>
                </div>
              )}

              {error && <p className="text-sm text-red-400">{error}</p>}
              {saved && <p className="text-sm text-emerald-400">Payout account saved.</p>}

              <div className="flex gap-2">
                {!resolvedName ? (
                  <button
                    onClick={verify}
                    disabled={resolving || !bankCode || accountNumber.length < 10}
                    className="flex-1 border border-zinc-700 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
                  >
                    {resolving ? 'Verifying…' : 'Verify account'}
                  </button>
                ) : (
                  <button
                    onClick={save}
                    disabled={saving}
                    className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Save payout account'}
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
              <p className="text-xs leading-5 text-zinc-500">
                We verify the account name with your bank before saving. When a student confirms move-in, your share of the deposit is transferred here automatically.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function PayoutPage() {
  return (
    <RequireAuth>
      <PayoutContent />
    </RequireAuth>
  )
}
