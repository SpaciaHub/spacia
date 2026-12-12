import AdminHeader from '@/components/app/AdminHeader'
import SfAppRoot from '@/components/app/SfAppRoot'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SfAppRoot>
      <AdminHeader />
      {children}
    </SfAppRoot>
  )
}
