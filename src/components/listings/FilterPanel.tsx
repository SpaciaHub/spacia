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

const selectClass = 'h-10 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 text-sm text-white outline-none transition-colors focus:border-indigo-500/60'
const inputClass = 'h-10 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 text-sm text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-indigo-500/60'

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
  { label: 'Female', value: 'female_only' },
  { label: 'Male', value: 'male_only' },
]

const GATE_OPTIONS: Record<string, string[]> = {
  UNILAG: ['Gate 1', 'Gate 2', 'Akoka', 'Bariga', 'Yaba'],
  UI: ['Main Gate', 'Second Gate', 'Agbowo', 'Bodija'],
  ABU: ['Samaru Gate', 'Kongo Campus', 'Main Gate'],
  UNN: ['Main Gate', 'Odenigwe', 'Hilltop'],
  OAU: ['Campus Gate', 'Mayfair', 'Lagere'],
}

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-zinc-800 pt-4 first:border-t-0 first:pt-0">
      <h3 className="mb-3 text-xs font-semibold uppercase text-zinc-500">{title}</h3>
      {children}
    </section>
  )
}

export default function FilterPanel({ filters, onChange, onPriceChange, onClear }: Props) {
  function toggleArray<K extends 'property_types' | 'amenities'>(key: K, value: string) {
    const arr = filters[key] as string[]
    onChange({
      ...filters,
      [key]: arr.includes(value) ? arr.filter((item) => item !== value) : [...arr, value],
    })
  }

  const hasActive = Boolean(
    filters.university ||
      filters.nearest_gate ||
      filters.min_price ||
      filters.max_price ||
      filters.max_total_cost ||
      filters.max_distance ||
      filters.gender_policy ||
      filters.verified_only ||
      filters.direct_owner_only ||
      filters.property_types.length ||
      filters.amenities.length,
  )

  const gates = GATE_OPTIONS[filters.university] ?? [...new Set(Object.values(GATE_OPTIONS).flat())]

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 lg:sticky lg:top-24">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">Refine search</p>
          <p className="mt-0.5 text-xs text-zinc-500">Campus, cost, trust, and room type.</p>
        </div>
        {hasActive && (
          <button onClick={onClear} className="rounded-md border border-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-zinc-400 transition-colors hover:border-zinc-700 hover:text-white">
            Clear
          </button>
        )}
      </div>

      <div className="space-y-4">
        <Section title="Campus">
          <div className="space-y-2">
            <select
              value={filters.university}
              onChange={(event) => onChange({ ...filters, university: event.target.value, nearest_gate: '' })}
              className={selectClass}
            >
              <option value="">All universities</option>
              <option value="UNILAG">UNILAG</option>
              <option value="UI">UI</option>
              <option value="ABU">ABU</option>
              <option value="UNN">UNN</option>
              <option value="OAU">OAU</option>
            </select>
            <select
              value={filters.nearest_gate}
              onChange={(event) => onChange({ ...filters, nearest_gate: event.target.value })}
              className={selectClass}
            >
              <option value="">Any gate or area</option>
              {gates.map((gate) => (
                <option key={gate} value={gate}>{gate}</option>
              ))}
            </select>
          </div>
        </Section>

        <Section title="Budget">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="Min rent"
              value={filters.min_price}
              onChange={(event) => onPriceChange({ ...filters, min_price: event.target.value })}
              className={inputClass}
            />
            <input
              type="number"
              placeholder="Max rent"
              value={filters.max_price}
              onChange={(event) => onPriceChange({ ...filters, max_price: event.target.value })}
              className={inputClass}
            />
          </div>
          <input
            type="number"
            placeholder="Max total move-in cost"
            value={filters.max_total_cost}
            onChange={(event) => onPriceChange({ ...filters, max_total_cost: event.target.value })}
            className={`${inputClass} mt-2`}
          />
        </Section>

        <Section title="Property Type">
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
            {PROPERTY_TYPES.map(({ label, value }) => (
              <label key={value} className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700">
                <input
                  type="checkbox"
                  checked={filters.property_types.includes(value)}
                  onChange={() => toggleArray('property_types', value)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
                />
                {label}
              </label>
            ))}
          </div>
        </Section>

        <Section title="Distance">
          <select
            value={filters.max_distance}
            onChange={(event) => onChange({ ...filters, max_distance: event.target.value })}
            className={selectClass}
          >
            <option value="">Any distance</option>
            <option value="5">Under 5 mins</option>
            <option value="10">Under 10 mins</option>
            <option value="15">Under 15 mins</option>
          </select>
        </Section>

        <Section title="Gender Policy">
          <div className="grid grid-cols-2 gap-2">
            {GENDER_OPTIONS.map(({ label, value }) => {
              const active = filters.gender_policy === value
              return (
                <button
                  key={value || 'any'}
                  type="button"
                  onClick={() => onChange({ ...filters, gender_policy: value })}
                  className={cx(
                    'rounded-md border px-3 py-2 text-xs font-semibold transition-colors',
                    active
                      ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-white',
                  )}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </Section>

        <Section title="Amenities">
          <div className="space-y-2">
            {AMENITIES.map((amenity) => (
              <label key={amenity} className="flex cursor-pointer items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={filters.amenities.includes(amenity)}
                  onChange={() => toggleArray('amenities', amenity)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
                />
                {amenity}
              </label>
            ))}
          </div>
        </Section>

        <Section title="Trust">
          <div className="space-y-2">
            <label className="flex cursor-pointer items-start gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={filters.verified_only}
                onChange={(event) => onChange({ ...filters, verified_only: event.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
              />
              <span>
                Verified listers
                <span className="block text-xs text-zinc-600">Identity checked by Spacia.</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={filters.direct_owner_only}
                onChange={(event) => onChange({ ...filters, direct_owner_only: event.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
              />
              <span>
                No-agent/direct owner
                <span className="block text-xs text-zinc-600">Prioritize lower fee listings.</span>
              </span>
            </label>
          </div>
        </Section>
      </div>
    </div>
  )
}
