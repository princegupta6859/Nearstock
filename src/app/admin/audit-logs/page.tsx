
'use client'

import * as React from 'react'
import { Search, RefreshCw, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import { formatRelativeTime } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

type AuditLog = {
  id: string
  admin_id: string
  action: string
  entity_type: string
  entity_id: string | null
  details: Record<string, unknown> | null
  created_at: string
}

type ProfileInfo = {
  id: string
  full_name: string
  email: string
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = React.useState<AuditLog[]>([])
  const [profiles, setProfiles] = React.useState<Record<string, ProfileInfo>>({})
  const [loading, setLoading] = React.useState(true)
  const [searchTerm, setSearchTerm] = React.useState('')
  const [actionFilter, setActionFilter] = React.useState('all')

  const loadLogs = React.useCallback(async () => {
    setLoading(true)

    try {
      const supabase = createClient()

      const { data: auditData, error: auditError } = await supabase
        .from('audit_logs')
        .select(
          'id, admin_id, action, entity_type, entity_id, details, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(100)

      if (auditError) throw auditError

      const auditLogs = (auditData ?? []) as AuditLog[]
      setLogs(auditLogs)

      const profileIds = Array.from(
        new Set(
          auditLogs
            .flatMap((log) => [log.admin_id, log.entity_id])
            .filter((id): id is string => Boolean(id))
        )
      )

      if (profileIds.length === 0) {
        setProfiles({})
        return
      }

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', profileIds)

      if (profileError) throw profileError

      const profileMap: Record<string, ProfileInfo> = {}

      ;(profileData ?? []).forEach((profile) => {
        profileMap[profile.id] = profile as ProfileInfo
      })

      setProfiles(profileMap)
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to load audit logs.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    loadLogs()
  }, [loadLogs])

  const filteredLogs = logs.filter((log) => {
    if (actionFilter !== 'all' && log.action !== actionFilter) {
      return false
    }

    const admin = profiles[log.admin_id]
    const affectedUser = log.entity_id
      ? profiles[log.entity_id]
      : undefined

    const term = searchTerm.toLowerCase()

    if (!term) return true

    return (
      log.action.toLowerCase().includes(term) ||
      log.entity_type.toLowerCase().includes(term) ||
      log.entity_id?.toLowerCase().includes(term) ||
      admin?.full_name?.toLowerCase().includes(term) ||
      admin?.email?.toLowerCase().includes(term) ||
      affectedUser?.full_name?.toLowerCase().includes(term) ||
      affectedUser?.email?.toLowerCase().includes(term)
    )
  })

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      user_suspended: 'User Suspended',
      user_reactivated: 'User Reactivated',
    }

    return labels[action] || action.replace(/_/g, ' ')
  }

  const getActionVariant = (action: string) => {
    if (action === 'user_suspended') return 'neutral' as const
    if (action === 'user_reactivated') return 'success' as const
    return 'primary' as const
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading-3">Audit logs</h1>
          <p className="body-sm mt-1">
            Monitor administrative activities and account changes.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadLogs}
          disabled={loading}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand-primary/10 p-3 text-brand-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="caption">Total recorded activities</p>
              <p className="text-2xl font-semibold text-text-primary">
                {loading ? '—' : logs.length}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand-primary/10 p-3 text-brand-primary">
              <Search className="h-5 w-5" />
            </div>
            <div>
              <p className="caption">Matching activities</p>
              <p className="text-2xl font-semibold text-text-primary">
                {loading ? '—' : filteredLogs.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <Input
            placeholder="Search admin, user, or action..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="h-10 rounded-lg border border-border bg-card px-3 text-sm text-text-primary"
        >
          <option value="all">All actions</option>
          <option value="user_suspended">User suspended</option>
          <option value="user_reactivated">User reactivated</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-card" />
          ))}
        </div>
      ) : (
        <div className="card overflow-x-auto divide-y divide-border">
          <div className="min-w-[950px]">
            <div className="grid grid-cols-[1.2fr_1.3fr_1.3fr_1fr_1fr] gap-4 px-5 py-3 text-sm font-medium text-text-secondary">
              <span>Action</span>
              <span>Admin</span>
              <span>Affected user</span>
              <span>Date</span>
              <span>Time</span>
            </div>

            {filteredLogs.map((log) => {
              const admin = profiles[log.admin_id]
              const affectedUser = log.entity_id
                ? profiles[log.entity_id]
                : undefined

              return (
                <div
                  key={log.id}
                  className="grid min-w-[950px] grid-cols-[1.2fr_1.3fr_1.3fr_1fr_1fr] items-center gap-4 px-5 py-4"
                >
                  <div className="space-y-1">
                    <Badge variant={getActionVariant(log.action)}>
                      {getActionLabel(log.action)}
                    </Badge>
                    <p className="caption">
                      {log.entity_type}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="font-medium text-text-primary truncate">
                      {admin?.full_name || 'Unknown admin'}
                    </p>
                    <p className="caption truncate">
                      {admin?.email || log.admin_id}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="font-medium text-text-primary truncate">
                      {affectedUser?.full_name || 'Unknown user'}
                    </p>
                    <p className="caption truncate">
                      {affectedUser?.email || log.entity_id || '—'}
                    </p>
                  </div>

                  <div>
                    <p className="body-sm text-text-primary">
                      {new Date(log.created_at).toLocaleDateString()}
                    </p>
                    <p className="caption">
                      {formatRelativeTime(log.created_at)}
                    </p>
                  </div>

                  <p className="body-sm text-text-secondary">
                    {new Date(log.created_at).toLocaleTimeString()}
                  </p>
                </div>
              )
            })}

            {filteredLogs.length === 0 && (
              <div className="px-5 py-10 text-center body-sm text-text-muted">
                No audit activities found.
              </div>
            )}
          </div>
        </div>
      )}

      <p className="caption">
        Showing up to 100 most recent recorded activities.
      </p>
    </div>
  )
}
