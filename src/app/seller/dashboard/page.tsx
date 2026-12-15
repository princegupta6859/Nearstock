
'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Inbox, Hourglass, MessageSquareReply, Percent, ArrowRight, Store,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { Skeleton, SkeletonCard } from '@/components/ui/skeleton'
import { fetchIncomingRequests, fetchMyBusiness } from '@/lib/api'
import type { RequestRecipient, ProductRequest } from '@/lib/types'
import {
  formatRelativeTime,
  formatTimeRemaining,
} from '@/lib/utils'

export default function SellerDashboardPage() {
  const [recipients, setRecipients] = React.useState<
    (RequestRecipient & { request?: ProductRequest })[]
  >([])

  const [business, setBusiness] = React.useState<{
    business_name: string
    verification_status: string
  } | null>(null)

  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState('')

  // Load dashboard data
  React.useEffect(() => {
    Promise.all([fetchIncomingRequests(), fetchMyBusiness()])
      .then(([recs, biz]) => {
        setRecipients(recs)
        setBusiness(
          biz
            ? {
                business_name: biz.business_name,
                verification_status: biz.verification_status,
              }
            : null
        )
      })
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : 'Failed to load dashboard'
        )
      )
      .finally(() => setLoading(false))
  }, [])

  const total = recipients.length

  const pending = recipients.filter(
    (r) => r.response_status === 'pending'
  ).length

  const responded = recipients.filter((r) =>
    ['offer_received', 'alternative_offered', 'rejected'].includes(
      r.response_status
    )
  ).length

  const responseRate =
    total > 0 ? Math.round((responded / total) * 100) : 0

  // Weekly activity from actual data
  const weekData = React.useMemo(() => {
    const days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))

      return {
        day: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        date: d.toISOString().slice(0, 10),
        requests: 0,
        responses: 0,
      }
    })

    recipients.forEach((r) => {
      const day = days.find(
        (d) => d.date === r.notified_at?.slice(0, 10)
      )

      if (day) day.requests++

      const respondedAt = r.responded_at

      if (respondedAt) {
        const responseDay = days.find(
          (d) => d.date === respondedAt.slice(0, 10)
        )

        if (responseDay) responseDay.responses++
      }
    })

    return days
  }, [recipients])

  const stats = [
    {
      label: 'Requests received',
      value: total,
      icon: Inbox,
      color: 'text-brand-primary bg-brand-primary/10',
    },
    {
      label: 'Awaiting response',
      value: pending,
      icon: Hourglass,
      color: 'text-warning bg-warning-light',
    },
    {
      label: 'Responses submitted',
      value: responded,
      icon: MessageSquareReply,
      color: 'text-success bg-success-light',
    },
    {
      label: 'Response rate',
      value: `${responseRate}%`,
      icon: Percent,
      color: 'text-text-muted bg-sand-200',
    },
  ]

  const urgentRequests = recipients
    .filter(
      (r) =>
        r.response_status === 'pending' &&
        r.request &&
        (!r.request.expires_at ||
          new Date(r.request.expires_at).getTime() > Date.now())
    )
    .slice(0, 5)

  return (
    <div className="space-y-8">
      {/* Business heading */}
      <div>
        <h1 className="heading-3">
          {business?.business_name || 'Seller Dashboard'}
        </h1>

        <p className="body-sm mt-1">
          Your business activity at a glance.
        </p>

        {business?.verification_status === 'pending' && (
          <div className="mt-3 rounded-lg bg-warning-light p-3 text-sm text-warning">
            Your business is pending verification. You'll start receiving
            customer requests once approved.
          </div>
        )}

        {business?.verification_status === 'rejected' && (
          <div className="mt-3 rounded-lg bg-error-light p-3 text-sm text-error">
            Your business application was not approved. Please update your
            business profile and contact support.
          </div>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div
          className="rounded-lg bg-error-light p-4 text-sm text-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="card p-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="body-sm">{stat.label}</p>

                {loading ? (
                  <Skeleton className="mt-1 h-8 w-12" />
                ) : (
                  <p className="mt-1 text-3xl font-heading font-bold text-text-primary">
                    {stat.value}
                  </p>
                )}
              </div>

              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.color}`}
              >
                <stat.icon
                  className="h-6 w-6"
                  aria-hidden="true"
                />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Weekly activity and pending requests */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weekly chart */}
        <div className="card p-6">
          <h2 className="heading-4 mb-4">
            This week's activity
          </h2>

          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={weekData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E8DED3"
                  vertical={false}
                />

                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 12, fill: '#8B817A' }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#8B817A' }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                />

                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E8DED3',
                    fontSize: 13,
                  }}
                  cursor={{ fill: 'rgba(201,107,69,0.06)' }}
                />

                <Bar
                  dataKey="requests"
                  name="Requests received"
                  fill="#C96B45"
                  radius={[6, 6, 0, 0]}
                />

                <Bar
                  dataKey="responses"
                  name="Responses sent"
                  fill="#557A60"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}

          <p className="caption mt-2">
            Based on your actual received requests and responses.
          </p>
        </div>

        {/* Urgent pending requests */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="heading-4">
              Needs your response
            </h2>

            <Link
              href="/seller/requests"
              className="link text-sm inline-flex items-center gap-1"
            >
              View all
              <ArrowRight
                className="h-3.5 w-3.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : urgentRequests.length === 0 ? (
            <div className="card p-8 text-center">
              <Store
                className="mx-auto mb-2 h-8 w-8 text-text-muted"
                aria-hidden="true"
              />

              <p className="body-sm">
                No pending requests right now. New customer requests
                matching your categories will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {urgentRequests.map((r) => (
                <Link
                  key={r.id}
                  href={`/seller/requests/${r.request_id}`}
                  className="card card-hover block p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-text-primary truncate">
                        {r.request?.product_name}
                      </h3>

                      <p className="caption mt-0.5">
                        {r.request?.quantity} {r.request?.unit} ·{' '}
                        {formatRelativeTime(r.notified_at)}
                      </p>
                    </div>

                    <span className="caption shrink-0 text-warning">
                      {formatTimeRemaining(r.request!.expires_at)} left
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
