'use client'

import { useRouter } from 'next/navigation'
import { useSWRConfig } from 'swr'
import { useTabData } from '@/lib/useTabData'
import { useAuth } from '@/context/AuthContext'
import Link from 'next/link'
import { useDirectory } from '@/lib/directory'
import { useEffect, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import PhotoUploader from '@/components/listings/PhotoUploader'
import SchoolPicker from '@/components/SchoolPicker'
import PinPicker from '@/components/listings/PinPicker'
import dynamic from 'next/dynamic'
import type { LatLng } from '@/lib/campus-geo'

const PanoPreview = dynamic(() => import('@/components/listings/PanoPreview'), { ssr: false })
import { api } from '@/lib/api'

const inputClass = "block w-full max-w-full min-w-0 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
const selectClass = "block w-full max-w-full min-w-0 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-base sm:text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
const labelClass = "block text-sm font-medium text-zinc-300 mb-1"

const AMENITY_OPTIONS = ['Generator', 'WiFi', 'Running water', 'CCTV', 'Security', 'Parking']

function NewListingForm() {
  const router = useRouter()
  const { user } = useAuth()
  const { mutate } = useSWRConfig()
  const { data: eligibility, isLoading, error: checkError, mutate: recheck } = useTabData<{
    verification_status: string; pilot_available?: boolean
  }>('verification')
  const [pilot, setPilot] = useState(false)
  const verified = eligibility?.verification_status === 'verified'
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [amenities, setAmenities] = useState<string[]>([])
  const [has360, setHas360] = useState(false)
  const [tourMode, setTourMode] = useState<'upload' | 'url'>('upload')
  const [tourPhotos, setTourPhotos] = useState<string[]>([])
  const [tourUrl, setTourUrl] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [draftId, setDraftId] = useState('')
  const [university, setUniversity] = useState('')
  const { schools } = useDirectory()
  const [prefilled, setPrefilled] = useState(false)
  useEffect(() => {
    if (prefilled || !schools.length) return
    const code = new URLSearchParams(window.location.search).get('school')
    if (code && schools.some(s => s.code === code)) setUniversity(current => current || code)
    setPrefilled(true)
  }, [schools, prefilled])
  const [pin, setPin] = useState<LatLng | null>(null)

  function toggleAmenity(a: string) {
    setAmenities((prev) => prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a])
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading || !verified || (pilot && !eligibility?.pilot_available)) return
    setError('')
    if (new Set(photos).size < 5) return setError('Upload at least five different photos.')
    setLoading(true)

    const form = e.currentTarget
    const get = (name: string) => (form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)?.value
    const checked = (name: string) => (form.elements.namedItem(name) as HTMLInputElement)?.checked

    const body = {
      pilot_request: pilot,
      title: get('title'),
      property_type: get('property_type'),
      nearest_university: get('nearest_university'),
      address: get('address'),
      nearest_gate: get('nearest_gate'),
      transport_cost: Number(get('transport_cost') || 0),
      route_note: get('route_note'),
      distance_minutes: Number(get('distance_minutes')),
      location: pin ?? undefined,
      price_per_year: Number(get('price_per_year')),
      agency_fee: Number(get('agency_fee') || 0),
      agreement_fee: Number(get('agreement_fee') || 0),
      caution_fee: Number(get('caution_fee') || 0),
      service_charge: Number(get('service_charge') || 0),
      other_fees: Number(get('other_fees') || 0),
      lister_type: get('lister_type'),
      rooms_available: Number(get('rooms_available')),
      availability_date: get('availability_date'),
      bathroom_type: get('bathroom_type'),
      furnishing: get('furnishing'),
      gender_policy: get('gender_policy'),
      house_rules: get('house_rules'),
      room_proof: {
        bedroom: checked('proof_bedroom'),
        bathroom: checked('proof_bathroom'),
        kitchen: checked('proof_kitchen'),
        entrance: checked('proof_entrance'),
        water_source: checked('proof_water_source'),
        meter: checked('proof_meter'),
      },
      amenities,
      has_360_tour: has360 && (tourPhotos.length > 0 || tourUrl.trim() !== ''),
      tour_photos: has360 && tourMode === 'upload' ? tourPhotos : [],
      tour_url: has360 && tourMode === 'url' ? tourUrl.trim() : undefined,
      photos,
    }

    try {
      const listing = draftId ? { _id: draftId } : await api.listings.create(body) as { _id: string }
      if (draftId) await api.listings.update(draftId, body)
      void mutate('listings', undefined)
      if (pilot) {
        router.push('/dashboard/listings')
        return
      }
      setDraftId(listing._id)
      const { authorization_url } = await api.payments.initialize(listing._id)
      window.location.href = authorization_url
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create listing')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-3xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        <Link href="/dashboard" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-6 w-fit transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Back to dashboard
        </Link>

        <h1 className="text-2xl font-bold text-white mb-2">Create a new listing</h1>
        <p className="text-zinc-400 text-sm mb-8">Fill in the details about your property</p>

        {error && (
          <div className="mb-6 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400">
            {error}
            {draftId && <p className="mt-2 text-white">
              <Link href="/dashboard/listings" className="underline">View saved draft</Link>
              {' · '}<Link href="/dashboard/verify" className="underline">Check verification</Link>
            </p>}
          </div>
        )}

        {!verified && (
          <p className="mb-6 text-sm text-amber-300">
            {isLoading ? 'Checking verification...' : checkError ? <button onClick={() => recheck()}>Retry verification check</button> :
              <Link className="underline" href="/dashboard/verify">Complete verification before publishing</Link>}
          </p>
        )}
        <form className="space-y-6" onSubmit={handleSubmit}>
          {/* Basic info */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6">
            <h2 className="font-semibold text-white mb-4">Basic information</h2>
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Property title</label>
                <input name="title" type="text" placeholder="e.g. Modern self-contain near UNILAG Gate 1" required className={inputClass} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Property type</label>
                  <select name="property_type" required className={selectClass}>
                    <option value="">Select type</option>
                    <option value="single_room">Single room</option>
                    <option value="self_contain">Self-contain</option>
                    <option value="mini_flat">Mini flat</option>
                    <option value="flat">Flat</option>
                    <option value="shared_room">Shared room</option>
                  </select>
                </div>
                <div>
                  <div className={labelClass}>Nearest school</div>
                  <SchoolPicker required value={university} onChange={setUniversity} className={inputClass} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Address</label>
                <input name="address" type="text" placeholder="Full property address" required className={inputClass} />
              </div>
              <PinPicker university={university} value={pin} onChange={setPin} />
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 sm:p-4">
                <h3 className="mb-1 text-sm font-semibold text-white">Campus route</h3>
                <p className="mb-4 text-xs text-zinc-500">Make the listing feel student-native by saying the exact gate and likely transport cost.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Nearest campus gate</label>
                    <input name="nearest_gate" type="text" placeholder="e.g. UNILAG Main Gate" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Bike/keke cost to campus (₦)</label>
                    <input name="transport_cost" type="number" min="0" placeholder="e.g. 300" className={inputClass} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Route note</label>
                    <input name="route_note" type="text" placeholder="e.g. Walkable in the morning, bike is safer at night" className={inputClass} />
                  </div>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Distance from campus (mins walk)</label>
                  <input name="distance_minutes" type="number" min="1" placeholder="e.g. 5" required className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Rent per year (₦)</label>
                  <input name="price_per_year" type="number" min="1" placeholder="e.g. 350000" required className={inputClass} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Who is listing this property?</label>
                <select name="lister_type" disabled={user?.role === 'agent'} defaultValue={user?.role === 'agent' ? 'agent' : 'landlord'} required className={selectClass}>
                  <option value="agent">Agent</option>
                  <option value="landlord">Landlord</option>
                  <option value="direct_owner">Direct property owner</option>
                </select>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 sm:p-4">
                <h3 className="mb-1 text-sm font-semibold text-white">Move-in cost breakdown</h3>
                <p className="mb-4 text-xs text-zinc-500">Enter all extra fees students must pay before moving in. Use 0 if a fee does not apply.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Agency fee (₦)</label>
                    <input name="agency_fee" type="number" min="0" defaultValue="0" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Agreement fee (₦)</label>
                    <input name="agreement_fee" type="number" min="0" defaultValue="0" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Caution fee (₦)</label>
                    <input name="caution_fee" type="number" min="0" defaultValue="0" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Service charge (₦)</label>
                    <input name="service_charge" type="number" min="0" defaultValue="0" className={inputClass} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Other required fees (₦)</label>
                    <input name="other_fees" type="number" min="0" defaultValue="0" className={inputClass} />
                  </div>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Rooms available</label>
                  <input name="rooms_available" type="number" min="1" placeholder="e.g. 2" required className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Available from</label>
                  <input name="availability_date" type="date" required className={inputClass} />
                </div>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6">
            <h2 className="font-semibold text-white mb-4">Property details</h2>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Bathroom</label>
                  <select name="bathroom_type" className={selectClass}>
                    <option value="private">Private</option>
                    <option value="shared">Shared</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Furnishing</label>
                  <select name="furnishing" className={selectClass}>
                    <option value="furnished">Furnished</option>
                    <option value="semi_furnished">Semi-furnished</option>
                    <option value="unfurnished">Unfurnished</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelClass}>Gender policy</label>
                <select name="gender_policy" className={selectClass}>
                  <option value="mixed">Mixed</option>
                  <option value="female_only">Female only</option>
                  <option value="male_only">Male only</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Amenities</label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {AMENITY_OPTIONS.map((a) => (
                    <label key={a} className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={amenities.includes(a)}
                        onChange={() => toggleAmenity(a)}
                        className="rounded border-zinc-600 bg-zinc-800 text-indigo-600"
                      />
                      {a}
                    </label>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 sm:p-4">
                <h3 className="mb-1 text-sm font-semibold text-white">Room proof checklist</h3>
                <p className="mb-4 text-xs text-zinc-500">Tick what your photos or tour clearly show. Students trust listings that prove the important areas.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    ['proof_bedroom', 'Bedroom shown'],
                    ['proof_bathroom', 'Bathroom shown'],
                    ['proof_kitchen', 'Kitchen shown'],
                    ['proof_entrance', 'Compound / entrance shown'],
                    ['proof_water_source', 'Water source shown'],
                    ['proof_meter', 'Meter / power setup shown'],
                  ].map(([name, label]) => (
                    <label key={name} className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
                      <input name={name} type="checkbox" className="rounded border-zinc-600 bg-zinc-800 text-indigo-600" />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelClass}>House rules</label>
                <textarea name="house_rules" rows={3} placeholder="e.g. No loud music after 10pm..." className={`${inputClass} resize-none`} />
              </div>
            </div>
          </div>

          {/* Photos */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6">
            <h2 className="font-semibold text-white mb-1">Photos</h2>
            <p className="text-sm text-zinc-400 mb-4">Upload at least 5 photos. Clear, well-lit photos get more inquiries.</p>
            <PhotoUploader value={photos} onChange={setPhotos} />
            <div className="mt-4 space-y-3">
              <label className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={has360}
                  onChange={(e) => setHas360(e.target.checked)}
                  className="rounded border-zinc-600 bg-zinc-800 text-indigo-600"
                />
                Add a 360° virtual tour
              </label>

              {has360 && (
                <div className="bg-zinc-800/50 rounded-xl p-4 border border-zinc-700 space-y-4">
                  {/* Mode toggle */}
                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setTourMode('upload')}
                      className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                        tourMode === 'upload'
                          ? 'border-indigo-500 bg-indigo-600/20 text-indigo-400'
                          : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      Upload photos
                    </button>
                    <button
                      type="button"
                      onClick={() => setTourMode('url')}
                      className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                        tourMode === 'url'
                          ? 'border-indigo-500 bg-indigo-600/20 text-indigo-400'
                          : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      Paste tour link
                    </button>
                  </div>

                  {tourMode === 'upload' ? (
                    <div>
                      <p className="text-sm font-medium text-zinc-300 mb-1">Upload 360° equirectangular photos</p>
                      <p className="text-xs text-zinc-500 mb-3">
                        Use a 360° camera/app such as Ricoh Theta or Insta360, then upload one equirectangular photo per room. Google discontinued the old Street View phone capture flow; use{' '}
                        <a href="https://streetviewstudio.maps.google.com/" target="_blank" rel="noreferrer" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">Street View Studio</a>
                        {' '}only if you already have compatible 360 media.
                      </p>
                      <PhotoUploader value={tourPhotos} onChange={setTourPhotos} />
                      <PanoPreview photos={tourPhotos} />
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-medium text-zinc-300 mb-1">Paste your tour link</p>
                      <p className="text-xs text-zinc-500 mb-3">
                        Create a free tour on{' '}
                        <a href="https://kuula.co" target="_blank" rel="noreferrer" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">kuula.co</a>
                        {' '}or{' '}
                        <a href="https://matterport.com" target="_blank" rel="noreferrer" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">matterport.com</a>
                        , then paste the shareable link below. It will be embedded directly on your listing.
                      </p>
                      <input
                        type="url"
                        placeholder="https://kuula.co/share/... or https://my.matterport.com/show/?m=..."
                        value={tourUrl}
                        onChange={(e) => setTourUrl(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {verified && !draftId && (eligibility?.pilot_available || pilot) && (
            <label className="flex items-center gap-3 text-sm text-white">
              <input type="checkbox" checked={pilot} disabled={loading} onChange={e => setPilot(e.target.checked)} />
              {eligibility?.pilot_available ? 'Request a free pilot listing (admin approval required)' : 'Pilot place taken. Uncheck to continue with the paid listing.'}
            </label>
          )}
          {!verified && <Link className="block text-sm text-amber-300 underline" href="/dashboard/verify">Check verification status</Link>}
          {error && <p role="alert" className="text-sm text-red-400">{error} {draftId && (
            <Link href="/dashboard/listings" className="underline">View saved draft</Link>
          )}</p>}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/dashboard" className="flex-1 border border-zinc-700 text-zinc-300 py-3 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors text-center">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading || !verified || (pilot && !eligibility?.pilot_available)}
              className="flex-1 bg-indigo-600 text-white py-3 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating listing…' : pilot ? 'Submit for review' : 'Publish listing — ₦10,000'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function NewListingPage() {
  return (
    <RequireAuth role="landlord">
      <NewListingForm />
    </RequireAuth>
  )
}
