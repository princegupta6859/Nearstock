'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Inbox, MapPin, Clock, ImageIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { SkeletonCard } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { fetchIncomingRequests, fetchCategories } from '@/lib/api'
import type { RequestRecipient, ProductRequest, Category } from '@/lib/types'
import { formatRelativeTime, formatTimeRemaining, cn } from '@/lib/utils'

const statusFilters = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending response' },
  { key: 'responded', label: 'Responded' },
  { key: 'expired', label: 'Expired requests' },
] as const

export default function SellerRequestsPage() {
  const [recipients, setRecipients] = React.useState<(RequestRecipient & { request?: ProductRequest })[]>([])
  const [categories, setCategories] = React.useState<Category[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<(typeof statusFilters)[number]['key']>('all')
  const [categoryFilter, setCategoryFilter] = React.useState('all')

  React.useEffect(() => {
    Promise.all([fetchIncomingRequests(), fetchCategories(false)])
      .then(([recs, cats]) => {
        setRecipients(recs)
        setCategories(cats)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load requests'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = recipients.filter((r) => {
    const req = r.request
    if (!req) return false
    const expired = req.expires_at
  ? new Date(req.expires_at).getTime() < Date.now()
  : false

    if (categoryFilter !== 'all' && req.category_id !== categoryFilter) return false

    switch (statusFilter) {
      case 'pending':
        return r.response_status === 'pending' && !expired
      case 'responded':
        return ['offer_received', 'alternative_offered', 'rejected'].includes(r.response_status)
      case 'expired':
        return expired
      default:
        return true
    }
  })

  const responseBadge = (r: RequestRecipient, expired: boolean) => {
    if (expired && r.response_status === 'pending') return <Badge variant="neutral">Expired — no response sent</Badge>
    switch (r.response_status) {
      case 'pending': return <Badge variant="warning">Pending response</Badge>
      case 'offer_received': return <Badge variant="success">Offer sent</Badge>
      case 'alternative_offered': return <Badge variant="primary">Alternative sent</Badge>
      case 'rejected': return <Badge variant="error">Marked unavailable</Badge>
      case 'no_response': return <Badge variant="neutral">No response</Badge>
      default: return null
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-3">Incoming requests</h1>
        <p className="body-sm mt-1">
          Customer requests matching your product categories and service area.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-error-light p-4 text-sm text-error" role="alert">{error}</div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {statusFilters.map((f) => (
          <button
            key={f.key}
            onClick={() => setStatusFilter(f.key)}
            aria-pressed={statusFilter === f.key}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
              statusFilter === f.key
                ? 'bg-brand-primary text-white'
                : 'border border-border bg-card text-text-secondary hover:border-brand-primary/50'
            )}
          >
            {f.label}
          </button>
        ))}
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-48" aria-label="Filter by category">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <SkeletonCard key={i} />)}</div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <Inbox className="mx-auto mb-3 h-10 w-10 text-text-muted" aria-hidden="true" />
          <h3 className="heading-4 mb-2">No requests here</h3>
          <p className="body-sm">
            {recipients.length === 0
              ? "When customers near you search for products you deal in, their requests will appear here."
              : 'No requests match the selected filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((r, i) => {
            const req = r.request!
            const expired = req.expires_at
  ? new Date(req.expires_at).getTime() < Date.now()
  : false
            return (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Link
                  href={`/seller/requests/${r.request_id}`}
                  className={cn('card card-hover block p-5', r.response_status === 'pending' && !expired && 'border-brand-primary/40')}
                >
                  <div className="flex gap-4">
                    {req.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={req.image_url} alt="" className="h-20 w-20 shrink-0 rounded-card object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-card bg-sand-100 text-text-muted">
                        <ImageIcon className="h-8 w-8" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-text-primary truncate">{req.product_name}</h3>
                          <p className="body-sm mt-0.5">
                            {req.category?.name}
                            {req.quantity ? ` · Qty: ${req.quantity} ${req.unit}` : ''}
                          </p>
                        </div>
                        {responseBadge(r, expired)}
                      </div>
                      {req.brand_preference && (
                        <p className="caption mt-1">Brand preference: {req.brand_preference}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          {req.location_text}
                          {r.distance_km != null && ` · ~${Number(r.distance_km).toFixed(1)} km from you`}
                        </span>
                        {!expired && r.response_status === 'pending' && (
                          <span className="inline-flex items-center gap-1 text-warning">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {req.expires_at
  ? `${formatTimeRemaining(req.expires_at)} left to respond`
  : 'Expiry unavailable'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}