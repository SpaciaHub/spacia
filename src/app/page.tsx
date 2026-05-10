import Link from 'next/link'
import { Search, Shield, Camera, Star } from 'lucide-react'

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <span className="text-2xl font-bold text-indigo-600">Spacia</span>
        <div className="flex items-center gap-4">
          <Link href="/listings" className="text-gray-600 hover:text-gray-900 text-sm">Browse</Link>
          <Link href="/auth/login" className="text-gray-600 hover:text-gray-900 text-sm">Log in</Link>
          <Link href="/auth/signup" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 transition-colors">
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-6 py-24 text-center">
        <h1 className="text-5xl font-bold text-gray-900 leading-tight mb-6">
          Find your space<br />before you resume
        </h1>
        <p className="text-xl text-gray-500 mb-10 max-w-2xl mx-auto">
          Verified student housing near Nigerian universities. Browse 360° virtual tours, connect with vetted landlords, and secure your room from anywhere.
        </p>
        <div className="flex items-center gap-3 max-w-xl mx-auto bg-white border border-gray-200 rounded-xl p-2 shadow-sm">
          <Search className="w-5 h-5 text-gray-400 ml-2" />
          <input
            type="text"
            placeholder="Search by university or area..."
            className="flex-1 outline-none text-gray-700 placeholder-gray-400"
          />
          <Link href="/listings" className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm hover:bg-indigo-700 transition-colors">
            Search
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Why Spacia?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Shield, title: 'Verified Landlords', desc: 'Every landlord is identity-verified with NIN before listing. No more scam agents.' },
              { icon: Camera, title: '360° Virtual Tours', desc: 'Walk through every room before you travel. See it before you sign.' },
              { icon: Star, title: 'Student Reviews', desc: 'Real reviews from students who have lived there. Know before you go.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl p-6 shadow-sm">
                <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6 text-indigo-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Are you a landlord or agent?</h2>
          <p className="text-gray-500 mb-8">List your property and reach thousands of students actively searching for accommodation.</p>
          <Link href="/auth/signup?role=landlord" className="bg-indigo-600 text-white px-8 py-3 rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors">
            List your property
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8 text-center text-sm text-gray-400">
        © {new Date().getFullYear()} Spacia. Student housing made simple.
      </footer>
    </main>
  )
}
