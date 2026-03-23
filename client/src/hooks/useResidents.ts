import { useState, useEffect, useCallback } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import * as api from '../lib/api'
import type {
  Resident,
  ResidentCreateInput,
  ResidentUpdateInput,
  DashboardStats,
} from '../lib/types'

function computeStats(residents: Resident[]): DashboardStats {
  const total = residents.length
  const active = residents.filter((r) => r.status === 'active').length
  const assigned = residents.filter((r) => r.assigned_role).length

  const issueCounts: Record<string, number> = {}
  const engagementCounts: Record<string, number> = {}
  const zipCounts: Record<string, number> = {}
  const statusCounts: Record<string, number> = {}

  for (const r of residents) {
    if (r.issue) issueCounts[r.issue] = (issueCounts[r.issue] || 0) + 1
    for (const e of r.engagement_types || []) {
      engagementCounts[e] = (engagementCounts[e] || 0) + 1
    }
    if (r.zip) zipCounts[r.zip] = (zipCounts[r.zip] || 0) + 1
    statusCounts[r.status] = (statusCounts[r.status] || 0) + 1
  }

  const topIssue =
    Object.entries(issueCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—'

  return {
    total,
    active,
    assigned,
    byIssue: Object.entries(issueCounts).map(([label, count]) => ({ label, count })),
    byEngagement: Object.entries(engagementCounts).map(([label, count]) => ({ label, count })),
    byZip: Object.entries(zipCounts).map(([label, count]) => ({ label, count })),
    byStatus: Object.entries(statusCounts).map(([label, count]) => ({ label, count })),
    topIssue,
  }
}

const POLL_MS = 4000

export function useResidents() {
  const [residents, setResidents] = useState<Resident[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchResidents = useCallback(async () => {
    try {
      setError(null)
      const data = await api.getResidents()
      setResidents(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchResidents()
  }, [fetchResidents])

  // Realtime (Supabase) or polling (local Postgres)
  useEffect(() => {
    let pollId: ReturnType<typeof setInterval> | undefined
    let channel: RealtimeChannel | null = null
    let cancelled = false

    ;(async () => {
      const cfg = await api.getServerConfig()
      if (cancelled) return

      const forcePoll = import.meta.env.VITE_USE_SUPABASE === 'false'
      const wantRealtime =
        !forcePoll && cfg.useSupabaseRealtime && supabase !== null

      if (wantRealtime && supabase) {
        channel = supabase
          .channel('residents-changes')
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'residents' },
            (payload) => {
              setResidents((prev) => [payload.new as Resident, ...prev])
            }
          )
          .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'residents' },
            (payload) => {
              const updated = payload.new as Resident
              setResidents((prev) =>
                prev.map((r) => (r.id === updated.id ? updated : r))
              )
            }
          )
          .subscribe()
      } else {
        pollId = setInterval(() => {
          fetchResidents()
        }, POLL_MS)
      }
    })()

    return () => {
      cancelled = true
      if (pollId) clearInterval(pollId)
      if (channel && supabase) supabase.removeChannel(channel)
    }
  }, [fetchResidents])

  const createResident = useCallback(
    async (data: ResidentCreateInput) => {
      const result = await api.createResident(data)
      return result
    },
    []
  )

  const updateResident = useCallback(
    async (id: string, data: ResidentUpdateInput) => {
      const updated = await api.updateResident(id, data)
      setResidents((prev) =>
        prev.map((r) => (r.id === id ? updated : r))
      )
    },
    []
  )

  const stats = computeStats(residents)

  return {
    residents,
    loading,
    error,
    createResident,
    updateResident,
    stats,
    refetch: fetchResidents,
  }
}
