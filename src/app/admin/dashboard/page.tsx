'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Users, Store, Package, Clock3, TrendingUp, BadgeCheck, XCircle, Eye,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import { cn, formatRelativeTime } from '@/lib/utils'

interface DashboardStats {
  totalBuyers: number
  totalSellers: number
  pendingSellers: number
  totalRequests: number
  activeRequests: number
  expiredRequests: number
  avgResponseRate: number
  popularCategories: { name: string; count: number }[]
  dailyRequests: { date: string; count: number }[]
}

export default function AdminDashboardPage() {
  const [stats, setStats] = React.useState<DashboardStats | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState('')

  
React.useEffect(() => {
  async function load() {
    try {
      const supabase = createClient()

      const [
        buyersResult,
        sellersResult,
        requestsResult,
        categoriesResult,
      ] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact' }).eq('role', 'buyer'),
        supabase.from('profiles').select('id', { count: 'exact' }).eq('role', 'seller'),
        supabase.from('product_requests').select('id, status, category_id, created_at'),
        supabase.from('categories').select('id, name'),
      ])

      if (buyersResult.error) throw buyersResult.error
      if (sellersResult.error) throw sellersResult.error
      if (requestsResult.error) throw requestsResult.error
      if (categoriesResult.error) throw categoriesResult.error

      const requests = requestsResult.data ?? []
      const categories = categoriesResult.data ?? []

      const pendingResult = await supabase
        .from('seller_businesses')
        .select('id', { count: 'exact' })
        .eq('verification_status', 'pending')

      if (pendingResult.error) throw pendingResult.error

      const pendingSellers = pendingResult.count ?? 0

      const totalBuyers = buyersResult.count ?? 0
      const totalSellers = sellersResult.count ?? 0
      const totalRequests = requests.length

      const activeRequests = requests.filter((r) =>
        !['expired', 'cancelled'].includes(r.status)
      ).length

      const expiredRequests = requests.filter(
        (r) => r.status === 'expired'
      ).length

      // Response rate
      const recipientsResult = await supabase
        .from('request_recipients')
        .select('response_status')

      if (recipientsResult.error) throw recipientsResult.error

      const recipients = recipientsResult.data ?? []

      const responded = recipients.filter((r) =>
        ['offer_received', 'alternative_offered', 'rejected'].includes(r.response_status)
      ).length

      const avgResponseRate = recipients.length > 0
        ? Math.round((responded / recipients.length) * 100)
        : 0

      // Popular categories
      const catCount: Record<string, number> = {}

      requests.forEach((r) => {
        if (r.category_id) {
          catCount[r.category_id] = (catCount[r.category_id] || 0) + 1
        }
      })

      const catMap = new Map(categories.map((c) => [c.id, c.name]))

      const popularCategories = Object.entries(catCount)
        .map(([id, count]) => ({
          name: catMap.get(id) || 'Unknown',
          count,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)

      // Daily requests (last 14 days)
      const dayBuckets = Array.from({ length: 14 }).map((_, i) => {
        const d = new Date()
        d.setDate(d.getDate() - (13 - i))

        return {
          date: d.toISOString().slice(0, 10),
          label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
          count: 0,
        }
      })

      requests.forEach((r) => {
        const day = dayBuckets.find(
          (b) => b.date === r.created_at.slice(0, 10)
        )
        if (day) day.count++
      })

      setStats({
        totalBuyers,
        totalSellers,
        pendingSellers,
        totalRequests,
        activeRequests,
        expiredRequests,
        avgResponseRate,
        popularCategories,
        dailyRequests: dayBuckets,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  load()
}, [])


  if (error) {
    return (
      <div className="rounded-lg bg-error-light p-4 text-sm text-error" role="alert">{error}</div>
    )
  }

  const statCards = [
    { label: 'Registered buyers', value: stats?.totalBuyers ?? 0, icon: Users, color: 'text-brand-primary bg-brand-primary/10' },
    { label: 'Registered sellers', value: stats?.totalSellers ?? 0, icon: Store, color: 'text-success bg-success-light' },
    { label: 'Pending verifications', value: stats?.pendingSellers ?? 0, icon: Clock3, color: 'text-warning bg-warning-light' },
    { label: 'Total requests', value: stats?.totalRequests ?? 0, icon: Package, color: 'text-text-muted bg-sand-200' },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="heading-3">Admin overview</h1>
        <p className="body-sm mt-1">Platform-wide metrics and activity.</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="card p-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="body-sm">{s.label}</p>
                {loading ? (
                  <Skeleton className="mt-1 h-8 w-12" />
                ) : (
                  <p className="mt-1 text-3xl font-heading font-bold text-text-primary">{s.value}</p>
                )}
              </div>
              <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl', s.color)}>
                <s.icon className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily requests chart */}
        <div className="card p-6">
          <h2 className="heading-4 mb-4">Daily requests (last 14 days)</h2>
          {loading || !stats ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={stats.dailyRequests}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DED3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#8B817A' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#8B817A' }} axisLine={false} tickLine={false} width={28} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E8DED3', fontSize: 13 }} cursor={{ fill: 'rgba(201,107,69,0.06)' }} />
                <Bar dataKey="count" name="Requests" fill="#C96B45" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Popular categories */}
        <div className="card p-6">
          <h2 className="heading-4 mb-4">Most requested categories</h2>
          {loading || !stats ? (
            <Skeleton className="h-64 w-full" />
          ) : stats.popularCategories.length === 0 ? (
            <p className="body-sm text-center py-10">No requests yet.</p>
          ) : (
            <div className="space-y-3">
              {stats.popularCategories.map((cat, i) => (
                <div key={cat.name} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary text-sm font-semibold">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-text-primary">{cat.name}</p>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-sand-200">
                      <div
                        className="h-full rounded-full bg-brand-primary"
                        style={{ width: `${(cat.count / (stats.popularCategories[0]?.count || 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-text-primary w-12 text-right">{cat.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="card p-6">
        <h2 className="heading-4 mb-4">Quick actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/sellers"><Button variant="outline" leftIcon={<BadgeCheck className="h-4 w-4" />}>Review pending sellers</Button></Link>
          <Link href="/admin/requests"><Button variant="outline" leftIcon={<Eye className="h-4 w-4" />}>Monitor requests</Button></Link>
          <Link href="/admin/categories"><Button variant="outline" leftIcon={<Package className="h-4 w-4" />}>Manage categories</Button></Link>
          <Link href="/admin/settings"><Button variant="outline" leftIcon={<TrendingUp className="h-4 w-4" />}>Platform settings</Button></Link>
        </div>
      </div>
    </div>
  )
}