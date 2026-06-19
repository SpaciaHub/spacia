'use client'

export interface Filters {
  university: string
  nearest_gate: string
  min_price: string
  max_price: string
  max_total_cost: string
  property_types: string[]
  max_distance: string
  gender_policy: string
  amenities: string[]
  verified_only: boolean
  direct_owner_only: boolean
}

export const DEFAULT_FILTERS: Filters = {
  university: '',
  nearest_gate: '',
  min_price: '',
  max_price: '',
  max_total_cost: '',
  property_types: [],
  max_distance: '',
  gender_policy: '',
  amenities: [],
  verified_only: false,
  direct_owner_only: false,
}

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
  onPriceChange: (f: Filters) => void
  onClear: () => void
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

const GENDER_OPTIONS = [
  { label: 'Any', value: '' },
  { label: 'Mixed', value: 'mixed' },
  { label: 'Female only', value: 'female_only' },
  { label: 'Male only', value: 'male_only' },
]

const GATE_OPTIONS: Record<string, string[]> = {
  UNILAG: ['Gate 1', 'Gate 2', 'Akoka', 'Bariga', 'Yaba'],
  UI: ['Main Gate', 'Second Gate', 'Agbowo', 'Bodija'],
  ABU: ['Samaru Gate', 'Kongo Campus', 'Main Gate'],
  UNN: ['Main Gate', 'Odenigwe', 'Hilltop'],
  OAU: ['Campus Gate', 'Mayfair', 'Lagere'],
}

export default function FilterPanel({ filters, onChange, onPriceChange, onClear }: Props) {
  function toggleArray<K extends 'property_types' | 'amenities'>(key: K, value: string) {
    const arr = filters[key] as string[]
    onChange({
      ...filters,
      [key]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value],
    })
  }

  const hasActive = !!(
    filters.university || filters.nearest_gate || filters.min_price || filters.max_price || filters.max_total_cost ||
    filters.max_distance || filters.gender_policy || filters.verified_only || filters.direct_owner_only ||
    filters.property_types.length || filters.amenities.length
  )

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-5 lg:sticky lg:top-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Filters</h3>
        {hasActive && (
          <button onClick={onClear} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
            Clear all
          </button>
        )}
      </div>

      {/* University */}
      <div>
        <p className="text-xs font-medium text-zinc-400 mb-2">University</p>
        <select
          value={filters.university}
          onChange={(e) => onChange({ ...filters, university: e.target.value, nearest_gate: '' })}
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

      {/* Campus gate / area */}
      <div>
        <p className="text-xs font-medium text-zinc-400 mb-2">Campus gate / area</p>
        <select
          value={filters.nearest_gate}
          onChange={(e) => onChange({ ...filters, nearest_gate: e.target.value })}
          className={selectClass}
        >
          <option value="">Any gate or area</option>
          {(GATE_OPTIONS[filters.university] ?? [...new Set(Object.values(GATE_OPTIONS).flat())]).map((gate) => (
            <option key={gate} value={gate}>{gate}</option>
          ))}
        </select>
      </div>

      {/* Price */}
      <div>
        <p className="text-xs font-medium text-zinc-400 mb-2">Price range (₦/year)</p>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.min_price}
            onChange={(e) => onPriceChange({ ...filters, min_price: e.target.value })}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="number"
            placeholder="Max"
            value={filters.max_price}
            onChange={(e) => onPriceChange({ ...filters, max_price: e.target.value })}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-zinc-400 mb-2">Max total move-in cost</p>
        <input
          type="number"
          placeholder="Rent + fees"
          value={filters.max_total_cost}
          onChange={(e) => onPriceChange({ ...filters, max_total_cost: e.target.value })}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Property type */}
      <div>
        <p className="text-xs font-medium text-zinc-400 mb-2">Property type</p>
        <div className="space-y-2">
          {PROPERTY_TYPES.map(({ label, value }) => (
            <label key={value} className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.property_types.includes(value)}
                onChange={() => toggleArray('property_types', value)}
                className="rounded border-zinc-600 bg-zinc-800 text-indigo-600 focus:ring-indigo-500"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* Distance */}
      <div>
        <p className="text-xs font-medium text-zinc-400 mb-2">Distance from campus</p>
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

      {/* Gender policy */}
      <div>
        <p className="text-xs font-medium text-zinc-400 mb-2">Gender policy</p>
        <div className="flex flex-wrap gap-2">
          {GENDER_OPTIONS.map(({ label, value }) => (
            <button
              key={value}
              type="button"
              onClick={() => onChange({ ...filters, gender_policy: value })}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                filters.gender_policy === value
                  ? 'border-indigo-500 bg-indigo-600/20 text-indigo-400'
                  : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Amenities */}
      <div>
        <p className="text-xs font-medium text-zinc-400 mb-2">Amenities</p>
        <div className="space-y-2">
          {AMENITIES.map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.amenities.includes(a)}
                onChange={() => toggleArray('amenities', a)}
                className="rounded border-zinc-600 bg-zinc-800 text-indigo-600 focus:ring-indigo-500"
              />
              {a}
            </label>
          ))}
        </div>
      </div>

      {/* Verified only */}
      <div className="pt-2 border-t border-zinc-800">
        <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.verified_only}
            onChange={(e) => onChange({ ...filters, verified_only: e.target.checked })}
            className="rounded border-zinc-600 bg-zinc-800 text-indigo-600 focus:ring-indigo-500"
          />
          Verified landlords only
        </label>
        <label className="mt-3 flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.direct_owner_only}
            onChange={(e) => onChange({ ...filters, direct_owner_only: e.target.checked })}
            className="rounded border-zinc-600 bg-zinc-800 text-indigo-600 focus:ring-indigo-500"
          />
          No-agent / direct landlord only
        </label>
      </div>
    </div>
  )
}
