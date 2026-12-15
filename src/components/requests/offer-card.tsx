'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Phone, MessageCircle, MapPin, Store, Clock, BadgeCheck,
  Repeat, PackageCheck, AlertCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { SellerResponse } from '@/lib/types'
import { formatPrice, formatDistance, formatDateTime, cn } from '@/lib/utils'

interface OfferCardProps {
  response: SellerResponse
  onContact: (channel: 'call' | 'whatsapp') => void
}

const availabilityLabels: Record<string, { label: string; variant: 'success' | 'warning' | 'neutral' }> = {
  in_stock: { label: 'In stock', variant: 'success' },
  limited_stock: { label: 'Limited stock', variant: 'warning' },
  needs_confirmation: { label: 'Confirm on call', variant: 'neutral' },
}

export function OfferCard({ response, onContact }: OfferCardProps) {
  const business = response.seller_business
  const isAlternative = response.response_type === 'alternative'
  const availability = availabilityLabels[response.availability_status] ?? availabilityLabels.needs_confirmation

  const phone = business?.phone?.replace(/[^\d+]/g, '') || ''
  const whatsapp = (business?.whatsapp || business?.phone || '').replace(/[^\d+]/g, '')

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'card card-hover p-5',
        isAlternative && 'border-warning/40'
      )}
    >
      {/* Header: business + match type */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
            <Store className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-semibold text-text-primary">{business?.business_name || 'Local seller'}</h3>
            {business?.verification_status === 'approved' && (
              <span className="inline-flex items-center gap-1 text-xs text-success">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified business
              </span>
            )}
          </div>
        </div>
        {isAlternative ? (
          <Badge variant="warning">
            <Repeat className="mr-1 h-3 w-3" aria-hidden="true" />
            Alternative offered
          </Badge>
        ) : (
          <Badge variant="success">Exact match</Badge>
        )}
      </div>

      {/* Product details */}
      <div className="mt-4 rounded-xl bg-sand-50 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-medium text-text-primary">{response.product_name}</p>
          {response.price != null && (
            <p className="text-lg font-heading font-bold text-brand-primary">
              {formatPrice(response.price)}
            </p>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
          {response.available_quantity != null && (
            <span className="inline-flex items-center gap-1">
              <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Qty available: {response.available_quantity}
            </span>
          )}
          {response.brand && <span>Brand: {response.brand}</span>}
          <Badge variant={availability.variant} className="ml-auto">{availability.label}</Badge>
        </div>
        {response.specifications && (
          <p className="caption mt-2"><strong>Specs:</strong> {response.specifications}</p>
        )}
        {response.notes && (
          <p className="caption mt-1.5 text-text-secondary"><strong>Seller note:</strong> {response.notes}</p>
        )}
      </div>

      {/* Meta + actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
          {response.distance_km != null && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              ~{formatDistance(Number(response.distance_km))} away (approx.)
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Availability confirmed {formatDateTime(response.confirmed_at)}
          </span>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => onContact('call')} leftIcon={<Phone className="h-3.5 w-3.5" />}>
            Call
          </Button>
          <Button size="sm" onClick={() => onContact('whatsapp')} leftIcon={<MessageCircle className="h-3.5 w-3.5" />}>
            WhatsApp
          </Button>
        </div>
      </div>

      <p className="caption mt-3 flex items-start gap-1.5 text-text-muted">
        <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
        Availability reflects the seller's last confirmation — not a reservation.
        Please confirm with the shop before travelling.
      </p>
    </motion.article>
  )
}