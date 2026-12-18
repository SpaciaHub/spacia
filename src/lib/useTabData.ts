'use client'

import useSWR from 'swr'
import { api } from './api'

const queries = {
  messages: api.messages.getAll,
  viewings: api.viewings.getAll,
  saved: api.saved.getAll,
  savedIds: api.saved.getIds,
  listings: api.listings.getMine,
  verification: api.verification.getStatus,
  studentReservations: api.reservations.mine,
  receivedReservations: api.reservations.received,
}

// Overview and the individual tabs use the same request keys and in-flight promises.
export function useTabData<T>(key: keyof typeof queries | null, refreshInterval = 0) {
  return useSWR<T>(key, (name: keyof typeof queries) => queries[name]() as Promise<T>, { refreshInterval })
}
