'use client'

import * as React from 'react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, PieChart, Pie, Cell, Legend,
} from 'recharts'
import { Percent, Clock3, Inbox, MousePointerClick } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { fetchIncomingRequests, fetchSellerResponsesForSeller, fetchCategories } from '@/lib/api'
import type { RequestRecipient, ProductRequest, SellerResponse, Category } from '@/lib/types'
import { cn } from '@/lib/utils'

const dateRanges = [
  { key: '7', label: 'Last 7 days' },
  { key: '30', label: 'Last 30 days' },
  { key: '90', label: 'Last 90 days' },
  { key: 'all', label: 'All time' },
] as const

const COLORS = ['#C96B45', '#557A60', '#D69A42', '#8B817A', '#B85D3D', '#DCC8B2']

export default function SellerAnalyticsPage() {
  const [recipients, setRecipients] = React.useState<(RequestRecipient & { request?: ProductRequest })[]>([])
  const [responses, setResponses] = React.useState<SellerResponse[]>([])
  const [categories, setCategories] = React.useState<Category[]>([])
  const [loading, setLoading] = React.useState(true)
  const [range, setRange] = React.useState<(typeof dateRanges)[number]['key']>('30')

  React.useEffect(() => {
    Promise.all([fetchIncomingRequests(), fetchSellerResponsesForSeller(), fetchCategories(false)])
      .then(([recs, resps, cats]) => {
        setRecipients(recs)
        setResponses(resps)
        setCategories(cats)
      })
      .finally(() => setLoading(false))
  }, [])

  const filteredRecipients = React.useMemo(() => {
    if (range === 'all') return recipients
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - Number(range))
    return recipients.filter((r) => new Date(r.notified_at) >= cutoff)
  }, [recipients, range])

  const filteredResponses = React.useMemo(() => {
    if (range === 'all') return responses
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - Number(range))
    return responses.filter((r) => new Date(r.created_at) >= cutoff)
  }, [responses, range])

  // Time series
  const timeSeries = React.useMemo(() => {
    const days = Number(range === 'all' ? 90 : range)
    const buckets = Array.from({ length: Math.min(days, 30) }).map((_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (Math.min(days, 30) - 1 - i))
      return { date: d.toISOString().slice(0, 10), label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), received: 0, responded: 0 }
    })
    filteredRecipients.forEach((r) => {
      const b = buckets.find((x) => x.date === r.notified_at?.slice(0, 10))
      if (b) b.received++
    })
    filteredResponses.forEach((r) => {
      const b = buckets.find((x) => x.date === r.created_at?.slice(0, 10))
      if (b) b.responded++
    })
    return buckets
  }, [filteredRecipients, filteredResponses, range])

  // Category pie
  const categoryData = React.useMemo(() => {
    const counts: Record<string, number> = {}
    filteredRecipients.forEach((r) => {
      const name = r.request?.category?.name || 'Unknown'
      counts[name] = (counts[name] || 0) + 1
    })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [filteredRecipients])

  const totalReceived = filteredRecipients.length
  const responded = filteredRecipients.filter((r) =>
    ['offer_received', 'alternative_offered', 'rejected'].includes(r.response_status)
  ).length
  const responseRate = totalReceived > 0 ? Math.round((responded / totalReceived) * 100) : 0

  // Average response time
  const avgResponseTime = React.useMemo(() => {
    const times = filteredRecipients
      .filter((r) => r.responded_at)
      .map((r) => new Date(r.responded_at!).getTime() - new Date(r.notified_at).getTime())
    if (times.length === 0) return null
    const avgMin = times.reduce((a, b) => a + b, 0) / times.length / 60000
    return avgMin < 60 ? `${Math.round(avgMin)} min` : `${(avgMin / 60).toFixed(1)} hr`
  }, [filteredRecipients])

  const contactClicks = filteredResponses.reduce((sum, r) => sum + (r.contact_clicks || 0), 0)

  const stats = [
    { label: 'Requests received', value: totalReceived, icon: Inbox, color: 'text-brand-primary bg-brand-primary/10' },
    { label: 'Response rate', value: `${responseRate}%`, icon: Percent, color: 'text-success bg-success-light' },
    { label: 'Avg. response time', value: avgResponseTime || '—', icon: Clock3, color: 'text-warning bg-warning-light' },
    { label: 'Buyer contact clicks', value: contactClicks, icon: MousePointerClick, color: 'text-text-muted bg-sand-200' },
  ]

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 rounded-card" />)}
        </div>
        <Skeleton className="h-80 rounded-card" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-3">Analytics</h1>
          <p className="body-sm mt-1">Your business performance on NearStock — based on actual recorded events.</p>
        </div>
        <Select value={range} onValueChange={(v) => setRange(v as typeof range)}>
          <SelectTrigger className="w-40" aria-label="Date range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {dateRanges.map((r) => (
              <SelectItem key={r.key} value={r.key}>{r.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="body-sm">{s.label}</p>
                <p className="mt-1 text-3xl font-heading font-bold text-text-primary">{s.value}</p>
              </div>
              <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl', s.color)}>
                <s.icon className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Time series */}
      <div className="card p-6">
        <h2 className="heading-4 mb-4">Requests & responses over time</h2>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={timeSeries}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8DED3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8B817A' }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#8B817A' }} axisLine={false} tickLine={false} width={28} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E8DED3', fontSize: 13 }} />
            <Legend />
            <Line type="monotone" dataKey="received" name="Requests received" stroke="#C96B45" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="responded" name="Responses sent" stroke="#557A60" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category distribution */}
        <div className="card p-6">
          <h2 className="heading-4 mb-4">Requests by category</h2>
          {categoryData.length === 0 ? (
            <p className="body-sm text-center py-10">No data for this period yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3}>
                  {categoryData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E8DED3', fontSize: 13 }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Response breakdown */}
        <div className="card p-6">
          <h2 className="heading-4 mb-4">How you've responded</h2>
          {filteredRecipients.length === 0 ? (
            <p className="body-sm text-center py-10">No data for this period yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={[
                  {
                    name: 'Offers sent',
                    count: filteredRecipients.filter((r) => r.response_status === 'offer_received').length,
                  },
                  {
                    name: 'Alternatives',
                    count: filteredRecipients.filter((r) => r.response_status === 'alternative_offered').length,
                  },
                  {
                    name: 'Unavailable',
                    count: filteredRecipients.filter((r) => r.response_status === 'rejected').length,
                  },
                  {
                    name: 'No response',
                    count: filteredRecipients.filter((r) => r.response_status === 'no_response').length,
                  },
                  {
                    name: 'Pending',
                    count: filteredRecipients.filter((r) => r.response_status === 'pending').length,
                  },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DED3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#8B817A' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#8B817A' }} axisLine={false} tickLine={false} width={28} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E8DED3', fontSize: 13 }} cursor={{ fill: 'rgba(201,107,69,0.06)' }} />
                <Bar dataKey="count" fill="#C96B45" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  )
}