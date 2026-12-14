import Link from 'next/link'
import AuthShell from '@/components/auth/AuthShell'

export default function CheckEmailPage() {
  return (
    <AuthShell aside={<Link href="/login" className="au-link">Log in</Link>}>
      <p className="au-step">One more step</p>
      <h1 className="au-title">Check your <em>inbox.</em></h1>
      <p className="au-ok">
        We sent a link to your email address. <strong>Open it to verify your account.</strong> Nothing there? Check your spam or promotions folder.
      </p>
      <Link href="/dashboard" className="au-btn">Continue to dashboard</Link>
    </AuthShell>
  )
}
