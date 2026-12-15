'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, Clock, MapPin, Package, Store, XCircle,
ChevronDown, SearchX, Timer, CalendarDays, ZoomIn, X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton, SkeletonCard } from '@/components/ui/skeleton'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { OfferCard } from '@/components/requests/offer-card'
import {
  fetchRequest, fetchRequestRecipients, fetchRequestResponses,
  cancelRequest, expandRequestRadius, trackContactClick,
} from '@/lib/api'
import type { ProductRequest, RequestRecipient, SellerResponse } from '@/lib/types'
import {
  getStatusLabel, getStatusVariant, formatDateTime, formatTimeRemaining,
  formatRelativeTime, cn,
} from '@/lib/utils'
import { toast } from '@/components/ui/toast'

type SortOption = 'price' | 'distance' | 'quantity'

export default function RequestDetailPage() {
  const params = useParams()
  const requestId = params.id as string

  const [request, setRequest] = React.useState<ProductRequest | null>(null)
  const [recipients, setRecipients] = React.useState<RequestRecipient[]>([])
  const [responses, setResponses] = React.useState<SellerResponse[]>([])
  const [loading, setLoading] = React.useState(true)
  const [notFound, setNotFound] = React.useState(false)
  const [sortBy, setSortBy] = React.useState<SortOption>('price')
  const [matchFilter, setMatchFilter] = React.useState<'all' | 'exact' | 'alternative'>('all')
  const [expanding, setExpanding] = React.useState(false)
  const [cancelling, setCancelling] = React.useState(false)
  const [now, setNow] = React.useState(Date.now())
  const [imagePreviewOpen, setImagePreviewOpen] = React.useState(false)

  // Live clock for expiry countdown
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const load = React.useCallback(async () => {
    const req = await fetchRequest(requestId)
    if (!req) {
      setNotFound(true)
      setLoading(false)
      return
    }
    const [recs, resps] = await Promise.all([
      fetchRequestRecipients(requestId),
      fetchRequestResponses(requestId),
    ])
    setRequest(req)
    setRecipients(recs)
    setResponses(resps)
    setLoading(false)
  }, [requestId])

  React.useEffect(() => {
    load().catch(() => {
      setNotFound(true)
      setLoading(false)
    })
  }, [load])

  // Realtime: subscribe to responses for this request
  React.useEffect(() => {
    const { createClient } = require('@/lib/supabase/client')
    const supabase = createClient()
    const channel = supabase
      .channel(`request-${requestId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'seller_responses', filter: `request_id=eq.${requestId}` },
        () => {
          toast.success('New seller response received!')
          load()
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'product_requests', filter: `id=eq.${requestId}` },
        () => load()
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [requestId, load])

  const expiresAtMs = request?.expires_at
  ? new Date(request.expires_at).getTime()
  : null

const isExpired = expiresAtMs !== null && expiresAtMs < now

const isActive = Boolean(
  request && !['expired', 'cancelled'].includes(request.status)
)

const minutesLeft =
  expiresAtMs !== null
    ? Math.max(0, Math.floor((expiresAtMs - now) / 60000))
    : null

  // Distance from buyer to each recipient (already stored at match time)
  const distanceBySeller = React.useMemo(() => {
    const map: Record<string, number | null> = {}
    recipients.forEach((r) => { map[r.seller_id] = r.distance_km != null ? Number(r.distance_km) : null })
    return map
  }, [recipients])

  const enrichedResponses = React.useMemo(
    () =>
      responses.map((r) => ({ ...r, distance_km: distanceBySeller[r.seller_id] ?? null })),
    [responses, distanceBySeller]
  )

  const sortedResponses = React.useMemo(() => {
    let list = [...enrichedResponses]
    if (matchFilter === 'exact') list = list.filter((r) => r.response_type === 'exact_match')
    if (matchFilter === 'alternative') list = list.filter((r) => r.response_type === 'alternative')
    list.sort((a, b) => {
      if (sortBy === 'price') return (a.price ?? Infinity) - (b.price ?? Infinity)
      if (sortBy === 'distance') return (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity)
      return (b.available_quantity ?? 0) - (a.available_quantity ?? 0)
    })
    return list
  }, [enrichedResponses, sortBy, matchFilter])

  const pendingCount = recipients.filter((r) => r.response_status === 'pending').length
  const noResponseCount = recipients.filter((r) => r.response_status === 'no_response').length

  const handleContact = async (response: SellerResponse, channel: 'call' | 'whatsapp') => {
    const business = response.seller_business
    const phone = (channel === 'whatsapp' ? business?.whatsapp || business?.phone : business?.phone) || ''
    const digits = phone.replace(/[^\d+]/g, '')

    // Track contact click (best effort)
    trackContactClick(response.id).catch(() => {})

    if (channel === 'call') {
      window.location.href = `tel:${digits}`
    } else {
      const message = encodeURIComponent(
        `Hi, I found your shop on NearStock. I'm interested in: ${response.product_name}${response.price != null ? ` (quoted ₹${response.price})` : ''}. Is it available?`
      )
      window.open(`https://wa.me/${digits.replace('+', '')}?text=${message}`, '_blank')
    }
  }

  const handleCancel = async () => {
    if (!request) return
    setCancelling(true)
    try {
      await cancelRequest(request.id)
      toast.success('Request cancelled')
      load()
    } catch (e) {
      toast.error('Could not cancel request', { description: e instanceof Error ? e.message : undefined })
    } finally {
      setCancelling(false)
    }
  }

  const handleExpandRadius = async (radius: number) => {
    if (!request) return
    setExpanding(true)
    try {
      await expandRequestRadius(request.id, radius)
      toast.success(`Searching within ${radius === 25 ? 'the whole city' : `${radius} km`} now`)
      load()
    } catch (e) {
      toast.error('Could not expand radius', { description: e instanceof Error ? e.message : undefined })
    } finally {
      setExpanding(false)
    }
  }

  if (notFound) {
    return (
      <div className="card mx-auto max-w-lg p-10 text-center">
        <SearchX className="mx-auto mb-4 h-12 w-12 text-text-muted" aria-hidden="true" />
        <h1 className="heading-4 mb-2">Request not found</h1>
        <p className="body-sm mb-6">This request doesn't exist or you don't have access to it.</p>
        <Link href="/buyer/requests"><Button variant="secondary">Back to my requests</Button></Link>
      </div>
    )
  }

  if (loading || !request) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  const timeline = [
    { label: 'Request submitted', time: request.created_at, done: true },
    { label: `Sent to ${recipients.length} nearby seller${recipients.length === 1 ? '' : 's'}`, time: recipients[0]?.notified_at, done: recipients.length > 0 },
    { label: `First response received`, time: responses[0]?.created_at, done: responses.length > 0 },
    {
      label: request.status === 'expired' ? 'Request expired' : request.status === 'cancelled' ? 'Request cancelled' : 'Awaiting more responses',
      time: ['expired', 'cancelled'].includes(request.status) ? request.updated_at ?? request.expires_at : undefined,
      done: ['expired', 'cancelled'].includes(request.status),
    },
  ]

const canExpandRadius =
  isActive &&
  !isExpired &&
  request.radius_km < 50
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Header */}
      <div>
        <Link href="/buyer/requests" className="link caption inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All requests
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="heading-3">{request.product_name}</h1>
            <p className="body-sm mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{request.category?.name}</span>
              {request.quantity && <span>· Qty: {request.quantity} {request.unit}</span>}
              <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {request.location_text}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={getStatusVariant(request.status)}>{getStatusLabel(request.status)}</Badge>
            {isActive && (
              <Button variant="ghost" size="sm" onClick={handleCancel} isLoading={cancelling} className="text-error hover:text-error">
                <XCircle className="mr-1 h-4 w-4" aria-hidden="true" /> Cancel
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Request image + expiry */}
      {/* Request image + details */}
<div className="grid gap-5 lg:grid-cols-5">

  {/* Product image */}
  {request.image_url && (
    <div className="lg:col-span-2">
      <button
        type="button"
        onClick={() => setImagePreviewOpen(true)}
        className="card group relative flex min-h-[240px] w-full items-center justify-center overflow-hidden bg-sand-100 p-3 text-left sm:min-h-[300px]"
        aria-label="Enlarge product image"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={request.image_url}
          alt={request.product_name}
          className="max-h-[420px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <span className="absolute bottom-4 right-4 flex items-center gap-2 rounded-full bg-black/70 px-3 py-2 text-xs font-medium text-white opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
          <ZoomIn className="h-4 w-4" />
          View image
        </span>
      </button>
    </div>
  )}

  {/* Request summary */}
  <div className={cn(
    'space-y-5 lg:col-span-3',
    !request.image_url && 'lg:col-span-5'
  )}>

    {/* Statistics */}
    <div className="card p-5">
      <h2 className="mb-4 text-base font-semibold text-text-primary">
        Request overview
      </h2>

      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <p className="caption">Sellers notified</p>
            <p className="font-semibold text-text-primary">{recipients.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-light text-success">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <p className="caption">Responses</p>
            <p className="font-semibold text-text-primary">{responses.length}</p>
          </div>
        </div>

        <div className="col-span-2 flex items-center gap-3 sm:col-span-1">
          <div className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            isExpired ? 'bg-sand-200 text-text-muted' : 'bg-warning-light text-warning'
          )}>
            <Timer className="h-5 w-5" />
          </div>
          <div>
            <p className="caption">Time remaining</p>
            <p className="font-semibold text-text-primary">
              {isExpired
                ? 'Expired'
                : minutesLeft !== null
                  ? `${minutesLeft} min`
                  : 'Unavailable'}
            </p>
          </div>
        </div>

      </div>
    </div>

    {/* Request information */}
    <div className="card p-5">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-text-primary">
          Request details
        </h2>
        <Badge variant={getStatusVariant(request.status)}>
          {getStatusLabel(request.status)}
        </Badge>
      </div>

      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">

        <div>
          <p className="caption mb-1">Product name</p>
          <p className="text-sm font-medium text-text-primary">
            {request.product_name}
          </p>
        </div>

        <div>
          <p className="caption mb-1">Category</p>
          <p className="text-sm font-medium text-text-primary">
            {request.category?.name || 'Not specified'}
          </p>
        </div>

        <div>
          <p className="caption mb-1">Quantity</p>
          <p className="text-sm font-medium text-text-primary">
            {request.quantity
              ? `${request.quantity} ${request.unit || ''}`
              : 'Not specified'}
          </p>
        </div>

        <div>
          <p className="caption mb-1">Search radius</p>
          <p className="text-sm font-medium text-text-primary">
            {request.radius_km} km
          </p>
        </div>

        <div className="sm:col-span-2">
          <p className="caption mb-1">Location</p>
          <p className="flex items-start gap-2 text-sm font-medium text-text-primary">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
            {request.location_text || 'Not specified'}
          </p>
        </div>

        <div className="sm:col-span-2">
          <p className="caption mb-1">Submitted on</p>
          <p className="flex items-center gap-2 text-sm font-medium text-text-primary">
            <CalendarDays className="h-4 w-4 text-brand-primary" />
            {formatDateTime(request.created_at)}
          </p>
        </div>

      </div>

      {(request.specifications || request.description) && (
        <div className="mt-5 space-y-4 border-t border-border pt-5">

          {request.specifications && (
            <div>
              <p className="caption mb-1">Specifications</p>
              <p className="whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                {request.specifications}
              </p>
            </div>
          )}

          {request.description && (
            <div>
              <p className="caption mb-1">Description</p>
              <p className="whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                {request.description}
              </p>
            </div>
          )}

        </div>
      )}
    </div>

  </div>
</div>

{/* Full-screen image preview */}
<AnimatePresence>
  {imagePreviewOpen && request.image_url && (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
      onClick={() => setImagePreviewOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Product image preview"
    >
      <button
        type="button"
        onClick={() => setImagePreviewOpen(false)}
        className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-white/20"
        aria-label="Close image preview"
      >
        <X className="h-6 w-6" />
      </button>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <motion.img
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        src={request.image_url}
        alt={request.product_name}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] max-w-full object-contain"
      />
    </motion.div>
  )}
</AnimatePresence>

      {/* Radius expansion suggestion */}
      {canExpandRadius && (
        <div className="card border-warning/40 bg-warning-light p-5">
          <h3 className="font-semibold text-text-primary">
  Want to reach more sellers?
</h3>
          <p className="body-sm mt-1 mb-4">
            Would you like to expand your search? More sellers may be available slightly further away.
          </p>
          <div className="flex flex-wrap gap-2">
            {[5, 10, 15, 20, 30, 50].filter((r) => r > request.radius_km).map((r) => (
              <Button key={r} size="sm" variant="outline" onClick={() => handleExpandRadius(r)} isLoading={expanding}>
                Search within {r} km
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Seller responses / offers */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="heading-4">
            Seller offers{' '}
            <span className="text-sm font-normal text-text-muted">
              ({responses.length} response{responses.length === 1 ? '' : 's'})
            </span>
          </h2>
          {responses.length > 1 && (
            <div className="flex flex-wrap gap-2">
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                <SelectTrigger className="w-44" aria-label="Sort offers">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="price">Lowest price</SelectItem>
                  <SelectItem value="distance">Nearest seller</SelectItem>
                  <SelectItem value="quantity">Highest quantity</SelectItem>
                </SelectContent>
              </Select>
              <Select value={matchFilter} onValueChange={(v) => setMatchFilter(v as typeof matchFilter)}>
                <SelectTrigger className="w-40" aria-label="Filter offers">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All offers</SelectItem>
                  <SelectItem value="exact">Exact matches</SelectItem>
                  <SelectItem value="alternative">Alternatives</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {sortedResponses.length === 0 ? (
          <div className="card p-10 text-center">
            <Clock className="mx-auto mb-3 h-10 w-10 text-text-muted" aria-hidden="true" />
            <h3 className="heading-4 mb-1">No offers yet</h3>
            <p className="body-sm">
              {isExpired
                ? 'This request has expired without responses. You can submit a new request with a wider radius.'
                : `Sellers have been notified. Responses typically arrive within a few minutes. ${pendingCount > 0 ? `${pendingCount} seller${pendingCount === 1 ? ' has' : 's have'} not yet responded.` : ''}`}
            </p>
            {isExpired && (
              <Link href="/buyer/new-request" className="mt-4 inline-block">
                <Button>Submit a new request</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {sortedResponses.map((response) => (
              <OfferCard key={response.id} response={response} onContact={(ch) => handleContact(response, ch)} />
            ))}
          </div>
        )}
      </section>

      {/* Recipients status (honest labels) */}
      {recipients.length > 0 && (
        <section>
          <h2 className="heading-4 mb-4">Sellers notified</h2>
          <div className="card divide-y divide-border">
            {recipients.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-medium text-text-primary">
                    {r.seller_business?.business_name || 'Local seller'}
                  </p>
                  {r.distance_km != null && (
                    <p className="caption">~{Number(r.distance_km).toFixed(1)} km away (approx.)</p>
                  )}
                </div>
                <Badge
                  variant={
                    r.response_status === 'offer_received' || r.response_status === 'alternative_offered'
                      ? 'success'
                      : r.response_status === 'rejected'
                        ? 'error'
                        : r.response_status === 'no_response'
                          ? 'neutral'
                          : 'warning'
                  }
                >
                  {r.response_status === 'offer_received' && 'Offer received'}
                  {r.response_status === 'alternative_offered' && 'Alternative offered'}
                  {r.response_status === 'rejected' && 'Unavailable'}
                  {r.response_status === 'no_response' && 'No response'}
                  {r.response_status === 'pending' && 'Awaiting response'}
                </Badge>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Timeline */}
      <section>
        <h2 className="heading-4 mb-4">Activity timeline</h2>
        <div className="card p-6">
          <ol className="relative space-y-6">
            {timeline.map((item, i) => (
              <li key={i} className="relative flex gap-4">
                {i < timeline.length - 1 && (
                  <div className="absolute left-[7px] top-5 h-[calc(100%+8px)] w-px bg-border" aria-hidden="true" />
                )}
                <div className={cn(
                  'relative mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2',
                  item.done ? 'border-brand-primary bg-brand-primary' : 'border-border bg-card'
                )} />
                <div>
                  <p className={cn('text-sm font-medium', item.done ? 'text-text-primary' : 'text-text-muted')}>
                    {item.label}
                  </p>
                  {item.time && <p className="caption">{formatDateTime(item.time)}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  )
}