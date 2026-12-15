'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Package, Bell, Clock, CheckCircle2, Plus, ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SkeletonCard, Skeleton } from '@/components/ui/skeleton'
import { fetchMyRequests, fetchNotifications } from '@/lib/api'
import type { ProductRequest, Notification } from '@/lib/types'
import { getStatusLabel, getStatusVariant, formatRelativeTime, formatTimeRemaining } from '@/lib/utils'
import { useAuth } from '@/hooks/use-auth'

export default function BuyerDashboardPage() {
  const { user } = useAuth()
  const [requests, setRequests] = React.useState<ProductRequest[]>([])
  const [notifications, setNotifications] = React.useState<Notification[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [reqs, notifs] = await Promise.all([
          fetchMyRequests(),
          fetchNotifications(),
        ])
        if (!cancelled) {
          setRequests(reqs)
          setNotifications(notifs)
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load dashboard')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const activeRequests = requests.filter((r) =>
    !['expired', 'cancelled'].includes(r.status)
  )
  const offersReceived = requests.filter((r) => (r.response_count ?? 0) > 0 || r.status === 'offers_received')
  const completedRequests = requests.filter((r) => ['expired', 'cancelled'].includes(r.status))
  const unreadNotifications = notifications.filter((n) => !n.is_read)

  const stats = [
    { label: 'Active Requests', value: activeRequests.length, icon: Package, color: 'text-brand-primary bg-brand-primary/10' },
    { label: 'Offers Received', value: offersReceived.length, icon: CheckCircle2, color: 'text-success bg-success-light' },
    { label: 'Unread Alerts', value: unreadNotifications.length, icon: Bell, color: 'text-warning bg-warning-light' },
    { label: 'Past Requests', value: completedRequests.length, icon: Clock, color: 'text-text-muted bg-sand-200' },
  ]

  const firstName = user?.user_metadata?.full_name?.split(' ')[0] || 'there'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="heading-3">Welcome back, {firstName}</h1>
          <p className="body-sm mt-1">Here's what's happening with your product requests.</p>
        </div>
        <Link href="/buyer/new-request">
          <Button leftIcon={<Plus className="h-4 w-4" />}>New Request</Button>
        </Link>
      </div>

      {error && (
        <div className="rounded-lg bg-error-light p-4 text-sm text-error" role="alert">
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="card p-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="body-sm">{stat.label}</p>
                {loading ? (
                  <Skeleton className="mt-1 h-8 w-12" />
                ) : (
                  <p className="mt-1 text-3xl font-heading font-bold text-text-primary">{stat.value}</p>
                )}
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.color}`}>
                <stat.icon className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Active requests */}
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="heading-4">Recent requests</h2>
            <Link href="/buyer/requests" className="link text-sm inline-flex items-center gap-1">
              View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-4">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : requests.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
                <Package className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="heading-4 mb-2">No requests yet</h3>
              <p className="body-sm mb-6">
                Submit your first product request and let nearby sellers come to you.
              </p>
              <Link href="/buyer/new-request">
                <Button>Submit your first request</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {requests.slice(0, 5).map((request) => (
                <Link
                  key={request.id}
                  href={`/buyer/requests/${request.id}`}
                  className="card card-hover block p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-text-primary truncate">{request.product_name}</h3>
                      <p className="body-sm mt-0.5">
                        {request.category?.name} · {formatRelativeTime(request.created_at)}
                      </p>
                    </div>
                    <Badge variant={getStatusVariant(request.status)}>
                      {getStatusLabel(request.status)}
                    </Badge>
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-text-muted">
                    {request.quantity && <span>Qty: {request.quantity} {request.unit}</span>}
                    <span>{request.location_text}</span>
                    {!['expired', 'cancelled'].includes(request.status) && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {request.expires_at
  ? formatTimeRemaining(request.expires_at)
  : 'Expiry unavailable'}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Notifications preview */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="heading-4">Activity</h2>
            <Link href="/buyer/notifications" className="link text-sm inline-flex items-center gap-1">
              All <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full rounded-card" />)}
            </div>
          ) : notifications.length === 0 ? (
            <div className="card p-6 text-center">
              <Bell className="mx-auto mb-2 h-8 w-8 text-text-muted" aria-hidden="true" />
              <p className="body-sm">No activity yet. Notifications about seller responses will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.slice(0, 6).map((n) => (
                <div
                  key={n.id}
                  className={`card p-4 ${!n.is_read ? 'border-brand-primary/40 bg-brand-primary/[0.03]' : ''}`}
                >
                  <p className="text-sm font-medium text-text-primary">{n.title}</p>
                  <p className="body-sm mt-0.5 line-clamp-2">{n.message}</p>
                  <p className="caption mt-1">{formatRelativeTime(n.created_at)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}