import AuthAside from '@/components/app/AuthAside'
import SfAppRoot from '@/components/app/SfAppRoot'

// Sign in, sign up, password reset and check-email: a room on the left, the form on the right.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <SfAppRoot className="sf-auth">
      <div className="grid min-h-screen lg:grid-cols-2">
        <AuthAside />
        <div className="sf-auth-main min-w-0">{children}</div>
      </div>
    </SfAppRoot>
  )
}
