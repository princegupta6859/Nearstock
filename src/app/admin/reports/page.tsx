'use client'

import * as React from 'react'
import { Search, AlertTriangle, Eye, CheckCircle2, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'
import { formatRelativeTime, cn } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

interface Report {
  id: string
  reporter_id: string
  reported_user_id: string | null
  request_id: string | null
  reason: string
  description: string | null
  status: 'open' | 'investigating' | 'resolved' | 'dismissed'
  admin_notes: string | null
  created_at: string
  reporter?: Profile
  reported_user?: Profile
}

export default function AdminReportsPage() {
  const [reports, setReports] = React.useState<Report[]>([])
  const [loading, setLoading] = React.useState(true)
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'open' | 'investigating' | 'resolved' | 'dismissed'>('all')
  const [selectedReport, setSelectedReport] = React.useState<Report | null>(null)
  const [adminNotes, setAdminNotes] = React.useState('')

  React.useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data } = await supabase
        .from('reports')
        .select(`
          *,
          reporter:profiles!reporter_id(full_name, email, phone),
          reported_user:profiles!reported_user_id(full_name, email, phone)
        `)
        .order('created_at', { ascending: false })
      setReports(data as Report[])
      setLoading(false)
    }
    load()
  }, [])

  const filtered = reports.filter((r) => statusFilter === 'all' || r.status === statusFilter)

  const handleStatusChange = async (report: Report, status: 'investigating' | 'resolved' | 'dismissed') => {
    const supabase = createClient()
    const { error } = await supabase
      .from('reports')
      .update({ status, admin_notes: adminNotes || null })
      .eq('id', report.id)
    if (!error) {
      toast.success(`Report ${status}`)
      setReports((prev) => prev.map((r) => (r.id === report.id ? { ...r, status, admin_notes: adminNotes || null } : r)))
      setSelectedReport(null)
      setAdminNotes('')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-3">Abuse reports</h1>
          <p className="body-sm mt-1">Review and resolve user-submitted reports.</p>
        </div>
        <Select
  value={statusFilter}
  onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
>
          <SelectTrigger aria-label="Status filter" className="w-40"><SelectValue placeholder="All" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="investigating">Investigating</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
            <SelectItem value="dismissed">Dismissed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-card" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center body-sm text-text-muted">No reports found.</div>
      ) : (
        <div className="card divide-y divide-border">
          <div className="px-5 py-3 font-medium text-text-secondary grid grid-cols-[1fr_1fr_1fr_1fr_1fr_1fr] gap-4 text-sm">
            <span>Reason</span>
            <span>Reporter</span>
            <span>Reported</span>
            <span>Status</span>
            <span>Date</span>
            <span></span>
          </div>
          {filtered.map((r) => (
            <div key={r.id} className="px-5 py-4 grid grid-cols-[1fr_1fr_1fr_1fr_1fr_1fr] gap-4 items-start">
              <div className="max-w-xs">
                <p className="font-medium text-text-primary">{r.reason}</p>
                <p className="body-sm mt-1 line-clamp-2">{r.description || 'No description'}</p>
              </div>
              <div className="body-sm">
                <div className="font-medium">{r.reporter?.full_name || 'Unknown'}</div>
                <div className="text-text-muted">{r.reporter?.email}</div>
              </div>
              <div className="body-sm">
                <div className="font-medium">{r.reported_user?.full_name || 'Request-related'}</div>
                {r.reported_user?.email && <div className="text-text-muted">{r.reported_user.email}</div>}
              </div>
              <Badge variant={r.status === 'open' ? 'warning' : r.status === 'investigating' ? 'primary' : r.status === 'resolved' ? 'success' : 'neutral'}>
                {r.status.toUpperCase()}
              </Badge>
              <span className="caption">{formatRelativeTime(r.created_at)}</span>
              <div className="flex gap-2">
                {r.status === 'open' && (
                  <Button size="sm" variant="outline" onClick={() => { setSelectedReport(r); setAdminNotes('') }}>Review</Button>
                )}
                {r.status === 'investigating' && (
                  <Button size="sm" onClick={() => { setSelectedReport(r); setAdminNotes('') }}>Update</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown-900/50 p-4">
          <div className="bg-card rounded-card-lg shadow-card-hover max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <h2 className="heading-4">Review report</h2>
              <button onClick={() => setSelectedReport(null)} className="text-text-muted hover:text-text-primary">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant={selectedReport.status === 'open' ? 'warning' : 'primary'}>{selectedReport.status.toUpperCase()}</Badge>
                <span className="caption">{formatRelativeTime(selectedReport.created_at)}</span>
              </div>
              <div className="space-y-2">
                <p className="font-medium">Reason: {selectedReport.reason}</p>
                <p className="body-sm">{selectedReport.description || 'No description'}</p>
              </div>
              <div className="rounded-lg bg-sand-50 p-4 space-y-2 text-sm">
                <p><strong>Reporter:</strong> {selectedReport.reporter?.full_name} ({selectedReport.reporter?.email})</p>
                <p><strong>Reported:</strong> {selectedReport.reported_user?.full_name || 'Request-related'} ({selectedReport.reported_user?.email || 'N/A'})</p>
              </div>
              <div>
                <label className="label">Admin notes</label>
                <Textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Internal notes for audit trail..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                {selectedReport.status === 'open' && (
                  <Button variant="outline" onClick={() => handleStatusChange(selectedReport, 'dismissed')}>Dismiss</Button>
                )}
                <Button variant={selectedReport.status === 'open' ? 'primary' : 'secondary'} onClick={() => handleStatusChange(selectedReport, selectedReport.status === 'open' ? 'investigating' : 'resolved')}>
                  {selectedReport.status === 'open' ? 'Start investigation' : 'Mark resolved'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}