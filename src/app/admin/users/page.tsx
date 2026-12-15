
'use client'

import * as React from 'react'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'
import { formatRelativeTime, cn } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

type AccountStatus = {
  id: string
  banned_until: string | null
}

export default function AdminUsersPage() {
  const [users, setUsers] = React.useState<Profile[]>([])
  const [suspendedUsers, setSuspendedUsers] = React.useState<Record<string, boolean>>({})
  const [loading, setLoading] = React.useState(true)
  const [searchTerm, setSearchTerm] = React.useState('')
  const [roleFilter, setRoleFilter] = React.useState<'all' | 'buyer' | 'seller' | 'admin'>('all')
  const [busyUsers, setBusyUsers] = React.useState<Record<string, boolean>>({})

  React.useEffect(() => {
    async function load() {
      try {
        const supabase = createClient()

        const [profilesResult, statusResponse] = await Promise.all([
          supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false }),
          fetch('/api/admin/users/status'),
        ])

        if (profilesResult.error) throw profilesResult.error

        if (!statusResponse.ok) {
          const result = await statusResponse.json()
          throw new Error(result.error || 'Unable to load account statuses.')
        }

        const statusResult = await statusResponse.json()
        const statusMap: Record<string, boolean> = {}

        ;(statusResult.users as AccountStatus[]).forEach((account) => {
          statusMap[account.id] =
            account.banned_until !== null &&
            new Date(account.banned_until).getTime() > Date.now()
        })

        setUsers((profilesResult.data ?? []) as Profile[])
        setSuspendedUsers(statusMap)
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : 'Unable to load users.'
        )
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      return (
        u.full_name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.phone?.includes(term)
      )
    }

    return true
  })

  const handleSuspend = async (id: string) => {
    const confirmed = window.confirm(
      'Are you sure you want to suspend this user? They will lose access to their account.'
    )

    if (!confirmed) return

    setBusyUsers((prev) => ({ ...prev, [id]: true }))

    try {
      const response = await fetch(`/api/admin/users/${id}/suspend`, {
        method: 'POST',
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to suspend user.')
      }

      setSuspendedUsers((prev) => ({ ...prev, [id]: true }))
      toast.success('User suspended successfully.')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to suspend user.'
      )
    } finally {
      setBusyUsers((prev) => ({ ...prev, [id]: false }))
    }
  }

  const handleReactivate = async (id: string) => {
    const confirmed = window.confirm(
      'Are you sure you want to reactivate this user? They will regain access to their account.'
    )

    if (!confirmed) return

    setBusyUsers((prev) => ({ ...prev, [id]: true }))

    try {
      const response = await fetch(`/api/admin/users/${id}/reactivate`, {
        method: 'POST',
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to reactivate user.')
      }

      setSuspendedUsers((prev) => ({ ...prev, [id]: false }))
      toast.success('User reactivated successfully.')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to reactivate user.'
      )
    } finally {
      setBusyUsers((prev) => ({ ...prev, [id]: false }))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-3">User management</h1>
        <p className="body-sm mt-1">
          View and manage all registered users.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <Input
            placeholder="Search name, email, phone..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex gap-2">
          {(['all', 'buyer', 'seller', 'admin'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-colors border',
                roleFilter === r
                  ? 'bg-brand-primary text-white border-brand-primary'
                  : 'bg-card text-text-secondary border-border hover:border-brand-primary/50'
              )}
            >
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-card" />
          ))}
        </div>
      ) : (
        <div className="card overflow-x-auto divide-y divide-border">
          <div className="min-w-[1050px]">
            <div className="px-5 py-3 font-medium text-text-secondary grid grid-cols-[1.3fr_2fr_0.8fr_1fr_0.9fr_0.9fr_1fr] gap-4 text-sm">
              <span>Name</span>
              <span>Email / Phone</span>
              <span>Role</span>
              <span>Location</span>
              <span>Joined</span>
              <span>Account</span>
              <span>Action</span>
            </div>

            {filtered.map((u) => {
              const isSuspended = suspendedUsers[u.id] ?? false
              const isBusy = busyUsers[u.id] ?? false

              return (
                <div
                  key={u.id}
                  className="px-5 py-4 min-w-[1050px] grid grid-cols-[1.3fr_2fr_0.8fr_1fr_0.9fr_0.9fr_1fr] gap-4 items-center"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
                      {u.full_name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium text-text-primary">
                      {u.full_name}
                    </span>
                  </div>

                  <div className="body-sm text-text-secondary">
                    <div>{u.email}</div>
                    {u.phone && <div>{u.phone}</div>}
                  </div>

                  <Badge
                    variant={
                      u.role === 'admin'
                        ? 'primary'
                        : u.role === 'seller'
                          ? 'success'
                          : 'neutral'
                    }
                  >
                    {u.role.toUpperCase()}
                  </Badge>

                  <span className="body-sm text-text-muted">
                    {u.preferred_location || '—'}
                  </span>

                  <span className="caption">
                    {formatRelativeTime(u.created_at)}
                  </span>

                  <Badge variant={isSuspended ? 'neutral' : 'success'}>
                    {isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                  </Badge>

                  <div>
                    {u.role !== 'admin' && (
                      isSuspended ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isBusy}
                          onClick={() => handleReactivate(u.id)}
                        >
                          {isBusy ? 'Please wait...' : 'Reactivate'}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-error"
                          disabled={isBusy}
                          onClick={() => handleSuspend(u.id)}
                        >
                          {isBusy ? 'Please wait...' : 'Suspend'}
                        </Button>
                      )
                    )}
                  </div>
                </div>
              )
            })}

            {filtered.length === 0 && (
              <div className="px-5 py-10 text-center body-sm text-text-muted">
                No users found.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
