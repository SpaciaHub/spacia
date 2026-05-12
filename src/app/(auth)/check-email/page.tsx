import Link from 'next/link'
import { Mail } from 'lucide-react'

export default function CheckEmailPage() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-md text-center">
        <div className="w-16 h-16 bg-indigo-600/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Mail className="w-8 h-8 text-indigo-400" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">Check your email</h1>
        <p className="text-zinc-400 text-sm mb-6">
          We sent a verification link to your email address. Click it to activate your account.
        </p>
        <p className="text-xs text-zinc-600 mb-6">Didn&apos;t receive it? Check your spam folder.</p>
        <Link href="/dashboard" className="block w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors">
          Continue to dashboard
        </Link>
      </div>
    </div>
  )
}
