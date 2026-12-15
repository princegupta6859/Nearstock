'use client'

import * as React from 'react'
import { Search, Eye, MapPin, Clock, Package } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import type { ProductRequest } from '@/lib/types'
import { formatRelativeTime, formatDistance, getStatusLabel, getStatusVariant, cn } from '@/lib/utils'

export default function AdminRequestsPage() {
  const router = useRouter()
  const [requests, setRequests] = React.useState<(ProductRequest & { response_count: number })[]>([])
  const [loading, setLoading] = React.useState(true)
  const [searchTerm, setSearchTerm] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'expired' | 'cancelled'>('all')
  const [categoryFilter, setCategoryFilter] = React.useState('all')

  React.useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: reqs } = await supabase
        .from('product_requests')
        .select(`
          *,
          category:categories(name),
          responses:request_recipients(count)
        `)
        .order('created_at', { ascending: false })
        .limit(200)
      const { data: cats } = await supabase.from('categories').select('id, name')
      if (reqs) {
        setRequests(reqs.map((r) => ({ ...r, response_count: r.responses?.[0]?.count || 0 })))
      }
      setLoading(false)
    }
    load()
  }, [])

  const filtered = requests.filter((r) => {
    if (categoryFilter !== 'all' && r.category_id !== categoryFilter) return false
    if (statusFilter === 'active' && ['expired', 'cancelled'].includes(r.status)) return false
    if (statusFilter === 'expired' && r.status !== 'expired') return false
    if (statusFilter === 'cancelled' && r.status !== 'cancelled') return false
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      return r.product_name.toLowerCase().includes(term) || r.location_text.toLowerCase().includes(term)
    }
    return true
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-3">Request monitoring</h1>
        <p className="body-sm mt-1">View all product requests submitted on the platform.</p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <Input placeholder="Search product or location..." className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <Select
  value={statusFilter}
  onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
>
          <SelectTrigger aria-label="Status filter" className="w-40"><SelectValue placeholder="All status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <Select
  value={categoryFilter}
  onValueChange={setCategoryFilter}
>
          <SelectTrigger aria-label="Category filter" className="w-48"><SelectValue placeholder="All categories" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {/* Categories loaded dynamically in real app */}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-card" />)}</div>
      ) : (
        <div className="card divide-y divide-border">
          <div className="px-5 py-3 font-medium text-text-secondary grid grid-cols-[1fr_1fr_1fr_1fr_1fr_1fr_1fr] gap-4 text-sm">
            <span>Product</span>
            <span>Category</span>
            <span>Location</span>
            <span>Status</span>
            <span>Responses</span>
            <span>Time</span>
            <span></span>
          </div>
          {filtered.map((r) => (
            <div key={r.id} className="px-5 py-4 grid grid-cols-[1fr_1fr_1fr_1fr_1fr_1fr_1fr] gap-4 items-center">
              <div>
                <p className="font-medium text-text-primary">{r.product_name}</p>
                <p className="caption">{r.brand_preference || 'Any brand'}</p>
              </div>
              <span className="body-sm">{r.category?.name || 'Unknown'}</span>
              <div className="flex items-center gap-1 body-sm text-text-secondary">
                <MapPin className="h-3.5 w-3.5" /> {r.location_text}
              </div>
              <Badge variant={getStatusVariant(r.status)}>{getStatusLabel(r.status)}</Badge>
              <span className="text-sm font-medium text-text-primary">{r.response_count}</span>
              <span className="caption">{formatRelativeTime(r.created_at)}</span>
              <div className="flex gap-2">
                <Button
  size="sm"
  variant="ghost"
  aria-label="View request"
  onClick={() => router.push(`/admin/requests/${r.id}`)}
>
  View
</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}