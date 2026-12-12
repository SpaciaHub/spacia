import AppHeader from '@/components/app/AppHeader'
import MobileTabBar from '@/components/app/MobileTabBar'
import SfAppRoot from '@/components/app/SfAppRoot'
import PageTransition from '@/components/layout/PageTransition'
import { MoFooter } from '@/components/landing-variants/moment/MoSections'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <SfAppRoot className="flex flex-col">
      <AppHeader />
      <main className="flex-1 pb-24 md:pb-0">
        <PageTransition>{children}</PageTransition>
      </main>
      <MoFooter />
      <MobileTabBar />
    </SfAppRoot>
  )
}
