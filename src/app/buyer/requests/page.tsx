'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Clock, MapPin, MessageSquare, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SkeletonCard } from '@/components/ui/skeleton'
import { fetchMyRequests } from '@/lib/api'
import type { ProductRequest } from '@/lib/types'
import { getStatusLabel, getStatusVariant, formatRelativeTime, formatTimeRemaining, cn } from '@/lib/utils'

const filters = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'responses', label: 'Responses received' },
  { key: 'expired', label: 'Expired' },
  { key: 'cancelled', label: 'Cancelled' },
] as const

export default function BuyerRequestsPage() {
  const [requests, setRequests] = React.useState<ProductRequest[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState('')
  const [filter, setFilter] = React.useState<(typeof filters)[number]['key']>('all')

  React.useEffect(() => {
    fetchMyRequests()
      .then(setRequests)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = requests.filter((r) => {
    switch (filter) {
      case 'active':
        return !['expired', 'cancelled'].includes(r.status)
      case 'responses':
        return (r.response_count ?? 0) > 0 || r.status === 'offers_received'
      case 'expired':
        return r.status === 'expired'
      case 'cancelled':
        return r.status === 'cancelled'
      default:
        return true
    }
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="heading-3">My requests</h1>
          <p className="body-sm mt-1">Track your product requests and seller responses.</p>
        </div>
        <Link href="/buyer/new-request">
          <Button leftIcon={<Plus className="h-4 w-4" />}>New Request</Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter requests">
        {filters.map((f) => (
          <button
            key={f.key}
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
              filter === f.key
                ? 'bg-brand-primary text-white'
                : 'bg-card text-text-secondary border border-border hover:border-brand-primary/50'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg bg-error-light p-4 text-sm text-error" role="alert">{error}</div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <h3 className="heading-4 mb-2">
            {filter === 'all' ? 'No requests yet' : 'Nothing here'}
          </h3>
          <p className="body-sm mb-6">
            {filter === 'all'
              ? 'Submit your first product request and let nearby sellers come to you.'
              : 'No requests match this filter.'}
          </p>
          {filter === 'all' && (
            <Link href="/buyer/new-request">
              <Button>Submit a request</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((request, i) => (
            <motion.div
              key={request.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Link href={`/buyer/requests/${request.id}`} className="card card-hover block p-5">
                <div className="flex gap-4">
                  {request.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={request.image_url}
                      alt=""
                      className="h-20 w-20 shrink-0 rounded-card object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-card bg-sand-100 text-text-muted">
                      <MessageSquare className="h-8 w-8" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-text-primary truncate">{request.product_name}</h3>
                        <p className="body-sm mt-0.5">
                          {request.category?.name || 'Uncategorised'} · {formatRelativeTime(request.created_at)}
                        </p>
                      </div>
                      <Badge variant={getStatusVariant(request.status)}>
                        {getStatusLabel(request.status)}
                      </Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
                      {request.quantity && <span>Qty: {request.quantity} {request.unit}</span>}
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {request.location_text}
                      </span>
                      {!['expired', 'cancelled'].includes(request.status) && (
                        <span className="inline-flex items-center gap-1 text-warning">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {request.expires_at
  ? `${formatTimeRemaining(request.expires_at)} left`
  : 'Expiry unavailable'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}