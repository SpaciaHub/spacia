import Link from 'next/link'
import { ChevronLeft, Upload } from 'lucide-react'

const inputClass = "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
const selectClass = "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
const labelClass = "block text-sm font-medium text-zinc-300 mb-1"

export default function NewListingPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-3xl mx-auto px-6 py-8">
        <Link href="/dashboard" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-6 w-fit transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Back to dashboard
        </Link>

        <h1 className="text-2xl font-bold text-white mb-2">Create a new listing</h1>
        <p className="text-zinc-400 text-sm mb-8">Fill in the details about your property</p>

        <form className="space-y-6">
          {/* Basic info */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <h2 className="font-semibold text-white mb-4">Basic information</h2>
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Property title</label>
                <input type="text" placeholder="e.g. Modern self-contain near UNILAG Gate 1" className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Property type</label>
                  <select className={selectClass}>
                    <option value="">Select type</option>
                    <option>Single room</option>
                    <option>Self-contain</option>
                    <option>Mini flat</option>
                    <option>Flat</option>
                    <option>Shared room</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Nearest university</label>
                  <select className={selectClass}>
                    <option value="">Select university</option>
                    <option>UNILAG</option>
                    <option>UI</option>
                    <option>ABU</option>
                    <option>UNN</option>
                    <option>OAU</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelClass}>Address</label>
                <input type="text" placeholder="Full property address" className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Distance from campus (mins walk)</label>
                  <input type="number" placeholder="e.g. 5" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Rent per year (₦)</label>
                  <input type="number" placeholder="e.g. 350000" className={inputClass} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Rooms available</label>
                  <input type="number" placeholder="e.g. 2" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Available from</label>
                  <input type="date" className={inputClass} />
                </div>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <h2 className="font-semibold text-white mb-4">Property details</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Bathroom</label>
                  <select className={selectClass}>
                    <option>Private</option>
                    <option>Shared</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Furnishing</label>
                  <select className={selectClass}>
                    <option>Furnished</option>
                    <option>Semi-furnished</option>
                    <option>Unfurnished</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelClass}>Gender policy</label>
                <select className={selectClass}>
                  <option>Mixed</option>
                  <option>Female only</option>
                  <option>Male only</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Amenities</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Generator', 'WiFi', 'Running water', 'CCTV', 'Security', 'Parking'].map((a) => (
                    <label key={a} className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
                      <input type="checkbox" className="rounded border-zinc-600 bg-zinc-800 text-indigo-600" />
                      {a}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelClass}>House rules</label>
                <textarea rows={3} placeholder="e.g. No loud music after 10pm, no overnight guests..." className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
              </div>
            </div>
          </div>

          {/* Photos */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <h2 className="font-semibold text-white mb-1">Photos</h2>
            <p className="text-sm text-zinc-400 mb-4">Upload at least 5 photos. Clear, well-lit photos get more inquiries.</p>
            <div className="border-2 border-dashed border-zinc-700 rounded-xl p-8 text-center hover:border-indigo-500 transition-colors cursor-pointer">
              <Upload className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
              <p className="text-sm text-zinc-400">Click to upload or drag and drop</p>
              <p className="text-xs text-zinc-600 mt-1">PNG, JPG up to 10MB each</p>
            </div>
            <div className="mt-4">
              <label className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
                <input type="checkbox" className="rounded border-zinc-600 bg-zinc-800 text-indigo-600" />
                I also have a 360° photo/video tour to upload
              </label>
            </div>
          </div>

          {/* Submit */}
          <div className="flex gap-3">
            <button type="button" className="flex-1 border border-zinc-700 text-zinc-300 py-3 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors">
              Save as draft
            </button>
            <button type="submit" className="flex-1 bg-indigo-600 text-white py-3 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors">
              Publish listing
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
