import { MapPin, Clock, Wifi, Zap, Droplets, Shield, Camera, ChevronLeft } from 'lucide-react'
import Link from 'next/link'

export default function ListingDetailPage({ params }: { params: { id: string } }) {
  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Back */}
      <div className="border-b border-zinc-800 px-6 py-4 bg-zinc-900">
        <Link href="/listings" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white transition-colors w-fit">
          <ChevronLeft className="w-4 h-4" />
          Back to listings
        </Link>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Photo gallery */}
        <div className="grid grid-cols-3 gap-2 mb-8 rounded-2xl overflow-hidden h-80">
          <div className="col-span-2 bg-zinc-800 relative">
            <div className="absolute top-3 left-3 bg-zinc-900/90 backdrop-blur-sm rounded-lg px-3 py-1 text-xs font-medium text-indigo-400 flex items-center gap-1 border border-zinc-700">
              <Camera className="w-3 h-3" />
              360° Tour available
            </div>
          </div>
          <div className="grid grid-rows-2 gap-2">
            <div className="bg-zinc-700 rounded-r-none" />
            <div className="bg-zinc-700" />
          </div>
        </div>

        <div className="flex gap-8">
          {/* Main content */}
          <div className="flex-1">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-green-500/20 text-green-400 text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1 border border-green-500/30">
                    <Shield className="w-3 h-3" />
                    Verified Landlord
                  </span>
                  <span className="bg-indigo-500/20 text-indigo-400 text-xs font-medium px-2 py-0.5 rounded-full border border-indigo-500/30">
                    Self-contain
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-white mb-1">Modern Self-contain near UNILAG Gate 1</h1>
                <div className="flex items-center gap-4 text-sm text-zinc-400">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    Akoka, Lagos
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    5 min walk to campus
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-white">₦350,000</p>
                <p className="text-sm text-zinc-400">per year</p>
              </div>
            </div>

            {/* Amenities */}
            <div className="border-t border-zinc-800 py-6">
              <h2 className="font-semibold text-white mb-4">Amenities</h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { icon: Wifi, label: 'WiFi included' },
                  { icon: Zap, label: 'Generator' },
                  { icon: Droplets, label: 'Running water' },
                  { icon: Shield, label: '24/7 Security' },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2 text-sm text-zinc-300">
                    <Icon className="w-4 h-4 text-indigo-400" />
                    {label}
                  </div>
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="border-t border-zinc-800 py-6">
              <h2 className="font-semibold text-white mb-3">About this place</h2>
              <p className="text-zinc-400 text-sm leading-relaxed">
                A clean, well-maintained self-contain apartment located just 5 minutes walking distance from UNILAG Gate 1. Comes with constant water supply, a reliable generator, and WiFi. Suitable for one student. Female only.
              </p>
            </div>

            {/* House rules */}
            <div className="border-t border-zinc-800 py-6">
              <h2 className="font-semibold text-white mb-3">House rules</h2>
              <ul className="space-y-2 text-sm text-zinc-400">
                <li>• Female tenants only</li>
                <li>• No loud music after 10pm</li>
                <li>• No guests overnight</li>
                <li>• Minimum stay: 6 months</li>
              </ul>
            </div>
          </div>

          {/* Booking sidebar */}
          <div className="w-80 shrink-0">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sticky top-6">
              <h3 className="font-semibold text-white mb-4">Book a viewing</h3>
              <div className="space-y-3 mb-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Preferred date</label>
                  <input
                    type="date"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Message (optional)</label>
                  <textarea
                    rows={3}
                    placeholder="Hi, I'm interested in viewing this property..."
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                </div>
              </div>
              <button className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors mb-3">
                Request viewing
              </button>
              <button className="w-full border border-zinc-700 text-zinc-300 py-2.5 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors">
                Send message
              </button>
              <p className="text-xs text-zinc-600 text-center mt-3">No payment required to view</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
