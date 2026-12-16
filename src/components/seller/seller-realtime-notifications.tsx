
'use client'

import * as React from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'
import { fetchIncomingRequests, fetchMyBusiness } from '@/lib/api'
import type { RequestRecipient, ProductRequest } from '@/lib/types'

type IncomingRequest = RequestRecipient & {
  request?: ProductRequest
}

const SOUND_STORAGE_KEY = 'nearstock-seller-notification-sound'
const ACTIVATE_SOUND_EVENT = 'nearstock:activate-notification-sound'
const SOUND_STATUS_EVENT = 'nearstock:notification-sound-status'
const GET_SOUND_STATUS_EVENT = 'nearstock:get-notification-sound-status'

export default function SellerRealtimeNotifications() {
  const [alert, setAlert] = React.useState<IncomingRequest | null>(null)

  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const soundReadyRef = React.useRef(false)

  // Play the custom NearStock notification sound
  const playNotificationSound = React.useCallback(async () => {
    if (localStorage.getItem(SOUND_STORAGE_KEY) === 'false') {
      return false
    }

    try {
      if (!audioRef.current) {
        audioRef.current = new Audio(
          '/sounds/nearstock-notification.wav'
        )
        audioRef.current.preload = 'auto'
      }

      const audio = audioRef.current

      audio.pause()
      audio.currentTime = 0
      audio.volume = 1.0

      await audio.play()

      soundReadyRef.current = true
      return true
    } catch (error) {
      console.error('Could not play notification sound:', error)
      soundReadyRef.current = false
      return false
    }
  }, [])

  // Enable notification sound from Business Profile
  const enableSound = React.useCallback(async () => {
    localStorage.setItem(SOUND_STORAGE_KEY, 'true')

    const active = await playNotificationSound()

    window.dispatchEvent(
      new CustomEvent(SOUND_STATUS_EVENT, {
        detail: {
          preference: true,
          active,
        },
      })
    )
  }, [playNotificationSound])

  // Listen for sound activation and status requests
  React.useEffect(() => {
    const handleActivateSound = () => {
      void enableSound()
    }

    const handleGetSoundStatus = () => {
      window.dispatchEvent(
        new CustomEvent(SOUND_STATUS_EVENT, {
          detail: {
            preference:
              localStorage.getItem(SOUND_STORAGE_KEY) === 'true',
            active: soundReadyRef.current,
          },
        })
      )
    }

    window.addEventListener(ACTIVATE_SOUND_EVENT, handleActivateSound)
    window.addEventListener(GET_SOUND_STATUS_EVENT, handleGetSoundStatus)

    return () => {
      window.removeEventListener(
        ACTIVATE_SOUND_EVENT,
        handleActivateSound
      )
      window.removeEventListener(
        GET_SOUND_STATUS_EVENT,
        handleGetSoundStatus
      )
    }
  }, [enableSound])

  // Global Supabase Realtime subscription
  React.useEffect(() => {
    const supabase = createClient()

    let active = true
    let channel: ReturnType<typeof supabase.channel> | null = null

    const connectRealtime = async () => {
      const business = await fetchMyBusiness()

      if (!business || !active) return

      channel = supabase
        .channel(`seller-global-requests-${business.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'request_recipients',
            filter: `seller_id=eq.${business.id}`,
          },
          async (payload) => {
            const newRecipient = payload.new as RequestRecipient

            try {
              const updatedRequests = await fetchIncomingRequests()

              if (!active) return

              const received = updatedRequests.find(
                (item) => item.id === newRecipient.id
              )

              if (received) {
                setAlert(received)
                void playNotificationSound()
              }
            } catch (error) {
              console.error(
                'Realtime notification update failed:',
                error
              )
            }
          }
        )
        .subscribe((status, error) => {
          console.log(
            'NearStock shared Realtime status:',
            status
          )

          if (error) {
            console.error(
              'NearStock shared Realtime error:',
              error
            )
          }
        })
    }

    connectRealtime().catch((error) => {
      console.error(
        'Could not connect seller notifications:',
        error
      )
    })

    return () => {
      active = false

      if (channel) {
        void supabase.removeChannel(channel)
      }
    }
  }, [playNotificationSound])

  // Notification UI
  return (
    <AnimatePresence>
      {alert && (
        <motion.div
          initial={{ opacity: 0, x: 45, scale: 0.94 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 35, scale: 0.96 }}
          transition={{
            type: 'spring',
            stiffness: 320,
            damping: 25,
          }}
          className="fixed right-5 top-5 z-[70] w-[calc(100%-40px)] max-w-sm overflow-hidden rounded-2xl border border-[#D9C5B5] bg-[#E9DDD2]/95 shadow-2xl shadow-[#4A3025]/20 ring-1 ring-white/60 backdrop-blur-xl"
          role="alert"
        >
          {/* Top accent line */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#A34527] via-[#C76B43] to-[#E49A6C]" />

          <div className="p-5">
            {/* Notification header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-[#D6B9A5] bg-[#D8BBA6] text-[#813D27] shadow-sm">
                  <span className="absolute -right-1 -top-1 h-3 w-3 animate-ping rounded-full bg-[#C76B43]/70" />
                  <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#E9DDD2] bg-[#A34527]" />
                  <span className="text-xl">🔔</span>
                </div>

                <div>
                  <p className="text-base font-extrabold tracking-tight text-[#28201D]">
                    NearStock
                  </p>
                  <p className="text-xs font-semibold text-[#66534A]">
                    Seller notifications
                  </p>
                </div>
              </div>

              <span className="rounded-full border border-[#D9B49E] bg-[#F4D5C3] px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-[#963F20]">
                NEW REQUEST
              </span>
            </div>

            {/* Request details */}
            <div className="mt-5 rounded-xl border border-[#D8C3B5] bg-[#F5EEE8] p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#B95735]" />

                <p className="text-sm font-extrabold text-[#A34527]">
                  New product request received!
                </p>
              </div>

              <h3 className="mt-3 text-lg font-extrabold leading-snug text-[#28201D]">
                {alert.request?.product_name || 'New product request'}
              </h3>

              <p className="mt-2 text-sm font-semibold text-[#66534A]">
                Quantity:{' '}
                <span className="font-extrabold text-[#28201D]">
                  {alert.request?.quantity} {alert.request?.unit}
                </span>
              </p>
            </div>

            {/* Notification actions */}
            <div className="mt-4 flex items-center gap-3">
              <Link
                href={`/seller/requests/${alert.request_id}`}
                onClick={() => setAlert(null)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#B95735] px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-[#A34527]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#A34527] hover:shadow-xl active:translate-y-0"
              >
                View Request →
              </Link>

              <button
                type="button"
                onClick={() => setAlert(null)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D8C3B5] bg-[#F5EEE8] text-xl font-bold text-[#66534A] transition-colors hover:bg-[#E8D8CC] hover:text-[#28201D]"
                aria-label="Close notification"
              >
                ×
              </button>
            </div>

            <p className="mt-3 text-center text-[11px] font-semibold text-[#806D62]">
              Just now · NearStock
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
