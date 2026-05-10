import { MapPin, Clock, Wifi, Zap, Droplets, Shield, Camera, ChevronLeft } from 'lucide-react'
import Link from 'next/link'

export default function ListingDetailPage({ params }: { params: { id: string } }) {
  return (
    <div className="min-h-screen bg-white">
      {/* Back */}
      <div className="border-b border-gray-100 px-6 py-4">
        <Link href="/listings" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 transition-colors w-fit">
          <ChevronLeft className="w-4 h-4" />
          Back to listings
        </Link>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Photo gallery */}
        <div className="grid grid-cols-3 gap-2 mb-8 rounded-2xl overflow-hidden h-80">
          <div className="col-span-2 bg-gray-200 relative">
            <div className="absolute top-3 left-3 bg-white rounded-lg px-3 py-1 text-xs font-medium text-indigo-600 flex items-center gap-1 shadow-sm">
              <Camera className="w-3 h-3" />
              360° Tour available
            </div>
          </div>
          <div className="grid grid-rows-2 gap-2">
            <div className="bg-gray-300 rounded-r-none" />
            <div className="bg-gray-300" />
          </div>
        </div>

        <div className="flex gap-8">
          {/* Main content */}
          <div className="flex-1">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-green-100 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    Verified Landlord
                  </span>
                  <span className="bg-indigo-100 text-indigo-700 text-xs font-medium px-2 py-0.5 rounded-full">
                    Self-contain
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-gray-900 mb-1">Modern Self-contain near UNILAG Gate 1</h1>
                <div className="flex items-center gap-4 text-sm text-gray-500">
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
                <p className="text-2xl font-bold text-gray-900">₦350,000</p>
                <p className="text-sm text-gray-500">per year</p>
              </div>
            </div>

            {/* Amenities */}
            <div className="border-t border-gray-100 py-6">
              <h2 className="font-semibold text-gray-900 mb-4">Amenities</h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { icon: Wifi, label: 'WiFi included' },
                  { icon: Zap, label: 'Generator' },
                  { icon: Droplets, label: 'Running water' },
                  { icon: Shield, label: '24/7 Security' },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2 text-sm text-gray-600">
                    <Icon className="w-4 h-4 text-indigo-600" />
                    {label}
                  </div>
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="border-t border-gray-100 py-6">
              <h2 className="font-semibold text-gray-900 mb-3">About this place</h2>
              <p className="text-gray-600 text-sm leading-relaxed">
                A clean, well-maintained self-contain apartment located just 5 minutes walking distance from UNILAG Gate 1. Comes with constant water supply, a reliable generator, and WiFi. Suitable for one student. Female only.
              </p>
            </div>

            {/* House rules */}
            <div className="border-t border-gray-100 py-6">
              <h2 className="font-semibold text-gray-900 mb-3">House rules</h2>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Female tenants only</li>
                <li>• No loud music after 10pm</li>
                <li>• No guests overnight</li>
                <li>• Minimum stay: 6 months</li>
              </ul>
            </div>
          </div>

          {/* Booking sidebar */}
          <div className="w-80 shrink-0">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 sticky top-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-4">Book a viewing</h3>
              <div className="space-y-3 mb-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Preferred date</label>
                  <input
                    type="date"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Message (optional)</label>
                  <textarea
                    rows={3}
                    placeholder="Hi, I'm interested in viewing this property..."
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                </div>
              </div>
              <button className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors mb-3">
                Request viewing
              </button>
              <button className="w-full border border-gray-200 text-gray-700 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">
                Send message
              </button>
              <p className="text-xs text-gray-400 text-center mt-3">No payment required to view</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
