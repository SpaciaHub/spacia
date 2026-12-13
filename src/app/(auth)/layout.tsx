import SfAppRoot from '@/components/app/SfAppRoot'
import './auth.css'

// Log in, sign up and password pages: one calm column under the Spacia roofline. Each page draws its own AuthShell.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <SfAppRoot className="sf-auth">{children}</SfAppRoot>
}
