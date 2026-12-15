'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, CheckCircle2, XCircle, Repeat, MapPin, Package, Timer,
  BadgeCheck, Send, CalendarDays, ZoomIn, X, Store,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton, SkeletonCard } from '@/components/ui/skeleton'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  fetchRequest, fetchMyBusiness, submitSellerResponse, rejectRequest,
} from '@/lib/api'
import type { ProductRequest, SellerBusiness } from '@/lib/types'
import { cn, formatDateTime, formatTimeRemaining, formatDistance } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

type Action = 'offer' | 'reject' | 'alternative' | null

export default function SellerRequestDetailPage() {
  const params = useParams()
  const router = useRouter()
  const requestId = params.id as string

  const [request, setRequest] = React.useState<ProductRequest | null>(null)
  const [business, setBusiness] = React.useState<SellerBusiness | null>(null)
  const [myRecipientStatus, setMyRecipientStatus] = React.useState<string>('pending')
  const [myDistance, setMyDistance] = React.useState<number | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState(false)
  const [action, setAction] = React.useState<Action>(null)
  const [success, setSuccess] = React.useState(false)
  const [imagePreviewOpen, setImagePreviewOpen] = React.useState(false)
  // Response form state
  const [productName, setProductName] = React.useState('')
  const [price, setPrice] = React.useState('')
  const [availableQty, setAvailableQty] = React.useState('')
  const [brand, setBrand] = React.useState('')
  const [specifications, setSpecifications] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [availability, setAvailability] = React.useState<'in_stock' | 'limited_stock' | 'needs_confirmation'>('in_stock')

  React.useEffect(() => {
    async function load() {
      try {
        const req = await fetchRequest(requestId)
        if (!req) {
          setRequest(null)
          setLoading(false)
          return
        }
        const biz = await fetchMyBusiness()
        setRequest(req)
        setBusiness(biz)
        setProductName(req.product_name)
        setBrand(req.brand_preference || '')
        // Fetch my recipient record to know distance & status
        if (biz) {
          const { createClient } = await import('@/lib/supabase/client')
          const supabase = createClient()
          const { data: recipient } = await supabase
            .from('request_recipients')
            .select('response_status, distance_km')
            .eq('request_id', requestId)
            .eq('seller_id', biz.id)
            .single()
          if (recipient) {
            setMyRecipientStatus(recipient.response_status)
            setMyDistance(recipient.distance_km != null ? Number(recipient.distance_km) : null)
          }
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [requestId])

  const isExpired = request?.expires_at
  ? new Date(request.expires_at).getTime() < Date.now()
  : false
  const alreadyResponded = ['offer_received', 'alternative_offered', 'rejected'].includes(myRecipientStatus)

  const validateForm = (type: 'offer' | 'alternative'): boolean => {
    if (!productName.trim()) {
      toast.error('Product name is required')
      return false
    }
    if (type === 'offer' && !price) {
      toast.error('Please enter your price')
      return false
    }
    return true
  }

  const handleSubmit = async (type: 'offer' | 'alternative') => {
    if (!validateForm(type)) return
    setSubmitting(true)
    try {
      await submitSellerResponse({
        request_id: requestId,
        response_type: type === 'offer' ? 'exact_match' : 'alternative',
        product_name: productName.trim(),
        price: price ? Number(price) : null,
        available_quantity: availableQty ? Number(availableQty) : null,
        brand: brand || null,
        specifications: specifications || null,
        notes: notes || null,
        availability_status: availability,
      })
      setSuccess(true)
      setMyRecipientStatus(type === 'offer' ? 'offer_received' : 'alternative_offered')
      toast.success(
        type === 'offer' ? 'Offer submitted!' : 'Alternative suggested!',
        { description: 'The buyer has been notified of your response.' }
      )
    } catch (e) {
      toast.error('Could not submit response', {
        description: e instanceof Error ? e.message : 'Please try again.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleReject = async () => {
    setSubmitting(true)
    try {
      await rejectRequest(requestId)
      setMyRecipientStatus('rejected')
      toast.success('Marked as unavailable', {
        description: 'The buyer can see you responded but do not stock this product.',
      })
    } catch (e) {
      toast.error('Could not update', {
        description: e instanceof Error ? e.message : 'Please try again.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-8 w-64" />
        <SkeletonCard />
      </div>
    )
  }

  if (!request) {
    return (
      <div className="card mx-auto max-w-lg p-10 text-center">
        <h1 className="heading-4 mb-2">Request not found</h1>
        <p className="body-sm mb-6">This request wasn't sent to your shop or doesn't exist.</p>
        <Link href="/seller/requests"><Button variant="secondary">Back to requests</Button></Link>
      </div>
    )
  }

  if (success) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success-light text-success"
        >
          <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
        </motion.div>
        <h1 className="heading-3">Response sent!</h1>
        <p className="body mt-3">
          The buyer has been notified. If they're interested, they'll contact you directly by call or WhatsApp.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/seller/requests"><Button>Back to requests</Button></Link>
          <Link href="/seller/dashboard"><Button variant="secondary">Dashboard</Button></Link>
        </div>
      </div>
    )
  }

  const expiredBlock = isExpired || alreadyResponded

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <Link href="/seller/requests" className="link caption inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All requests
        </Link>
        <h1 className="heading-3 mt-2">Customer request</h1>
      </div>

      {/* Request details */}
      {/* Customer request details */}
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

  {/* Request information */}
  <div className={cn(
    'space-y-5 lg:col-span-3',
    !request.image_url && 'lg:col-span-5'
  )}>

    {/* Header */}
    <div className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="caption mb-1">Customer is looking for</p>
          <h2 className="heading-4">{request.product_name}</h2>
          <p className="body-sm mt-1">
            {request.category?.name || 'Uncategorised product'}
          </p>
        </div>

        <Badge variant={isExpired ? 'neutral' : 'warning'}>
          {isExpired
            ? 'Expired'
            : request.expires_at
              ? `${formatTimeRemaining(request.expires_at)} left`
              : 'Expiry unavailable'}
        </Badge>
      </div>
    </div>

    {/* Customer request information */}
    <div className="card p-5">
      <h2 className="mb-5 text-base font-semibold text-text-primary">
        Customer request details
      </h2>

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
          <p className="caption mb-1">Quantity needed</p>
          <p className="flex items-center gap-2 text-sm font-medium text-text-primary">
            <Package className="h-4 w-4 text-brand-primary" />
            {request.quantity
              ? `${request.quantity} ${request.unit || ''}`
              : 'Not specified'}
          </p>
        </div>

        <div>
          <p className="caption mb-1">Preferred brand</p>
          <p className="text-sm font-medium text-text-primary">
            {request.brand_preference || 'No preference specified'}
          </p>
        </div>

        <div className="sm:col-span-2">
          <p className="caption mb-1">Customer location</p>
          <p className="flex items-start gap-2 text-sm font-medium text-text-primary">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
            <span>
              {request.location_text || 'Not specified'}
              {myDistance != null && (
                <span className="text-text-muted">
                  {' '}· Approximately {formatDistance(myDistance)} from your shop
                </span>
              )}
            </span>
          </p>
        </div>

        <div>
          <p className="caption mb-1">Request submitted</p>
          <p className="flex items-center gap-2 text-sm font-medium text-text-primary">
            <CalendarDays className="h-4 w-4 text-brand-primary" />
            {formatDateTime(request.created_at)}
          </p>
        </div>

        <div>
          <p className="caption mb-1">Response deadline</p>
          <p className="flex items-center gap-2 text-sm font-medium text-text-primary">
            <Timer className="h-4 w-4 text-brand-primary" />
            {isExpired
              ? 'Expired'
              : request.expires_at
                ? formatDateTime(request.expires_at)
                : 'Unavailable'}
          </p>
        </div>

      </div>

      {(request.specifications || request.description) && (
        <div className="mt-5 space-y-4 border-t border-border pt-5">

          {request.specifications && (
            <div>
              <p className="caption mb-1">Required specifications</p>
              <p className="whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                {request.specifications}
              </p>
            </div>
          )}

          {request.description && (
            <div>
              <p className="caption mb-1">Additional customer notes</p>
              <p className="whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                {request.description}
              </p>
            </div>
          )}

        </div>
      )}
    </div>

    {/* Distance information */}
    {myDistance != null && (
      <div className="flex items-center gap-3 rounded-xl border border-brand-primary/20 bg-brand-primary/5 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
          <Store className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-text-primary">
            Nearby customer request
          </p>
          <p className="caption">
            Approximately {formatDistance(myDistance)} from your shop.
          </p>
        </div>
      </div>
    )}

  </div>
</div>

{/* Full-screen product image preview */}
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

      {/* Action selection */}
      {expiredBlock ? (
        <div className="card p-6 text-center">
          <p className="body-sm">
            {isExpired
              ? 'This request has expired and can no longer be answered.'
              : 'You have already responded to this request.'}
          </p>
          <Link href="/seller/requests" className="mt-4 inline-block">
            <Button variant="secondary">Back to requests</Button>
          </Link>
        </div>
      ) : !action ? (
        <div className="space-y-3">
          <h2 className="heading-4">How would you like to respond?</h2>
          <button
            onClick={() => setAction('offer')}
            className="card card-hover flex w-full items-center gap-4 p-5 text-left"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-success-light text-success">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-semibold text-text-primary">I have this product</h3>
              <p className="body-sm">Confirm availability with your price and quantity.</p>
            </div>
          </button>
          <button
            onClick={() => setAction('alternative')}
            className="card card-hover flex w-full items-center gap-4 p-5 text-left"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
              <Repeat className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-semibold text-text-primary">I can suggest an alternative</h3>
              <p className="body-sm">Offer a substitute product you do stock.</p>
            </div>
          </button>
          <button
            onClick={handleReject}
            disabled={submitting}
            className="card card-hover flex w-full items-center gap-4 p-5 text-left"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-error-light text-error">
              <XCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-semibold text-text-primary">I don't stock this product</h3>
              <p className="body-sm">Let the buyer know this isn't available at your shop.</p>
            </div>
          </button>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6 sm:p-8"
        >
          <div className="mb-6 flex items-center justify-between">
            <h2 className="heading-4">
              {action === 'offer' ? 'Confirm availability' : 'Suggest an alternative'}
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setAction(null)}>Cancel</Button>
          </div>

          <form
            onSubmit={(e) => {
  e.preventDefault()

  if (action !== 'offer' && action !== 'alternative') {
    return
  }

  handleSubmit(action)
}}
            className="space-y-5"
          >
            <Input
              label={action === 'offer' ? 'Product name (as confirmed)' : 'Alternative product name'}
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder={action === 'alternative' ? 'e.g. Astral CPVC elbow (similar spec)' : undefined}
              required
            />
            <div className="grid gap-5 sm:grid-cols-3">
              <Input
                label="Price (₹)"
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 250"
                required={action === 'offer'}
              />
              <Input
                label="Available quantity"
                type="number"
                min="0"
                value={availableQty}
                onChange={(e) => setAvailableQty(e.target.value)}
                placeholder="e.g. 20"
              />
              <div>
                <span className="label">Availability</span>
                <Select value={availability} onValueChange={(v) => setAvailability(v as typeof availability)}>
                  <SelectTrigger aria-label="Availability status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in_stock">In stock</SelectItem>
                    <SelectItem value="limited_stock">Limited stock</SelectItem>
                    <SelectItem value="needs_confirmation">Confirm on call</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Input label="Brand" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Ashirvad" />
            <Textarea
              label="Specifications"
              value={specifications}
              onChange={(e) => setSpecifications(e.target.value)}
              placeholder="Size, material, model…"
              rows={2}
            />
            <Textarea
              label="Notes for the buyer (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bulk discount available, closed on Sundays…"
              rows={2}
            />

            {action === 'alternative' && (
              <div className="rounded-lg bg-warning-light p-3 text-sm text-warning">
                The buyer will clearly see this is an <strong>alternative product</strong>, not the exact item they requested.
              </div>
            )}

            <div className="flex items-center justify-between border-t border-border pt-5">
              <p className="caption">Your verified phone number will be shared for contact.</p>
              <Button type="submit" isLoading={submitting} leftIcon={<Send className="h-4 w-4" />}>
                {action === 'offer' ? 'Submit offer' : 'Submit alternative'}
              </Button>
            </div>
          </form>
        </motion.div>
      )}
    </div>
  )
}