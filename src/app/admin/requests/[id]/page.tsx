'use client'

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  MapPin,
  Package,
  User,
  CalendarDays,
  MessageSquare,
  ExternalLink,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  formatRelativeTime,
  getStatusLabel,
  getStatusVariant,
} from '@/lib/utils'

export default function AdminRequestDetailsPage() {
  const params = useParams()
  const router = useRouter()

  const [request, setRequest] = React.useState<any>(null)
  const [responses, setResponses] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState('')

  const [newStatus, setNewStatus] = React.useState('')
const [savingStatus, setSavingStatus] = React.useState(false)
const [statusMessage, setStatusMessage] = React.useState('')

  async function handleStatusUpdate() {
    if (!request || !newStatus || newStatus === request.status) return

    setSavingStatus(true)
    setStatusMessage('')

    try {
      const response = await fetch('/api/admin/requests/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          request_id: request.id,
          status: newStatus,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to update status.')
      }

      setRequest((prev: any) => ({ ...prev, ...result.request }))
      setStatusMessage('Request status updated successfully.')
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Unable to update status.'
      )
    } finally {
      setSavingStatus(false)
    }
  }

  React.useEffect(() => {
    async function loadRequest() {
      try {
        const supabase = createClient()
        const id = params.id as string

        const { data, error: requestError } = await supabase
          .from('product_requests')
          .select(`
            *,
            category:categories(name),
            buyer:profiles!product_requests_buyer_id_fkey(full_name, email, phone)
          `)
          .eq('id', id)
          .single()

        if (requestError) throw requestError

        setRequest(data)

        setNewStatus(data.status)

        const { data: responseData, error: responseError } = await supabase
          .from('seller_responses')
          .select('*')
          .eq('request_id', id)
          .order('created_at', { ascending: false })

        if (responseError) throw responseError

        setResponses(responseData ?? [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load request')
      } finally {
        setLoading(false)
      }
    }

    loadRequest()
  }, [params.id])

      if (loading) {
    return <div className="p-6 text-center text-sm">Loading request details...</div>
  }

  if (error || !request) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">{error || 'Request not found'}</p>
        <Button onClick={() => router.back()} variant="outline">
          Go Back
        </Button>
      </div>
    )
  }

  const mapUrl = `https://www.openstreetmap.org/?mlat=${request.latitude}&mlon=${request.longitude}#map=15/${request.latitude}/${request.longitude}`

  return (
    <div className="mx-auto max-w-6xl space-y-4">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button size="sm" variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Requests
        </Button>

        <Badge variant={getStatusVariant(request.status)}>
          {getStatusLabel(request.status)}
        </Badge>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="caption">REQUEST DETAILS</p>
          <h1 className="heading-3 mt-1 break-words">{request.product_name}</h1>
          <p className="text-xs text-text-muted mt-1">
            ID: {request.id} · Submitted {formatRelativeTime(request.created_at)}
          </p>
        </div>
      </div>
      {/* Admin status management */}
      <section className="card p-4 space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Manage request status</h2>
          <p className="text-xs text-text-muted mt-1">
            Update the current status of this product request.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={newStatus}
            onChange={(e) => {
              setNewStatus(e.target.value)
              setStatusMessage('')
            }}
            className="flex-1 rounded-lg border border-border bg-white px-3 py-2 text-sm text-text-primary"
          >
            <option value="submitted">Submitted</option>
            <option value="sent_to_sellers">Sent to sellers</option>
            <option value="responding">Responding</option>
            <option value="offers_received">Offers received</option>
            <option value="no_response">No response</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <Button
            onClick={handleStatusUpdate}
            disabled={savingStatus || newStatus === request.status}
            size="sm"
          >
            {savingStatus ? 'Saving...' : 'Save Status'}
          </Button>
        </div>

        {statusMessage && (
          <p className={`text-xs ${
            statusMessage.includes('successfully')
              ? 'text-green-600'
              : 'text-red-600'
          }`}>
            {statusMessage}
          </p>
        )}
      </section>

      {/* Product section */}
      <section className="card p-4">
        <h2 className="text-sm font-semibold mb-3">Product information</h2>

        <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
          <div className="h-40 sm:h-44 rounded-xl border border-border bg-[#FAF6EF] overflow-hidden flex items-center justify-center">
            {request.image_url ? (
              <img
                src={request.image_url}
                alt={request.product_name}
                className="h-full w-full object-contain bg-white"
              />
            ) : (
              <div className="text-center text-text-muted">
                <Package className="mx-auto h-8 w-8" />
                <p className="text-xs mt-2">No image uploaded</p>
              </div>
            )}
          </div>

          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 content-start">
            <Detail label="Category" value={request.category?.name} />
            <Detail
              label="Quantity"
              value={
                request.quantity != null
                  ? `${request.quantity} ${request.unit || ''}`
                  : null
              }
            />
            <Detail label="Preferred brand" value={request.brand_preference} />
            <Detail label="Specifications" value={request.specifications} />
            <div className="sm:col-span-2">
              <Detail label="Description" value={request.description} />
            </div>
          </div>
        </div>
      </section>

      {/* Buyer and location */}
      <div className="grid gap-4 md:grid-cols-2">

        <section className="card p-4 space-y-3">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-text-muted" />
            <h2 className="text-sm font-semibold">Buyer information</h2>
          </div>

          <Detail label="Name" value={request.buyer?.full_name} />
          <Detail label="Email" value={request.buyer?.email} />
          <Detail label="Phone" value={request.buyer?.phone} />
        </section>

        <section className="card p-4 space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-text-muted" />
            <h2 className="text-sm font-semibold">Location details</h2>
          </div>

          <Detail label="Location" value={request.location_text} />
          <Detail label="Search radius" value={`${request.radius_km} km`} />

          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
          >
            View location on map
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </section>

      </div>

      {/* Timeline */}
      <section className="card p-4">
        <div className="flex items-center gap-2 mb-3">
          <CalendarDays className="h-4 w-4 text-text-muted" />
          <h2 className="text-sm font-semibold">Request timeline</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Detail
            label="Created"
            value={new Date(request.created_at).toLocaleString('en-IN')}
          />
          <Detail
            label="Last updated"
            value={
  request.updated_at
    ? new Date(request.updated_at).toLocaleString('en-IN')
    : 'Unavailable'
}
          />
          <Detail
            label="Expires"
            value={
  request.expires_at
    ? new Date(request.expires_at).toLocaleString('en-IN')
    : 'Unavailable'
}
          />
        </div>
      </section>

      {/* Seller responses */}
      <section className="card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-text-muted" />
            <h2 className="text-sm font-semibold">Seller responses</h2>
          </div>
          <Badge variant="neutral">{responses.length} responses</Badge>
        </div>

        {responses.length === 0 ? (
          <p className="text-sm text-text-muted py-3">
            No seller responses have been recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-text-muted">
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Price</th>
                  <th className="py-2 pr-3 font-medium">Message</th>
                  <th className="py-2 font-medium">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {responses.map((response) => (
                  <tr key={response.id} className="border-b border-border last:border-0">
                    <td className="py-3 pr-3">{response.status || '—'}</td>
                    <td className="py-3 pr-3">
                      {response.price != null ? response.price : '—'}
                    </td>
                    <td className="py-3 pr-3 max-w-xs break-words">
                      {response.message || '—'}
                    </td>
                    <td className="py-3 whitespace-nowrap">
                      {response.created_at
                        ? formatRelativeTime(response.created_at)
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </div>
  )
}

function Detail({
  label,
  value,
}: {
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs text-text-muted">{label}</p>
      <p className="text-sm text-text-primary break-words">
        {value || 'Not provided'}
      </p>
    </div>
  )
}
