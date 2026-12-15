'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, BellRing, CheckCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  fetchNotifications, markNotificationRead, markAllNotificationsRead,
  subscribeToNotifications,
} from '@/lib/api'
import type { Notification } from '@/lib/types'
import { formatRelativeTime, cn } from '@/lib/utils'
import { useAuth } from '@/hooks/use-auth'

const typeIcons: Record<string, string> = {
  new_request: '📥',
  new_offer: '🎉',
  request_expiring: '⏳',
  request_expired: '⌛',
  request_cancelled: '🚫',
  verification_update: '✅',
  system: '🔔',
}

export function NotificationsView() {
  const { user } = useAuth()
  const [notifications, setNotifications] = React.useState<Notification[]>([])
  const [loading, setLoading] = React.useState(true)
  const [newArrival, setNewArrival] = React.useState(false)

  React.useEffect(() => {
    fetchNotifications()
      .then(setNotifications)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  // Realtime subscription
  React.useEffect(() => {
    if (!user) return
    const unsubscribe = subscribeToNotifications(user.id, (n) => {
      setNotifications((prev) => [n, ...prev])
      setNewArrival(true)
      setTimeout(() => setNewArrival(false), 2000)
    })
    return unsubscribe
  }, [user])

  const handleMarkAll = async () => {
    await markAllNotificationsRead()
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
  }

  const handleMarkOne = async (id: string) => {
    await markNotificationRead(id)
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="heading-3">Notifications</h1>
          <p className="body-sm mt-1">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}` : 'You are all caught up.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={handleMarkAll} leftIcon={<CheckCheck className="h-4 w-4" />}>
            Mark all read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20 w-full rounded-card" />)}
        </div>
      ) : notifications.length === 0 ? (
        <div className="card p-10 text-center">
          <Bell className="mx-auto mb-3 h-10 w-10 text-text-muted" aria-hidden="true" />
          <h3 className="heading-4 mb-1">No notifications</h3>
          <p className="body-sm">Updates about requests and responses will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {notifications.map((n) => (
              <motion.div
                key={n.id}
                layout
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn(
                  'card p-4 transition-colors',
                  !n.is_read && 'border-brand-primary/40 bg-brand-primary/[0.03]'
                )}
              >
                <div className="flex items-start gap-3">
                  <span className="text-xl" aria-hidden="true">
                    {typeIcons[n.notification_type] || '🔔'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-text-primary">{n.title}</p>
                      <span className="caption shrink-0">{formatRelativeTime(n.created_at)}</span>
                    </div>
                    <p className="body-sm mt-0.5">{n.message}</p>
                    <div className="mt-2 flex gap-3">
                      {n.related_request_id && (
                        <Link href={`/buyer/requests/${n.related_request_id}`} className="link caption">
                          View request
                        </Link>
                      )}
                      {!n.is_read && (
                        <button onClick={() => handleMarkOne(n.id)} className="caption text-text-muted hover:text-text-primary">
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}