'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Store, BadgeCheck, XCircle, Search, Phone, Clock3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import type { SellerBusiness } from '@/lib/types'
import { formatRelativeTime, cn } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

export default function AdminSellersPage() {
  const [sellers, setSellers] = React.useState<SellerBusiness[]>([])
  const [loading, setLoading] = React.useState(true)
  const [searchTerm, setSearchTerm] = React.useState('')
  const [filter, setFilter] = React.useState<'all' | 'pending' | 'approved' | 'rejected'>('all')

  const load = React.useCallback(async () => {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('seller_businesses')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) toast.error('Could not load sellers')
    else setSellers(data as SellerBusiness[])
    setLoading(false)
  }, [])

  React.useEffect(() => {
    load()
  }, [load])

  const handleUpdateStatus = async (id: string, status: 'approved' | 'rejected', reason?: string) => {
    const supabase = createClient()
    const { error } = await supabase
      .from('seller_businesses')
      .update({ verification_status: status, rejection_reason: reason || null })
      .eq('id', id)

    if (error) {
      toast.error('Update failed')
      return
    }

    // Notify the seller
    const seller = sellers.find((s) => s.id === id)
    if (seller) {
      await supabase.from('notifications').insert({
        user_id: seller.owner_id,
        title: status === 'approved' ? 'Account verified!' : 'Business profile needs attention',
        message: status === 'approved'
          ? 'Your business profile has been approved. You can now receive customer requests.'
          : `Your profile wasn't approved: ${reason || 'Please review your details and contact support.'}`,
        notification_type: 'verification_update',
      })
    }

    toast.success(`Seller ${status}`)
    load()
  }

  const filtered = sellers.filter((s) => {
    if (filter !== 'all' && s.verification_status !== filter) return false
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      return s.business_name.toLowerCase().includes(term) || s.phone.includes(term)
    }
    return true
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-3">Seller management</h1>
        <p className="body-sm mt-1">Review registrations and manage seller verification.</p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <Input
            placeholder="Search business name or phone..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          {['all', 'pending', 'approved', 'rejected'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as any)}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-colors border',
                filter === f ? 'bg-brand-primary text-white border-brand-primary' : 'bg-card text-text-secondary border-border hover:border-brand-primary/50'
              )}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 w-full rounded-card" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center body-sm text-text-muted">No sellers found.</div>
      ) : (
        <div className="space-y-4">
          {filtered.map((s) => (
            <div key={s.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sand-100 text-text-muted">
                    {s.logo_url ? <img src={s.logo_url} alt="" className="h-full w-full rounded-xl object-cover" /> : <Store className="h-6 w-6" />}
                  </div>
                  <div>
                    <h3 className="font-semibold text-text-primary">{s.business_name}</h3>
                    <p className="body-sm">{s.address}, {s.city}</p>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-text-muted">
                      <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {s.phone}</span>
                      <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" /> Joined {formatRelativeTime(s.created_at)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-3">
                  <Badge variant={s.verification_status === 'approved' ? 'success' : s.verification_status === 'pending' ? 'warning' : 'error'}>
                    {s.verification_status.toUpperCase()}
                  </Badge>
                  {s.verification_status === 'pending' && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="text-error border-error/30 hover:bg-error-light" onClick={() => {
                        const reason = window.prompt('Reason for rejection:')
                        if (reason) handleUpdateStatus(s.id, 'rejected', reason)
                      }}>Reject</Button>
                      <Button size="sm" onClick={() => handleUpdateStatus(s.id, 'approved')}>Approve</Button>
                    </div>
                  )}
                  {s.verification_status === 'approved' && (
                    <Button size="sm" variant="ghost" className="text-error" onClick={() => handleUpdateStatus(s.id, 'rejected', 'Suspended by admin')}>Suspend</Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}