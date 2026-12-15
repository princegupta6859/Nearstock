'use client'

import * as React from 'react'
import Link from 'next/link'
import { MessageSquareReply, ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SkeletonCard } from '@/components/ui/skeleton'
import { fetchSellerResponsesForSeller } from '@/lib/api'
import type { SellerResponse } from '@/lib/types'
import { formatPrice, formatRelativeTime } from '@/lib/utils'

interface EnrichedResponse extends SellerResponse {
  request?: { product_name: string; status: string; expires_at: string | null; created_at: string }
}

export default function SellerOffersPage() {
  const [responses, setResponses] = React.useState<EnrichedResponse[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    fetchSellerResponsesForSeller()
      .then((data) => setResponses(data as EnrichedResponse[]))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-3">My offers</h1>
        <p className="body-sm mt-1">All responses you've submitted to customer requests.</p>
      </div>

      {error && (
        <div className="rounded-lg bg-error-light p-4 text-sm text-error" role="alert">{error}</div>
      )}

      {loading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <SkeletonCard key={i} />)}</div>
      ) : responses.length === 0 ? (
        <div className="card p-10 text-center">
          <MessageSquareReply className="mx-auto mb-3 h-10 w-10 text-text-muted" aria-hidden="true" />
          <h3 className="heading-4 mb-2">No offers yet</h3>
          <p className="body-sm mb-6">Respond to customer requests to see your offers here.</p>
          <Link href="/seller/requests"><Button>View incoming requests</Button></Link>
        </div>
      ) : (
        <div className="space-y-4">
          {responses.map((r) => (
            <Link
              key={r.id}
              href={`/seller/requests/${r.request_id}`}
              className="card card-hover block p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-text-primary">{r.product_name}</h3>
                  <p className="body-sm mt-0.5">
                    For customer request: {r.request?.product_name || 'Unknown request'}
                  </p>
                </div>
                <div className="text-right">
                  {r.price != null && (
                    <p className="font-heading font-bold text-brand-primary">{formatPrice(r.price)}</p>
                  )}
                  <p className="caption">{formatRelativeTime(r.created_at)}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <div className="flex flex-wrap gap-2">
                  {r.is_exact_match ? <Badge variant="success">Exact match</Badge> : <Badge variant="warning">Alternative</Badge>}
                  <Badge variant="neutral">
                    {r.availability_status === 'in_stock' ? 'In stock' : r.availability_status === 'limited_stock' ? 'Limited stock' : 'Confirm on call'}
                  </Badge>
                  {r.request && (
                    <Badge variant={r.request.status === 'expired' ? 'neutral' : 'primary'}>
                      Request {r.request.status.replace(/_/g, ' ')}
                    </Badge>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-primary">
                  View request <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}