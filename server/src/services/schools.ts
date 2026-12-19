import seed from '../data/schools.json'
import { School } from '../models/School'
import Listing from '../models/Listing'
import { publicListings } from './publication'

export interface Campus {
  code: string
  name: string
  country: string
  kind: string
  city: string
  aliases: string[]
  areas: string[]
  gates: string[]
}

export function normalize(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

const initial: Campus[] = seed.map(row => ({
  city: '', aliases: [], areas: [], gates: [], country: 'NG', ...row,
}))
export async function directory(): Promise<Campus[]> {
  const extra = await School.find({ status: 'approved' }).lean()
  return initial.concat(extra.map(row => ({
    code: row.code!, name: row.name, country: row.country, kind: row.kind!, city: row.city,
    areas: [], gates: [], aliases: [],
  })))
}

export function identify(schools: Campus[], value: string) {
  const q = normalize(value)
  if (!q) return
  const code = schools.find(s => normalize(s.code) === q)
  if (code) return code
  const matches = schools.filter(s => [s.name, ...s.aliases].some(key => normalize(key) === q))
  return matches.length === 1 ? matches[0] : undefined
}

export function schoolFilter(school: Campus) {
  return { $in: [school.code, school.name, ...school.aliases] }
}

export function mentionedSchool(schools: Campus[], prompt: string) {
  const query = ' ' + normalize(prompt) + ' '
  let best = ''
  let result: string | undefined
  for (const school of schools) {
    for (const alias of [school.code, school.name, ...school.aliases, ...school.areas]) {
      const word = normalize(alias)
      if (word.length <= best.length || word.length < 2 || !query.includes(' ' + word + ' ')) continue
      if (word.length <= 3 && !prompt.includes(alias) && !query.includes(' near ' + word + ' ') && !identify(schools, prompt)) continue
      best = word
      result = school.code
    }
  }
  return result
}

export async function publicDirectory() {
  const schools = await directory()
  const rows = await Listing.aggregate([
    { $match: { ...await publicListings(), is_demo: { $ne: true },
      $nor: [{ availability_confirmed_at: { $lt: new Date(Date.now() - 60 * 86400000) } }] } },
    { $group: { _id: '$nearest_university', count: { $sum: 1 },
      low: { $min: '$price_per_year' }, high: { $max: '$price_per_year' },
      gates: { $addToSet: '$nearest_gate' } } },
  ])
  const index = new Map(schools.map(s => [s.code, { ...s, count: 0, low: 0, high: 0 }]))
  for (const row of rows) {
    if (typeof row._id !== 'string') continue
    const match = identify(schools, row._id)
    if (!match) continue
    const entry = index.get(match.code)!
    entry.low = entry.count ? Math.min(entry.low, row.low) : row.low
    entry.high = Math.max(entry.high, row.high)
    entry.count += row.count
    entry.gates = [...new Set([...entry.gates, ...row.gates.filter((g: unknown) =>
      typeof g === 'string' && g.trim() && g.length <= 80)])].slice(0, 20)
  }
  return [...index.values()].sort((a, b) => b.count - a.count)
}
