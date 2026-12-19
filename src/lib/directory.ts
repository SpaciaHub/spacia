'use client'

import useSWR from 'swr'
import { request } from './api'

export interface Campus {
  code: string
  name: string
  city: string
  country: string
  kind: string
  aliases: string[]
  areas: string[]
  gates: string[]
  count: number
  low: number
  high: number
}

function normalize(text: string) {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

export function matchSchools(all: Campus[], text: string) {
  const term = normalize(text)
  if (!term) return all
  const words = term.split(' ')
  return all.flatMap(s => {
    const names = [s.code, s.name, ...s.aliases].map(normalize)
    const index = [...names, ...s.areas, ...s.gates, s.city].map(normalize).join(' ')
    if (!words.every(word => index.includes(word))) return []
    const rank = names[0] === term ? 0 : names.includes(term) ? 1 : names.some(n => n.startsWith(term)) ? 2 : 3
    return [{ s, rank }]
  }).sort((a, b) => a.rank - b.rank).map(hit => hit.s)
}

export function findSchool(all: Campus[], value: string) {
  const term = normalize(value)
  if (!term) return
  const code = all.find(s => normalize(s.code) === term)
  if (code) return code
  const exact = all.filter(s => [s.name, ...s.aliases].some(name => normalize(name) === term))
  if (exact.length === 1) return exact[0]
}

export function useDirectory() {
  const { data, error, isLoading, mutate } = useSWR('schools', () => request<Campus[]>('/schools'), { dedupingInterval: 30000 })
  const schools = data ?? []
  return { schools, featured: schools.slice(0, 5), error, isLoading, mutate }
}

export function gatesFor(school?: Campus) {
  return school ? [...new Set([...school.gates, ...school.areas])] : []
}

export function schoolUrl(code: string) {
  return '/schools/' + encodeURIComponent(code.toLowerCase())
}

export function roomCount(s: Campus) {
  return s.count ? s.count + (s.count === 1 ? ' listing' : ' listings') : 'No listings yet'
}
