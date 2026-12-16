'use client'

import * as React from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, Store, X, ArrowRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/use-auth'
import { fetchRequestResponses, fetchRequest } from '@/lib/api'
import type { Notification, ProductRequest, SellerResponse } from '@/lib/types'
import { formatPrice } from '@/lib/utils'

type OfferAlert = {
  notification: Notification
  request: ProductRequest | null
  response: SellerResponse | null
}

const SOUND_STORAGE_KEY = 'nearstock-seller-notification-sound'

export default function BuyerRealtimeNotifications() {
  const { user } = useAuth()
  const [alert, setAlert] = React.useState<OfferAlert | null>(null)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const seenIds = React.useRef(new Set<string>())
  const baselineReady = React.useRef(false)
  const latestId = React.useRef<string | null>(null)

  const playNotificationSound = React.useCallback(() => {
    if (typeof window === 'undefined') return
    if (window.localStorage.getItem(SOUND_STORAGE_KEY) === 'false') return
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio('/sounds/nearstock-notification.wav')
        audioRef.current.preload = 'auto'
      }
      const audio = audioRef.current
      audio.pause()
      audio.currentTime = 0
      audio.volume = 1
      void audio.play().catch((error) => {
        console.warn('NearStock buyer notification sound could not play:', error)
      })
    } catch (error) {
      console.warn('NearStock buyer notification sound could not play:', error)
    }
  }, [])

  const showOfferAlert = React.useCallback(async (notification: Notification) => {
    if (!notification.related_request_id || seenIds.current.has(notification.id)) return
    seenIds.current.add(notification.id)
    try {
      const [request, responses] = await Promise.all([
        fetchRequest(notification.related_request_id),
        fetchRequestResponses(notification.related_request_id),
      ])
      const response = responses
        .filter((item) => !latestId.current || item.created_at >= notification.created_at)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0]
        || responses.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0]
        || null
      setAlert({ notification, request, response })
      playNotificationSound()
    } catch (error) {
      console.error('Could not load seller response notification:', error)
    }
  }, [playNotificationSound])

  React.useEffect(() => {
    if (!user?.id) return
    const supabase = createClient()
    let active = true

    const checkLatest = async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .eq('notification_type', 'new_offer')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!active || !data) return
      const notification = data as Notification
      if (!baselineReady.current) {
        latestId.current = notification.id
        baselineReady.current = true
        return
      }
      if (notification.id !== latestId.current) {
        latestId.current = notification.id
        if (!notification.is_read) void showOfferAlert(notification)
      }
    }

    const channel = supabase
      .channel(`buyer-offer-alerts-${user.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        const notification = payload.new as Notification
        if (notification.notification_type === 'new_offer') {
          latestId.current = notification.id
          void showOfferAlert(notification)
        }
      })
      .subscribe()

    void checkLatest()
    const interval = window.setInterval(() => { void checkLatest() }, 10000)

    return () => {
      active = false
      window.clearInterval(interval)
      void supabase.removeChannel(channel)
    }
  }, [user?.id, showOfferAlert])

  return (
    <AnimatePresence>
      {alert && (
        <motion.div
          initial={{ opacity: 0, x: 45, scale: 0.94 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 35, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 320, damping: 25 }}
          className="fixed right-5 top-5 z-[70] w-[calc(100%-40px)] max-w-sm overflow-hidden rounded-2xl border border-[#D9C5B5] bg-[#E9DDD2]/95 shadow-2xl shadow-[#4A3025]/20 ring-1 ring-white/60 backdrop-blur-xl"
          role="alert"
          aria-live="polite"
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#A34527] via-[#C76B43] to-[#E49A6C]" />
          <div className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-[#D6B9A5] bg-[#D8BBA6] text-[#813D27]">
                  <Bell className="h-5 w-5" />
                  <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#E9DDD2] bg-[#247344]" />
                </div>
                <div>
                  <p className="text-base font-extrabold tracking-tight text-[#28201D]">NearStock</p>
                  <p className="text-xs font-semibold text-[#66534A]">Buyer notifications</p>
                </div>
              </div>
              <span className="rounded-full border border-[#B8D6C1] bg-[#DDEDE1] px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-[#247344]">NEW RESPONSE</span>
            </div>

            <div className="mt-5 rounded-xl border border-[#D8C3B5] bg-[#F5EEE8] p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#247344]" />
                <p className="text-sm font-extrabold text-[#247344]">A seller has responded to your request!</p>
              </div>
              <h3 className="mt-3 text-lg font-extrabold leading-snug text-[#28201D]">
                {alert.response?.product_name || alert.request?.product_name || 'New seller response'}
              </h3>
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#66534A]">
                <Store className="h-4 w-4" />
                {alert.response?.seller_business?.business_name || 'A nearby seller'}
              </p>
              {alert.response && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#DDEDE1] px-2.5 py-1 text-xs font-bold text-[#247344]">
                    {alert.response.is_exact_match ? 'Exact match' : 'Alternative'}
                  </span>
                  {alert.response.price != null && (
                    <span className="text-sm font-extrabold text-[#963D22]">{formatPrice(alert.response.price)}</span>
                  )}
                </div>
              )}
              {alert.request && (
                <p className="mt-2 text-xs text-[#806D62]">For your request: {alert.request.product_name}</p>
              )}
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Link
                href={`/buyer/requests/${alert.notification.related_request_id}`}
                onClick={() => setAlert(null)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#B95735] px-4 py-3 text-sm font-extrabold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#A34527]"
              >
                View response <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setAlert(null)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D8C3B5] bg-[#F5EEE8] text-xl font-bold text-[#66534A] hover:bg-[#E8D8CC]"
                aria-label="Close notification"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-center text-[11px] font-semibold text-[#806D62]">Just now · NearStock</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
