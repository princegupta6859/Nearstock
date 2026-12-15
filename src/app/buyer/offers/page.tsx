'use client'

import * as React from 'react'
import Link from 'next/link'
import { BadgeCheck, Store, MessageSquare, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SkeletonCard } from '@/components/ui/skeleton'
import { fetchMyRequests, fetchRequestResponses } from '@/lib/api'
import type { ProductRequest, SellerResponse } from '@/lib/types'
import { formatPrice, formatRelativeTime } from '@/lib/utils'

export default function BuyerOffersPage() {
  const [offers, setOffers] = React.useState<(SellerResponse & { request?: ProductRequest })[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    async function load() {
      try {
        const requests = await fetchMyRequests()
        const allOffers = await Promise.all(
          requests.map(async (r) => {
            const resps = await fetchRequestResponses(r.id)
            return resps.map((resp) => ({ ...resp, request: r }))
          })
        )
        setOffers(allOffers.flat().sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ))
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load offers')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-3">Offers received</h1>
        <p className="body-sm mt-1">All seller responses across your requests.</p>
      </div>

      {error && (
        <div className="rounded-lg bg-error-light p-4 text-sm text-error" role="alert">{error}</div>
      )}

      {loading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <SkeletonCard key={i} />)}</div>
      ) : offers.length === 0 ? (
        <div className="card p-10 text-center">
          <MessageSquare className="mx-auto mb-3 h-10 w-10 text-text-muted" aria-hidden="true" />
          <h3 className="heading-4 mb-2">No offers yet</h3>
          <p className="body-sm mb-6">Offers from sellers will appear here as they respond to your requests.</p>
          <Link href="/buyer/new-request"><Button>Submit a request</Button></Link>
        </div>
      ) : (
        <div className="space-y-4">
          {offers.map((offer) => (
            <Link
              key={offer.id}
              href={`/buyer/requests/${offer.request_id}`}
              className="card card-hover block p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                    <Store className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-text-primary">
                      {offer.seller_business?.business_name || 'Local seller'}
                    </h3>
                    <p className="body-sm mt-0.5">
                      {offer.is_exact_match ? offer.product_name : `Alternative: ${offer.product_name}`}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  {offer.price != null && (
                    <p className="font-heading font-bold text-brand-primary">{formatPrice(offer.price)}</p>
                  )}
                  <p className="caption">{formatRelativeTime(offer.created_at)}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <div className="flex flex-wrap gap-2">
                  {offer.is_exact_match
                    ? <Badge variant="success">Exact match</Badge>
                    : <Badge variant="warning">Alternative</Badge>}
                  {offer.request && (
                    <Badge variant="neutral">For: {offer.request.product_name}</Badge>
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