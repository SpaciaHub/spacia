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
  { label: 'Shared', value: 'shared_room' },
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

function Label({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-[11px] font-semibold uppercase text-zinc-500">{children}</p>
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
    <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-white">More filters</p>
          <p className="mt-0.5 text-xs text-zinc-500">Everything stays in one horizontal control strip.</p>
        </div>
        {hasActive && (
          <button onClick={onClear} className="inline-flex w-fit rounded-md border border-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-400 transition-colors hover:border-zinc-700 hover:text-white">
            Clear all
          </button>
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.05fr_1.05fr_1.15fr_0.8fr_0.9fr]">
        <section>
          <Label>Campus</Label>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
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
        </section>

        <section>
          <Label>Budget</Label>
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
            placeholder="Max move-in"
            value={filters.max_total_cost}
            onChange={(event) => onPriceChange({ ...filters, max_total_cost: event.target.value })}
            className={`${inputClass} mt-2`}
          />
        </section>

        <section>
          <Label>Room Type</Label>
          <div className="flex flex-wrap gap-2">
            {PROPERTY_TYPES.map(({ label, value }) => {
              const active = filters.property_types.includes(value)
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => toggleArray('property_types', value)}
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
        </section>

        <section>
          <Label>Distance</Label>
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
          <div className="mt-2 grid grid-cols-2 gap-2">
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
        </section>

        <section>
          <Label>Trust</Label>
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={filters.verified_only}
                onChange={(event) => onChange({ ...filters, verified_only: event.target.checked })}
                className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
              />
              Verified listers
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={filters.direct_owner_only}
                onChange={(event) => onChange({ ...filters, direct_owner_only: event.target.checked })}
                className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
              />
              No-agent only
            </label>
          </div>
        </section>
      </div>

      <div className="mt-4 border-t border-zinc-800 pt-4">
        <Label>Amenities</Label>
        <div className="flex flex-wrap gap-2">
          {AMENITIES.map((amenity) => {
            const active = filters.amenities.includes(amenity)
            return (
              <button
                key={amenity}
                type="button"
                onClick={() => toggleArray('amenities', amenity)}
                className={cx(
                  'rounded-md border px-3 py-2 text-xs font-semibold transition-colors',
                  active
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-white',
                )}
              >
                {amenity}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
