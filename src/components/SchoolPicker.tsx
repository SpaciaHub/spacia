'use client'

import { useId, useState } from 'react'
import { Search, X } from 'lucide-react'
import { matchSchools, useDirectory } from '@/lib/directory'
import { request } from '@/lib/api'

export function SchoolRequest({ initial = '' }: { initial?: string }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(initial)
  const [city, setCity] = useState('')
  const [state, setState] = useState<'ready' | 'busy' | 'sent'>('ready')
  const [error, setError] = useState('')
  async function send() {
    setError('')
    setState('busy')
    try {
      await request('/schools/requests', { method: 'POST', body: JSON.stringify({ name, city }) })
      setState('sent')
    } catch (e) {
      setState('ready')
      setError((e as Error).message)
    }
  }
  if (state === 'sent') return <p role="status" className="mt-3 text-sm">School submitted for review.</p>
  return (
    <div className="mt-3 text-sm">
      <button type="button" className="underline underline-offset-4" aria-expanded={open}
        onClick={() => { setOpen(!open); if (!open) setName(initial) }}>
        {open ? 'Cancel request' : 'Missing a school? Request it'}
      </button>
      {open && (
        <div className="mt-3 grid gap-3" onKeyDown={e => {
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault()
        }}>
          <input className="w-full min-w-0 rounded-md border border-current/30 bg-transparent p-3" placeholder="Full school name" aria-label="Full school name" value={name} onChange={e => setName(e.target.value)} maxLength={130} />
          <input className="w-full min-w-0 rounded-md border border-current/30 bg-transparent p-3" placeholder="Town or state" aria-label="Town or state" value={city} onChange={e => setCity(e.target.value)} maxLength={80} />
          {error && <p role="alert">{error}</p>}
          <button type="button" className="justify-self-start rounded-md bg-ink px-4 py-2 text-paper disabled:opacity-50"
            disabled={state === 'busy' || name.trim().length < 4 || city.trim().length < 2} onClick={send}>
            {state === 'busy' ? 'Sending...' : 'Submit request'}
          </button>
        </div>
      )}
    </div>
  )
}

interface Props {
  value: string
  onChange: (code: string) => void
  required?: boolean
  signup?: boolean
  className?: string
}

export default function SchoolPicker({ value, onChange, required, signup, className }: Props) {
  const { schools, isLoading, error, mutate } = useDirectory()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const id = useId()
  const selected = schools.find(s => s.code === value)
  const results = matchSchools(schools, query).slice(0, 20)
  const expanded = open || signup
  function choose(code: string) {
    setQuery('')
    setOpen(false)
    setIndex(0)
    onChange(code)
  }
  return (
    <div className="min-w-0" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      {required && <input type="hidden" name="nearest_university" value={value} />}
      <div className="relative">
        <input type="text" role="combobox" autoComplete="off" aria-label="Find a school" aria-autocomplete="list"
          aria-expanded={!!expanded} aria-controls={id} aria-activedescendant={expanded && results[index] ? id + index : undefined}
          className={(className || 'w-full min-w-0 rounded-md border border-current/25 bg-transparent py-3 text-base') + ' !px-10'}
          placeholder="School, town or area" value={open || signup ? query : selected ? selected.code + ' · ' + selected.name : value}
          required={required} pattern={required && !value ? '(?!)' : undefined}
          title="Select a school from the results"
          onInvalid={() => setOpen(true)}
          onFocus={() => { setOpen(true); setIndex(0) }}
          onClick={() => setOpen(true)}
          onChange={e => { setQuery(e.target.value); setOpen(true); setIndex(0); if (value && !signup) onChange('') }}
          onKeyDown={e => {
            if (e.key === 'Escape') { setOpen(false); setQuery('') }
            if (e.key === 'Enter') { e.preventDefault(); if (expanded && results[index]) choose(results[index].code) }
            if (['ArrowDown', 'ArrowUp'].includes(e.key) && results.length) {
              e.preventDefault()
              setOpen(true)
              const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
              setIndex(next)
              document.getElementById(id + next)?.scrollIntoView({ block: 'nearest' })
            }
          }} />
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" />
        {(query || value) && !signup && <button type="button" aria-label="Clear school" title="Clear school" className="absolute right-2 top-1/2 -translate-y-1/2 p-1" onClick={() => choose('')}><X className="size-4" /></button>}
      </div>
      {expanded && (
        <div className="mt-2">
          <div id={id} role="listbox" aria-label="Schools" className="max-h-60 overflow-y-auto overscroll-contain">
            {results.map((s, i) => (
              <button id={id + i} type="button" role="option" aria-selected={value === s.code} key={s.code}
                tabIndex={-1} onMouseDown={e => e.preventDefault()} onClick={() => choose(s.code)}
                className={'block w-full border-b border-current/15 px-3 py-2.5 text-left text-sm hover:bg-current/10 ' + (index === i ? 'bg-current/10' : '')}>
                <strong>{s.code}</strong> · {s.name}{s.city && <span className="block text-xs opacity-75">{s.city}</span>}
              </button>
            ))}
          </div>
          {!results.length && (error ? <button type="button" onClick={() => mutate()}>Retry loading schools</button> :
            <p className="text-sm">{isLoading ? 'Loading schools...' : 'No matching school.'}</p>)}
          <SchoolRequest initial={query} />
        </div>
      )}
    </div>
  )
}
