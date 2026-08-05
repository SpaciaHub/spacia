'use client'

import { useId } from 'react'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'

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

const selectClass =
  "w-full rounded-md border px-3 py-2 font-mono text-sm outline-none transition-colors focus:ring-2 focus:ring-indigo-500/50"
const inputClass =
  "w-full rounded-md border px-3 py-2 font-mono text-sm outline-none transition-colors focus:ring-2 focus:ring-indigo-500/50"
const fieldStyle = { background: 'var(--loupe-bg)', borderColor: 'var(--loupe-mount-border)', color: 'var(--loupe-ink)' }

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

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--loupe-ink-secondary)' }}>
      {children}
    </p>
  )
}

/* Native checkbox kept fully functional underneath (sr-only, not display:none) —
   this is purely a visual skin so keyboard/screen-reader semantics are unchanged.
   Visual state is driven directly from the `checked` prop (not CSS peer-selectors)
   since the value is already known at render time — simpler and cascade-proof. */
function LoupeCheckbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm" style={{ color: 'var(--loupe-ink)' }}>
      <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
        <input type="checkbox" checked={checked} onChange={onChange} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        <span
          className="pointer-events-none absolute inset-0 rounded-full border transition-colors"
          style={{ borderColor: checked ? 'var(--loupe-stamp)' : 'var(--loupe-mount-border)' }}
        />
        <Check
          className="pointer-events-none h-3 w-3 text-[var(--loupe-stamp)] transition-all"
          style={{ opacity: checked ? 1 : 0, transform: checked ? 'scale(1)' : 'scale(0)' }}
          strokeWidth={3}
        />
      </span>
      {label}
    </label>
  )
}

/* Track + thumb switch, same direct-state-driven pattern as LoupeCheckbox. */
function LoupeToggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm" style={{ color: 'var(--loupe-ink)' }}>
      {label}
      <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
        />
        <span
          className="pointer-events-none absolute inset-0 rounded-full border transition-colors"
          style={{
            borderColor: checked ? 'color-mix(in srgb, var(--loupe-stamp) 50%, transparent)' : 'var(--loupe-mount-border)',
            background: checked ? 'color-mix(in srgb, var(--loupe-stamp) 25%, transparent)' : 'var(--loupe-bg)',
          }}
        />
        <span
          className="pointer-events-none relative ml-0.5 h-3.5 w-3.5 rounded-full transition-transform"
          style={{
            transform: checked ? 'translateX(1rem)' : 'translateX(0)',
            background: checked ? 'var(--loupe-stamp)' : 'var(--loupe-ink-secondary)',
          }}
        />
      </span>
    </label>
  )
}

export default function FilterPanel({ filters, onChange, onPriceChange, onClear }: Props) {
  const thumbId = `gender-thumb-${useId()}`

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
    <div
      className="space-y-5 rounded-md border p-5 backdrop-blur-xl lg:sticky lg:top-4"
      style={{ background: 'var(--loupe-rail-bg)', borderColor: 'var(--loupe-rail-border)' }}
    >
      <div className="flex items-center justify-between">
        <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--loupe-ink)' }}>
          Control rail
        </h3>
        {hasActive && (
          <button onClick={onClear} className="text-xs text-indigo-400 transition-colors hover:text-indigo-300">
            Clear all
          </button>
        )}
      </div>

      {/* University */}
      <div>
        <SectionLabel>University</SectionLabel>
        <select
          value={filters.university}
          onChange={(e) => onChange({ ...filters, university: e.target.value, nearest_gate: '' })}
          className={selectClass}
          style={fieldStyle}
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
        <SectionLabel>Campus gate / area</SectionLabel>
        <select
          value={filters.nearest_gate}
          onChange={(e) => onChange({ ...filters, nearest_gate: e.target.value })}
          className={selectClass}
          style={fieldStyle}
        >
          <option value="">Any gate or area</option>
          {(GATE_OPTIONS[filters.university] ?? [...new Set(Object.values(GATE_OPTIONS).flat())]).map((gate) => (
            <option key={gate} value={gate}>{gate}</option>
          ))}
        </select>
      </div>

      {/* Price */}
      <div>
        <SectionLabel>Price range (₦/year)</SectionLabel>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.min_price}
            onChange={(e) => onPriceChange({ ...filters, min_price: e.target.value })}
            className={inputClass}
            style={fieldStyle}
          />
          <input
            type="number"
            placeholder="Max"
            value={filters.max_price}
            onChange={(e) => onPriceChange({ ...filters, max_price: e.target.value })}
            className={inputClass}
            style={fieldStyle}
          />
        </div>
      </div>

      <div>
        <SectionLabel>Max total move-in cost</SectionLabel>
        <input
          type="number"
          placeholder="Rent + fees"
          value={filters.max_total_cost}
          onChange={(e) => onPriceChange({ ...filters, max_total_cost: e.target.value })}
          className={inputClass}
          style={fieldStyle}
        />
      </div>

      {/* Property type */}
      <div>
        <SectionLabel>Property type</SectionLabel>
        <div className="space-y-2.5">
          {PROPERTY_TYPES.map(({ label, value }) => (
            <LoupeCheckbox
              key={value}
              checked={filters.property_types.includes(value)}
              onChange={() => toggleArray('property_types', value)}
              label={label}
            />
          ))}
        </div>
      </div>

      {/* Distance */}
      <div>
        <SectionLabel>Distance from campus</SectionLabel>
        <select
          value={filters.max_distance}
          onChange={(e) => onChange({ ...filters, max_distance: e.target.value })}
          className={selectClass}
          style={fieldStyle}
        >
          <option value="">Any distance</option>
          <option value="5">Under 5 mins</option>
          <option value="10">Under 10 mins</option>
          <option value="15">Under 15 mins</option>
        </select>
      </div>

      {/* Gender policy — segmented, with a shared-layout sliding mark */}
      <div>
        <SectionLabel>Gender policy</SectionLabel>
        <div className="flex flex-wrap gap-2">
          {GENDER_OPTIONS.map(({ label, value }) => {
            const active = filters.gender_policy === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => onChange({ ...filters, gender_policy: value })}
                className="relative rounded-full border px-3 py-1 text-xs font-medium transition-colors"
                style={{
                  borderColor: active ? 'var(--loupe-stamp)' : 'var(--loupe-mount-border)',
                  color: active ? 'var(--loupe-stamp)' : 'var(--loupe-ink-secondary)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId={thumbId}
                    className="absolute inset-0 rounded-full bg-[var(--loupe-stamp)]/10"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative">{label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Amenities */}
      <div>
        <SectionLabel>Amenities</SectionLabel>
        <div className="space-y-2.5">
          {AMENITIES.map((a) => (
            <LoupeCheckbox key={a} checked={filters.amenities.includes(a)} onChange={() => toggleArray('amenities', a)} label={a} />
          ))}
        </div>
      </div>

      {/* Verified only */}
      <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--loupe-mount-border)' }}>
        <LoupeToggle
          checked={filters.verified_only}
          onChange={(v) => onChange({ ...filters, verified_only: v })}
          label="Verified landlords only"
        />
        <LoupeToggle
          checked={filters.direct_owner_only}
          onChange={(v) => onChange({ ...filters, direct_owner_only: v })}
          label="No-agent / direct landlord only"
        />
      </div>
    </div>
  )
}
