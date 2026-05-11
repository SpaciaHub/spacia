'use client'

import { use, useEffect, useState } from 'react'
import { MapPin, Clock, Wifi, Zap, Droplets, Shield, Camera, ChevronLeft, Car, Lock } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

interface Landlord {
  _id: string
  full_name: string
  verification_status: string
  phone?: string
}

interface Listing {
  _id: string
  title: string
  property_type: string
  address: string
  nearest_university: string
  distance_minutes: number
  price_per_year: number
  availability_date: string
  min_stay_months: number
  rooms_available: number
  bathroom_type: string
  furnishing: string
  gender_policy: string
  amenities: string[]
  house_rules?: string
  photos: string[]
  has_360_tour: boolean
  landlord_id: Landlord
}

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

const GENDER_LABELS: Record<string, string> = {
  mixed: 'Mixed tenants',
  female_only: 'Female only',
  male_only: 'Male only',
}

const AMENITY_ICONS: Record<string, React.ElementType> = {
  WiFi: Wifi,
  Generator: Zap,
  'Running water': Droplets,
  Security: Shield,
  CCTV: Lock,
  Parking: Car,
}

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { user } = useAuth()
  const router = useRouter()
  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(true)
  const [activePhoto, setActivePhoto] = useState(0)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    api.listings.getOne(id).then((data) => {
      setListing(data as Listing)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [id])

  async function handleContact(e: React.FormEvent) {
    e.preventDefault()
    if (!user) { router.push('/login'); return }
    if (!message.trim() || !listing) return
    setSending(true)
    try {
      await api.messages.start({ listing_id: listing._id, recipient_id: listing.landlord_id._id, content: message })
      router.push('/messages')
    } catch {}
    finally { setSending(false) }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center gap-4">
        <p className="text-zinc-400">Listing not found.</p>
        <Link href="/listings" className="text-indigo-400 hover:text-indigo-300 text-sm">Browse listings</Link>
      </div>
    )
  }

  const verified = listing.landlord_id?.verification_status === 'verified'

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="border-b border-zinc-800 px-6 py-4 bg-zinc-900">
        <Link href="/listings" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white transition-colors w-fit">
          <ChevronLeft className="w-4 h-4" />
          Back to listings
        </Link>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Photo gallery */}
        {listing.photos.length > 0 ? (
          <div className="mb-8">
            <div className="relative rounded-2xl overflow-hidden h-80 bg-zinc-800 mb-2">
              <img src={listing.photos[activePhoto]} alt={listing.title} className="w-full h-full object-cover" />
              {listing.has_360_tour && (
                <div className="absolute top-3 left-3 bg-zinc-900/90 backdrop-blur-sm rounded-lg px-3 py-1 text-xs font-medium text-indigo-400 flex items-center gap-1 border border-zinc-700">
                  <Camera className="w-3 h-3" />
                  360° Tour available
                </div>
              )}
            </div>
            {listing.photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {listing.photos.map((url, i) => (
                  <button key={url} onClick={() => setActivePhoto(i)} className={`shrink-0 w-20 h-14 rounded-lg overflow-hidden border-2 transition-colors ${i === activePhoto ? 'border-indigo-500' : 'border-transparent'}`}>
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 mb-8 rounded-2xl overflow-hidden h-80">
            <div className="col-span-2 bg-zinc-800 relative flex items-center justify-center">
              {listing.has_360_tour && (
                <div className="absolute top-3 left-3 bg-zinc-900/90 backdrop-blur-sm rounded-lg px-3 py-1 text-xs font-medium text-indigo-400 flex items-center gap-1 border border-zinc-700">
                  <Camera className="w-3 h-3" />
                  360° Tour available
                </div>
              )}
              <p className="text-zinc-600 text-sm">No photos yet</p>
            </div>
            <div className="grid grid-rows-2 gap-2">
              <div className="bg-zinc-700 rounded" />
              <div className="bg-zinc-700 rounded" />
            </div>
          </div>
        )}

        <div className="flex gap-8">
          {/* Main content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-4 gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  {verified && (
                    <span className="bg-green-500/20 text-green-400 text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1 border border-green-500/30">
                      <Shield className="w-3 h-3" />
                      Verified Landlord
                    </span>
                  )}
                  <span className="bg-indigo-500/20 text-indigo-400 text-xs font-medium px-2 py-0.5 rounded-full border border-indigo-500/30">
                    {TYPE_LABELS[listing.property_type] ?? listing.property_type}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-white mb-1">{listing.title}</h1>
                <div className="flex items-center gap-4 text-sm text-zinc-400 flex-wrap">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {listing.address}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {listing.distance_minutes} min walk to {listing.nearest_university}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-2xl font-bold text-white">₦{listing.price_per_year.toLocaleString('en-NG')}</p>
                <p className="text-sm text-zinc-400">per year</p>
              </div>
            </div>

            {/* Quick facts */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-t border-zinc-800">
              {[
                { label: 'Bathroom', value: listing.bathroom_type === 'private' ? 'Private' : 'Shared' },
                { label: 'Furnishing', value: listing.furnishing.replace('_', '-') },
                { label: 'Gender', value: GENDER_LABELS[listing.gender_policy] ?? listing.gender_policy },
                { label: 'Rooms left', value: String(listing.rooms_available) },
              ].map(({ label, value }) => (
                <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
                  <p className="text-xs text-zinc-500 mb-1">{label}</p>
                  <p className="text-sm font-medium text-white capitalize">{value}</p>
                </div>
              ))}
            </div>

            {/* Amenities */}
            {listing.amenities.length > 0 && (
              <div className="border-t border-zinc-800 py-6">
                <h2 className="font-semibold text-white mb-4">Amenities</h2>
                <div className="grid grid-cols-2 gap-3">
                  {listing.amenities.map((a) => {
                    const Icon = AMENITY_ICONS[a] ?? Shield
                    return (
                      <div key={a} className="flex items-center gap-2 text-sm text-zinc-300">
                        <Icon className="w-4 h-4 text-indigo-400" />
                        {a}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* House rules */}
            {listing.house_rules && (
              <div className="border-t border-zinc-800 py-6">
                <h2 className="font-semibold text-white mb-3">House rules</h2>
                <p className="text-zinc-400 text-sm leading-relaxed whitespace-pre-line">{listing.house_rules}</p>
              </div>
            )}

            {/* Landlord */}
            <div className="border-t border-zinc-800 py-6">
              <h2 className="font-semibold text-white mb-3">Listed by</h2>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center text-sm font-medium text-white">
                  {listing.landlord_id?.full_name?.[0] ?? 'L'}
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{listing.landlord_id?.full_name}</p>
                  {verified && <p className="text-xs text-green-400 flex items-center gap-1 mt-0.5"><Shield className="w-3 h-3" />Verified</p>}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="w-80 shrink-0">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sticky top-6">
              <h3 className="font-semibold text-white mb-4">Interested? Send a message</h3>
              <form onSubmit={handleContact} className="space-y-3">
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Hi, I'm interested in this property and would like to arrange a viewing…"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
                <button
                  type="submit"
                  disabled={sending || !message.trim()}
                  className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50"
                >
                  {sending ? 'Sending…' : user ? 'Send message' : 'Log in to contact'}
                </button>
              </form>
              <p className="text-xs text-zinc-600 text-center mt-3">No payment required</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
