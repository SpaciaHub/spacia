'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ChevronLeft, Trash2 } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import PhotoUploader from '@/components/listings/PhotoUploader'
import PinPicker from '@/components/listings/PinPicker'
import dynamic from 'next/dynamic'
import { insideNigeria, type LatLng } from '@/lib/campus-geo'
import { api } from '@/lib/api'

const PanoPreview = dynamic(() => import('@/components/listings/PanoPreview'), { ssr: false })

const inputClass = "block w-full max-w-full min-w-0 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
const selectClass = "block w-full max-w-full min-w-0 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-base sm:text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
const labelClass = "block text-sm font-medium text-zinc-300 mb-1"

const AMENITY_OPTIONS = ['Generator', 'WiFi', 'Running water', 'CCTV', 'Security', 'Parking']

interface ListingFull {
  _id: string
  title: string
  property_type: string
  nearest_university: string
  address: string
  nearest_gate?: string
  transport_cost?: number
  route_note?: string
  distance_minutes: number
  location?: LatLng | null
  price_per_year: number
  agency_fee?: number
  agreement_fee?: number
  caution_fee?: number
  service_charge?: number
  other_fees?: number
  total_move_in_cost?: number
  lister_type?: 'direct_owner' | 'landlord' | 'agent'
  rooms_available: number
  availability_date: string
  bathroom_type: string
  furnishing: string
  gender_policy: string
  house_rules?: string
  room_proof?: Partial<Record<'bedroom' | 'bathroom' | 'kitchen' | 'entrance' | 'water_source' | 'meter', boolean>>
  amenities: string[]
  photos: string[]
  has_360_tour?: boolean
  tour_photos?: string[]
  tour_url?: string
  status: string
}

function EditListingForm() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const [listing, setListing] = useState<ListingFull | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState('')
  const [amenities, setAmenities] = useState<string[]>([])
  const [photos, setPhotos] = useState<string[]>([])
  const [has360, setHas360] = useState(false)
  const [tourMode, setTourMode] = useState<'upload' | 'url'>('upload')
  const [tourPhotos, setTourPhotos] = useState<string[]>([])
  const [tourUrl, setTourUrl] = useState('')
  const [status, setStatus] = useState('active')
  const [university, setUniversity] = useState('')
  const [pin, setPin] = useState<LatLng | null>(null)

  useEffect(() => {
    api.listings.getOwned(id)
      .then((data) => {
        const l = data as ListingFull
        setListing(l)
        setAmenities(l.amenities || [])
        setPhotos(l.photos || [])
        setHas360(Boolean(l.has_360_tour || l.tour_photos?.length || l.tour_url))
        setTourMode(l.tour_url ? 'url' : 'upload')
        setTourPhotos(l.tour_photos || [])
        setTourUrl(l.tour_url || '')
        setStatus(l.status)
        setUniversity(l.nearest_university)
        setPin(insideNigeria(l.location) ? { lat: l.location.lat, lng: l.location.lng } : null)
      })
      .catch(() => setError('Failed to load listing'))
      .finally(() => setLoading(false))
  }, [id])

  function toggleAmenity(a: string) {
    setAmenities((prev) => prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a])
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    if (new Set(photos).size < 5) return setError('Upload at least five different photos.')
    setSaving(true)
    const form = e.currentTarget
    const get = (name: string) => (form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)?.value
    const checked = (name: string) => (form.elements.namedItem(name) as HTMLInputElement)?.checked

    const body = {
      title: get('title'),
      property_type: get('property_type'),
      nearest_university: get('nearest_university'),
      address: get('address'),
      nearest_gate: get('nearest_gate'),
      transport_cost: Number(get('transport_cost') || 0),
      route_note: get('route_note'),
      distance_minutes: Number(get('distance_minutes')),
      location: pin,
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
      photos,
      has_360_tour: has360 && (tourPhotos.length > 0 || tourUrl.trim() !== ''),
      tour_photos: has360 && tourMode === 'upload' ? tourPhotos : [],
      tour_url: has360 && tourMode === 'url' ? tourUrl.trim() : undefined,
      status,
    }

    try {
      await api.listings.update(id, body)
      router.push('/dashboard')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      await api.listings.delete(id)
      router.push('/dashboard')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete')
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-zinc-400 mb-4">Listing not found or you don&apos;t have access.</p>
          <Link href="/dashboard" className="text-indigo-400 hover:text-indigo-300 text-sm">Back to dashboard</Link>
        </div>
      </div>
    )
  }

  const availabilityDate = listing.availability_date
    ? new Date(listing.availability_date).toISOString().split('T')[0]
    : ''

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-3xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        <Link href="/dashboard" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-6 w-fit transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Back to dashboard
        </Link>

        <div className="flex flex-col gap-4 mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Edit listing</h1>
            <p className="text-zinc-400 text-sm mt-1 truncate max-w-sm">{listing.title}</p>
          </div>
          <button
            onClick={() => setConfirmDelete(true)}
            className="flex items-center gap-2 border border-red-500/40 text-red-400 px-4 py-2 rounded-xl text-sm font-medium hover:bg-red-500/10 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>

        {error && (
          <div className="mb-6 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400">
            {error}
          </div>
        )}

        <form className="space-y-6" onSubmit={handleSubmit}>
          {/* Basic info */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6">
            <h2 className="font-semibold text-white mb-4">Basic information</h2>
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Property title</label>
                <input name="title" type="text" required defaultValue={listing.title} className={inputClass} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Property type</label>
                  <select name="property_type" required defaultValue={listing.property_type} className={selectClass}>
                    <option value="single_room">Single room</option>
                    <option value="self_contain">Self-contain</option>
                    <option value="mini_flat">Mini flat</option>
                    <option value="flat">Flat</option>
                    <option value="shared_room">Shared room</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Nearest university</label>
                  <select name="nearest_university" required defaultValue={listing.nearest_university} className={selectClass} onChange={(e) => setUniversity(e.target.value)}>
                    <option value="UNILAG">UNILAG</option>
                    <option value="UI">UI</option>
                    <option value="ABU">ABU</option>
                    <option value="UNN">UNN</option>
                    <option value="LASU">LASU</option>
                    <option value="OAU">OAU</option>
                    <option value="UNIBEN">UNIBEN</option>
                    <option value="UNIPORT">UNIPORT</option>
                    <option value="FUTA">FUTA</option>
                    <option value="FUTMINNA">FUTMINNA</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelClass}>Full address</label>
                <input name="address" type="text" required defaultValue={listing.address} className={inputClass} />
              </div>
              <PinPicker university={university} value={pin} onChange={setPin} />
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 sm:p-4">
                <h3 className="mb-1 text-sm font-semibold text-white">Campus route</h3>
                <p className="mb-4 text-xs text-zinc-500">Make the listing feel student-native by saying the exact gate and likely transport cost.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Nearest campus gate</label>
                    <input name="nearest_gate" type="text" defaultValue={listing.nearest_gate ?? ''} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Bike/keke cost to campus (₦)</label>
                    <input name="transport_cost" type="number" min="0" defaultValue={listing.transport_cost ?? 0} className={inputClass} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Route note</label>
                    <input name="route_note" type="text" defaultValue={listing.route_note ?? ''} className={inputClass} />
                  </div>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Distance to campus (minutes walk)</label>
                  <input name="distance_minutes" type="number" min="1" required defaultValue={listing.distance_minutes} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Price per year (₦)</label>
                  <input name="price_per_year" type="number" min="1" required defaultValue={listing.price_per_year} className={inputClass} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Who is listing this property?</label>
                <select name="lister_type" required defaultValue={listing.lister_type ?? 'agent'} className={selectClass}>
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
                    <input name="agency_fee" type="number" min="0" defaultValue={listing.agency_fee ?? 0} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Agreement fee (₦)</label>
                    <input name="agreement_fee" type="number" min="0" defaultValue={listing.agreement_fee ?? 0} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Caution fee (₦)</label>
                    <input name="caution_fee" type="number" min="0" defaultValue={listing.caution_fee ?? 0} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Service charge (₦)</label>
                    <input name="service_charge" type="number" min="0" defaultValue={listing.service_charge ?? 0} className={inputClass} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Other required fees (₦)</label>
                    <input name="other_fees" type="number" min="0" defaultValue={listing.other_fees ?? 0} className={inputClass} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6">
            <h2 className="font-semibold text-white mb-4">Details</h2>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Rooms available</label>
                  <input name="rooms_available" type="number" min="1" required defaultValue={listing.rooms_available} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Available from</label>
                  <input name="availability_date" type="date" required defaultValue={availabilityDate} className={inputClass} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>Bathroom</label>
                  <select name="bathroom_type" defaultValue={listing.bathroom_type} className={selectClass}>
                    <option value="shared">Shared</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Furnishing</label>
                  <select name="furnishing" defaultValue={listing.furnishing} className={selectClass}>
                    <option value="furnished">Furnished</option>
                    <option value="semi_furnished">Semi-furnished</option>
                    <option value="unfurnished">Unfurnished</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Gender policy</label>
                  <select name="gender_policy" defaultValue={listing.gender_policy} className={selectClass}>
                    <option value="mixed">Mixed</option>
                    <option value="female_only">Female only</option>
                    <option value="male_only">Male only</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelClass}>House rules (optional)</label>
                <textarea name="house_rules" rows={3} defaultValue={listing.house_rules || ''} placeholder="e.g. No loud music after 10pm" className={`${inputClass} resize-none`} />
              </div>
            </div>
          </div>

          {/* Amenities */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6">
            <h2 className="font-semibold text-white mb-4">Amenities</h2>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAmenity(a)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    amenities.includes(a)
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                      : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6">
            <h2 className="font-semibold text-white mb-1">Room proof checklist</h2>
            <p className="mb-4 text-xs text-zinc-500">Tick what your photos or tour clearly show.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ['proof_bedroom', 'bedroom', 'Bedroom shown'],
                ['proof_bathroom', 'bathroom', 'Bathroom shown'],
                ['proof_kitchen', 'kitchen', 'Kitchen shown'],
                ['proof_entrance', 'entrance', 'Compound / entrance shown'],
                ['proof_water_source', 'water_source', 'Water source shown'],
                ['proof_meter', 'meter', 'Meter / power setup shown'],
              ].map(([name, key, label]) => (
                <label key={name} className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
                  <input
                    name={name}
                    type="checkbox"
                    defaultChecked={Boolean(listing.room_proof?.[key as keyof NonNullable<ListingFull['room_proof']>])}
                    className="rounded border-zinc-600 bg-zinc-800 text-indigo-600"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          {/* Photos */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6">
            <h2 className="font-semibold text-white mb-1">Photos</h2>
            <p className="text-sm text-zinc-500 mb-4">Upload new photos or remove existing ones.</p>
            <PhotoUploader value={photos} onChange={setPhotos} />
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={has360}
                onChange={(e) => setHas360(e.target.checked)}
                className="rounded border-zinc-600 bg-zinc-800 text-indigo-600"
              />
              <span className="font-semibold text-white">Add a 360° virtual tour</span>
            </label>

            {has360 && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTourMode('upload')}
                    className={`rounded-lg border py-2 text-sm font-medium transition-colors ${
                      tourMode === 'upload'
                        ? 'border-indigo-500 bg-indigo-600/20 text-indigo-400'
                        : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                    }`}
                  >
                    Upload 360 photos
                  </button>
                  <button
                    type="button"
                    onClick={() => setTourMode('url')}
                    className={`rounded-lg border py-2 text-sm font-medium transition-colors ${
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
                    <p className="mb-1 text-sm font-medium text-zinc-300">Upload 360° equirectangular photos</p>
                    <p className="mb-3 text-xs text-zinc-500">
                      Use a 360° camera/app such as Ricoh Theta or Insta360, then upload one equirectangular photo per room.
                    </p>
                    <PhotoUploader value={tourPhotos} onChange={setTourPhotos} />
                    <PanoPreview photos={tourPhotos} />
                  </div>
                ) : (
                  <div>
                    <p className="mb-1 text-sm font-medium text-zinc-300">Paste your tour link</p>
                    <p className="mb-3 text-xs text-zinc-500">
                      Paste a public Matterport, Kuula, Panoee, or CloudPano share link. Matterport links should look like https://my.matterport.com/show/?m=MODEL_ID.
                    </p>
                    <input
                      type="url"
                      placeholder="https://my.matterport.com/show/?m=... or https://kuula.co/share/..."
                      value={tourUrl}
                      onChange={(e) => setTourUrl(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Status */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6">
            <h2 className="font-semibold text-white mb-4">Listing status</h2>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
              <option value="active">Active — visible to students</option>
              <option value="rented">Rented — hidden from search</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/dashboard" className="flex-1 border border-zinc-700 text-zinc-300 py-3 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors text-center">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-indigo-600 text-white py-3 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-4 sm:p-6 w-full max-w-sm">
            <h3 className="font-semibold text-white mb-2">Delete this listing?</h3>
            <p className="text-sm text-zinc-400 mb-6">
              This will permanently remove <span className="text-white">{listing.title}</span> and all associated data. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="flex-1 border border-zinc-700 text-zinc-300 py-2.5 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 bg-red-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-red-500 transition-colors disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Yes, delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function EditListingPage() {
  return (
    <RequireAuth role="landlord">
      <EditListingForm />
    </RequireAuth>
  )
}
