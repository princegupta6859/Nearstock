
'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Phone,
  MessageCircle,
  MapPin,
  Store,
  Clock,
  BadgeCheck,
  Repeat,
  PackageCheck,
  AlertCircle,
  Navigation,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { SellerResponse } from '@/lib/types'
import {
  formatPrice,
  formatDistance,
  formatDateTime,
  cn,
} from '@/lib/utils'

interface OfferCardProps {
  response: SellerResponse
  onContact: (channel: 'call' | 'whatsapp') => void
}

const availabilityLabels: Record<
  string,
  { label: string; variant: 'success' | 'warning' | 'neutral' }
> = {
  in_stock: { label: 'In stock', variant: 'success' },
  limited_stock: { label: 'Limited stock', variant: 'warning' },
  needs_confirmation: { label: 'Confirm on call', variant: 'neutral' },
}

const colors = {
  background: '#FFFFFF',
  panel: '#F5EEE8',
  heading: '#211915',
  body: '#40332D',
  secondary: '#51413A',
  accent: '#963D22',
  border: '#E8DED6',
}

export function OfferCard({ response, onContact }: OfferCardProps) {
  const business = response.seller_business

  const isAlternative = response.response_type === 'alternative'

  const availability =
    availabilityLabels[response.availability_status] ??
    availabilityLabels.needs_confirmation

  // Build the shop address
  const address = [
    business?.address,
    business?.city,
    business?.state,
  ]
    .filter(Boolean)
    .join(', ')

  // Validate seller coordinates
  const latitude =
    business?.latitude != null &&
    String(business.latitude).trim() !== ''
      ? Number(business.latitude)
      : NaN

  const longitude =
    business?.longitude != null &&
    String(business.longitude).trim() !== ''
      ? Number(business.longitude)
      : NaN

  const hasCoordinates =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180

  // Google Maps directions
  const directionsUrl = hasCoordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
    : address
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`
      : null

  const cardStyle = {
    background: colors.background,
    border: `1px solid ${
      isAlternative ? '#D6A15C' : colors.border
    }`,
    borderRadius: '16px',
    padding: '20px',
    color: colors.body,
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(isAlternative && 'border-warning/40')}
      style={cardStyle}
    >
      {/* Seller information */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: colors.panel,
              color: colors.accent,
            }}
          >
            <Store className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <h3
              className="text-base font-bold leading-snug"
              style={{ color: colors.heading }}
            >
              {business?.business_name || 'Local seller'}
            </h3>

            {business?.verification_status === 'approved' && (
              <span
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium"
                style={{ color: '#247344' }}
              >
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified seller
              </span>
            )}
          </div>
        </div>

        <div className="shrink-0">
          {isAlternative ? (
            <Badge variant="warning">
              <Repeat className="mr-1 h-3 w-3" aria-hidden="true" />
              Alternative
            </Badge>
          ) : (
            <Badge variant="success">Exact match</Badge>
          )}
        </div>
      </div>

      {/* Product information */}
      <div
        className="mt-4 rounded-xl p-4"
        style={{ background: colors.panel }}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h4
              className="text-base font-bold leading-snug"
              style={{ color: colors.heading }}
            >
              {response.product_name}
            </h4>

            {response.brand && (
              <p
                className="mt-1 text-sm"
                style={{ color: colors.secondary }}
              >
                {response.brand}
              </p>
            )}
          </div>

          {response.price != null && (
            <p
              className="text-xl font-bold"
              style={{ color: colors.accent }}
            >
              {formatPrice(response.price)}
            </p>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {response.available_quantity != null && (
            <span
              className="inline-flex items-center gap-1.5 text-xs"
              style={{ color: colors.body }}
            >
              <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {response.available_quantity} available
            </span>
          )}

          <Badge variant={availability.variant}>
            {availability.label}
          </Badge>
        </div>

        {response.specifications && (
          <p className="mt-3 text-xs" style={{ color: colors.secondary }}>
            <strong>Specifications:</strong> {response.specifications}
          </p>
        )}

        {response.notes && (
          <p className="mt-2 text-xs" style={{ color: colors.secondary }}>
            <strong>Seller note:</strong> {response.notes}
          </p>
        )}
      </div>

      {/* Shop location */}
      {(address || response.distance_km != null || directionsUrl) && (
        <div
          className="mt-4 rounded-xl p-4"
          style={{ background: colors.panel }}
        >
          <div className="flex items-center gap-2">
            <MapPin
              className="h-4 w-4 shrink-0"
              style={{ color: colors.accent }}
              aria-hidden="true"
            />

            <p
              className="text-sm font-semibold"
              style={{ color: colors.heading }}
            >
              Shop location
            </p>
          </div>

          {address && (
            <p
              className="mt-2 text-sm leading-relaxed"
              style={{ color: colors.body }}
            >
              {address}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            {response.distance_km != null && (
              <span
                className="text-xs font-medium"
                style={{ color: colors.secondary }}
              >
                {formatDistance(Number(response.distance_km))} away
              </span>
            )}

            {directionsUrl && (
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold transition-opacity hover:opacity-75"
                style={{ color: colors.accent }}
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                Get Directions
              </a>
            )}
          </div>
        </div>
      )}

      {/* Contact buttons */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onContact('call')}
          leftIcon={<Phone className="h-3.5 w-3.5" />}
          className="w-full"
          style={{
            borderColor: colors.accent,
            color: colors.accent,
          }}
        >
          Call
        </Button>

        <Button
          size="sm"
          onClick={() => onContact('whatsapp')}
          leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
          className="w-full"
          style={{
            background: colors.accent,
            color: '#FFFFFF',
          }}
        >
          WhatsApp
        </Button>
      </div>

      {/* Availability confirmation */}
      <div
        className="mt-4 flex items-start gap-2 border-t pt-3"
        style={{ borderColor: colors.border }}
      >
        <AlertCircle
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
          style={{ color: colors.secondary }}
          aria-hidden="true"
        />

        <div className="min-w-0">
          <p
            className="text-xs leading-relaxed"
            style={{ color: colors.secondary }}
          >
            Availability reflects the seller's last confirmation, not a
            reservation. Please confirm with the shop before travelling.
          </p>

          <p
            className="mt-1 inline-flex items-center gap-1 text-xs"
            style={{ color: colors.secondary }}
          >
            <Clock className="h-3 w-3" aria-hidden="true" />
            Confirmed {formatDateTime(response.confirmed_at)}
          </p>
        </div>
      </div>
    </motion.article>
  )
}
