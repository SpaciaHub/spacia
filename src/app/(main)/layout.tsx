import Navbar from '@/components/layout/Navbar'
import PageTransition from '@/components/layout/PageTransition'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="pb-24 md:pb-0">
        <PageTransition>{children}</PageTransition>
      </main>
    </>
  )
}
