import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`
  }
  return `${km.toFixed(1)} km`
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price)
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export function formatDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export function formatRelativeTime(date: Date | string): string {
  const now = new Date()
  const then = new Date(date)
  const diffMs = now.getTime() - then.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(date)
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function generateRequestId(): string {
  return `REQ-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`
}

export function calculateExpiry(minutes: number = 30): Date {
  return new Date(Date.now() + minutes * 60000)
}

export function isExpired(expiryDate: Date | string): boolean {
  return new Date(expiryDate) < new Date()
}

export function timeUntilExpiry(expiryDate: Date | string): { hours: number; minutes: number; seconds: number } | null {
  const now = new Date()
  const expiry = new Date(expiryDate)
  const diffMs = expiry.getTime() - now.getTime()

  if (diffMs <= 0) return null

  const hours = Math.floor(diffMs / 3600000)
  const minutes = Math.floor((diffMs % 3600000) / 60000)
  const seconds = Math.floor((diffMs % 60000) / 1000)

  return { hours, minutes, seconds }
}

export function formatTimeRemaining(
  expiryDate: Date | string | null
): string {  if (!expiryDate) return 'Expiry unavailable'
  const remaining = timeUntilExpiry(expiryDate)
  if (!remaining) return 'Expired'

  const { hours, minutes, seconds } = remaining
  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

export const RADIUS_OPTIONS = [
  { value: 2, label: '2 km' },
  { value: 5, label: '5 km' },
  { value: 10, label: '10 km' },
  { value: 15, label: '15 km' },
  { value: 20, label: '20 km' },
  { value: 30, label: '30 km' },
  { value: 50, label: '50 km' },
] as const

export const UNIT_OPTIONS = [
  { value: 'pcs', label: 'Pieces' },
  { value: 'kg', label: 'Kilograms' },
  { value: 'm', label: 'Meters' },
  { value: 'sqft', label: 'Square Feet' },
  { value: 'litres', label: 'Litres' },
  { value: 'boxes', label: 'Boxes' },
  { value: 'packets', label: 'Packets' },
] as const

export const REQUEST_STATUS = {
  SUBMITTED: 'submitted',
  SENT_TO_SELLERS: 'sent_to_sellers',
  RESPONDING: 'responding',
  OFFERS_RECEIVED: 'offers_received',
  NO_RESPONSE: 'no_response',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
} as const

export const RESPONSE_STATUS = {
  PENDING: 'pending',
  OFFER_RECEIVED: 'offer_received',
  ALTERNATIVE_OFFERED: 'alternative_offered',
  REJECTED: 'rejected',
  NO_RESPONSE: 'no_response',
} as const

export const VERIFICATION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
} as const

export const USER_ROLES = {
  BUYER: 'buyer',
  SELLER: 'seller',
  ADMIN: 'admin',
} as const

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    [REQUEST_STATUS.SUBMITTED]: 'Submitted',
    [REQUEST_STATUS.SENT_TO_SELLERS]: 'Sent to Sellers',
    [REQUEST_STATUS.RESPONDING]: 'Awaiting Responses',
    [REQUEST_STATUS.OFFERS_RECEIVED]: 'Offers Received',
    [REQUEST_STATUS.NO_RESPONSE]: 'No Response',
    [REQUEST_STATUS.EXPIRED]: 'Expired',
    [REQUEST_STATUS.CANCELLED]: 'Cancelled',
  }

  return labels[status] || status
}

export function getStatusVariant(
  status: string
): 'primary' | 'success' | 'warning' | 'error' | 'neutral' {
  const variants: Record<
    string,
    'primary' | 'success' | 'warning' | 'error' | 'neutral'
  > = {
    [REQUEST_STATUS.SUBMITTED]: 'primary',
    [REQUEST_STATUS.SENT_TO_SELLERS]: 'primary',
    [REQUEST_STATUS.RESPONDING]: 'warning',
    [REQUEST_STATUS.OFFERS_RECEIVED]: 'success',
    [REQUEST_STATUS.NO_RESPONSE]: 'neutral',
    [REQUEST_STATUS.EXPIRED]: 'neutral',
    [REQUEST_STATUS.CANCELLED]: 'error',
  }

  return variants[status] || 'neutral'
}