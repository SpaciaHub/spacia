import { Search, SlidersHorizontal } from 'lucide-react'
import ListingCard from '@/components/listings/ListingCard'
import FilterPanel from '@/components/listings/FilterPanel'

export default function ListingsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center gap-4">
          <div className="flex-1 flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search by university, area, or property type..."
              className="flex-1 bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
            />
          </div>
          <button className="flex items-center gap-2 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 flex gap-6">
        {/* Filter sidebar */}
        <aside className="w-64 shrink-0 hidden lg:block">
          <FilterPanel />
        </aside>

        {/* Listings grid */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-500">Showing results near <span className="font-medium text-gray-900">UNILAG</span></p>
            <select className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none text-gray-600">
              <option>Verified first</option>
              <option>Newest</option>
              <option>Price: Low to High</option>
              <option>Price: High to Low</option>
              <option>Closest to campus</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <ListingCard key={i} index={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
