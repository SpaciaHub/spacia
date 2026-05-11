'use client'

export interface Filters {
  university: string
  min_price: string
  max_price: string
  property_types: string[]
  max_distance: string
  gender_policy: string
  amenities: string[]
  verified_only: boolean
}

export const DEFAULT_FILTERS: Filters = {
  university: '',
  min_price: '',
  max_price: '',
  property_types: [],
  max_distance: '',
  gender_policy: '',
  amenities: [],
  verified_only: false,
}

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
  onApply: () => void
}

const selectClass = "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500"

const PROPERTY_TYPES = [
  { label: 'Single room', value: 'single_room' },
  { label: 'Self-contain', value: 'self_contain' },
  { label: 'Mini flat', value: 'mini_flat' },
  { label: 'Flat', value: 'flat' },
  { label: 'Shared room', value: 'shared_room' },
]
const AMENITIES = ['Generator', 'WiFi', 'Running water', 'Security', 'Parking']

export default function FilterPanel({ filters, onChange, onApply }: Props) {
  function toggle<K extends 'property_types' | 'amenities'>(key: K, value: string) {
    const arr = filters[key] as string[]
    onChange({
      ...filters,
      [key]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value],
    })
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-white mb-3">University</h3>
        <select
          value={filters.university}
          onChange={(e) => onChange({ ...filters, university: e.target.value })}
          className={selectClass}
        >
          <option value="">All universities</option>
          <option value="UNILAG">UNILAG</option>
          <option value="UI">UI</option>
          <option value="ABU">ABU</option>
          <option value="UNN">UNN</option>
          <option value="OAU">OAU</option>
        </select>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Price range (₦/year)</h3>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.min_price}
            onChange={(e) => onChange({ ...filters, min_price: e.target.value })}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="number"
            placeholder="Max"
            value={filters.max_price}
            onChange={(e) => onChange({ ...filters, max_price: e.target.value })}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Property type</h3>
        <div className="space-y-2">
          {PROPERTY_TYPES.map(({ label, value }) => (
            <label key={value} className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.property_types.includes(value)}
                onChange={() => toggle('property_types', value)}
                className="rounded border-zinc-600 bg-zinc-800 text-indigo-600"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Distance from campus</h3>
        <select
          value={filters.max_distance}
          onChange={(e) => onChange({ ...filters, max_distance: e.target.value })}
          className={selectClass}
        >
          <option value="">Any distance</option>
          <option value="5">Under 5 mins</option>
          <option value="10">Under 10 mins</option>
          <option value="15">Under 15 mins</option>
        </select>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Gender policy</h3>
        <div className="space-y-2">
          {[
            { label: 'Mixed', value: 'mixed' },
            { label: 'Female only', value: 'female_only' },
            { label: 'Male only', value: 'male_only' },
          ].map(({ label, value }) => (
            <label key={value} className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
              <input
                type="radio"
                name="gender"
                checked={filters.gender_policy === value}
                onChange={() => onChange({ ...filters, gender_policy: value })}
                className="border-zinc-600 text-indigo-600"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Amenities</h3>
        <div className="space-y-2">
          {AMENITIES.map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.amenities.includes(a)}
                onChange={() => toggle('amenities', a)}
                className="rounded border-zinc-600 bg-zinc-800 text-indigo-600"
              />
              {a}
            </label>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-zinc-800">
        <label className="flex items-center gap-2 text-sm font-medium text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.verified_only}
            onChange={(e) => onChange({ ...filters, verified_only: e.target.checked })}
            className="rounded border-zinc-600 bg-zinc-800 text-indigo-600"
          />
          Verified landlords only
        </label>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => onChange(DEFAULT_FILTERS)}
          className="flex-1 border border-zinc-700 text-zinc-400 py-2.5 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors"
        >
          Clear
        </button>
        <button
          onClick={onApply}
          className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors"
        >
          Apply
        </button>
      </div>
    </div>
  )
}
