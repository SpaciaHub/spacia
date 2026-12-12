'use client'

import type { Filters } from '@/components/listings/FilterPanel'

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

const DISTANCES = [
  { label: 'Any', value: '' },
  { label: '5 min', value: '5' },
  { label: '10 min', value: '10' },
  { label: '15 min', value: '15' },
]

export const UNIVERSITIES = ['UNILAG', 'UI', 'ABU', 'OAU', 'UNN']

export const GATE_OPTIONS: Record<string, string[]> = {
  UNILAG: ['Gate 1', 'Gate 2', 'Akoka', 'Bariga', 'Yaba'],
  UI: ['Main Gate', 'Second Gate', 'Agbowo', 'Bodija'],
  ABU: ['Samaru Gate', 'Kongo Campus', 'Main Gate'],
  UNN: ['Main Gate', 'Odenigwe', 'Hilltop'],
  OAU: ['Campus Gate', 'Mayfair', 'Lagere'],
}

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
  onPriceChange: (f: Filters) => void
  onClear: () => void
  showSchool?: boolean
}

function Group({ tag, label, children }: { tag: string; label: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-line py-5 first:border-t-0 first:pt-0">
      <legend className="float-left mb-3 w-full font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted">
        <span className="text-[var(--mo-signal)]">[{tag}]</span> {label}
      </legend>
      <div className="clear-left">{children}</div>
    </fieldset>
  )
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
        active ? 'border-[var(--mo-signal)] bg-[var(--mo-signal)] text-[var(--mo-on-signal)]' : 'border-line text-ink hover:border-ink'
      }`}
    >
      {children}
    </button>
  )
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-1 text-[15px] text-ink">
      <input type="checkbox" className="ls-check" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  )
}

// The same filters as before, set like a spec sheet: numbered groups, hairlines, pills and square ticks.
export default function SfFilters({ filters, onChange, onPriceChange, onClear, showSchool = true }: Props) {
  function toggle<K extends 'property_types' | 'amenities'>(key: K, value: string) {
    const arr = filters[key]
    onChange({ ...filters, [key]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value] })
  }

  const hasActive = Boolean(
    filters.university || filters.nearest_gate || filters.min_price || filters.max_price || filters.max_total_cost ||
      filters.max_distance || filters.gender_policy || filters.verified_only || filters.direct_owner_only ||
      filters.property_types.length || filters.amenities.length,
  )
  const gates = GATE_OPTIONS[filters.university] ?? [...new Set(Object.values(GATE_OPTIONS).flat())]
  let n = 0
  const t = () => String.fromCharCode(97 + n++)

  return (
    <div>
      <div className="mb-5 flex items-baseline justify-between">
        <p className="text-lg font-semibold tracking-[-0.02em] text-ink">Filters</p>
        {hasActive && (
          <button type="button" onClick={onClear} className="font-label text-[11px] uppercase tracking-[0.12em] text-[var(--mo-signal)] hover:underline">
            [Clear all]
          </button>
        )}
      </div>

      {showSchool && (
        <Group tag={t()} label="School">
          <div className="flex flex-wrap gap-2">
            <Pill active={!filters.university} onClick={() => onChange({ ...filters, university: '', nearest_gate: '' })}>All</Pill>
            {UNIVERSITIES.map((u) => (
              <Pill key={u} active={filters.university === u} onClick={() => onChange({ ...filters, university: filters.university === u ? '' : u, nearest_gate: '' })}>
                {u}
              </Pill>
            ))}
          </div>
        </Group>
      )}

      <Group tag={t()} label="Gate or area">
        <select value={filters.nearest_gate} onChange={(e) => onChange({ ...filters, nearest_gate: e.target.value })} className="ls-field" aria-label="Gate or area">
          <option value="">Any gate or area</option>
          {gates.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </Group>

      <Group tag={t()} label="Rent per year">
        <div className="grid grid-cols-2 gap-4">
          <label>
            <span className="sr-only">Minimum rent</span>
            <input type="number" inputMode="numeric" placeholder="₦ Min" value={filters.min_price} onChange={(e) => onPriceChange({ ...filters, min_price: e.target.value })} className="ls-field tabular-nums" />
          </label>
          <label>
            <span className="sr-only">Maximum rent</span>
            <input type="number" inputMode="numeric" placeholder="₦ Max" value={filters.max_price} onChange={(e) => onPriceChange({ ...filters, max_price: e.target.value })} className="ls-field tabular-nums" />
          </label>
        </div>
        <label className="mt-4 block">
          <span className="font-label text-[10px] uppercase tracking-[0.12em] text-ink-muted">Max total move-in (rent + fees)</span>
          <input type="number" inputMode="numeric" placeholder="₦ Any" value={filters.max_total_cost} onChange={(e) => onPriceChange({ ...filters, max_total_cost: e.target.value })} className="ls-field tabular-nums" />
        </label>
      </Group>

      <Group tag={t()} label="Walk to campus">
        <div className="flex flex-wrap gap-2">
          {DISTANCES.map((d) => (
            <Pill key={d.value} active={filters.max_distance === d.value} onClick={() => onChange({ ...filters, max_distance: d.value })}>
              {d.value ? `≤ ${d.label}` : d.label}
            </Pill>
          ))}
        </div>
      </Group>

      <Group tag={t()} label="Room type">
        <div className="flex flex-col">
          {PROPERTY_TYPES.map(({ label, value }) => (
            <Check key={value} checked={filters.property_types.includes(value)} onChange={() => toggle('property_types', value)}>
              {label}
            </Check>
          ))}
        </div>
      </Group>

      <Group tag={t()} label="Tenants">
        <div className="flex flex-wrap gap-2">
          {GENDER_OPTIONS.map((g) => (
            <Pill key={g.value} active={filters.gender_policy === g.value} onClick={() => onChange({ ...filters, gender_policy: g.value })}>
              {g.label}
            </Pill>
          ))}
        </div>
      </Group>

      <Group tag={t()} label="Amenities">
        <div className="flex flex-col">
          {AMENITIES.map((a) => (
            <Check key={a} checked={filters.amenities.includes(a)} onChange={() => toggle('amenities', a)}>
              {a}
            </Check>
          ))}
        </div>
      </Group>

      <Group tag={t()} label="Trust">
        <div className="flex flex-col">
          <Check checked={filters.verified_only} onChange={(v) => onChange({ ...filters, verified_only: v })}>
            Verified listers only
          </Check>
          <Check checked={filters.direct_owner_only} onChange={(v) => onChange({ ...filters, direct_owner_only: v })}>
            Direct landlord, no agent
          </Check>
        </div>
      </Group>
    </div>
  )
}
