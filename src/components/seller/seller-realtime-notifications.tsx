
'use client'

import * as React from 'react'
import Link from 'next/link'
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

  const playNotificationSound = React.useCallback(async () => {
    if (localStorage.getItem(SOUND_STORAGE_KEY) !== 'true') {
      return false
    }

    try {
      if (!audioRef.current) {
        audioRef.current = new Audio('/sounds/nearstock-notification.wav')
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

  React.useEffect(() => {
    const handleActivateSound = () => {
      void enableSound()
    }

    const handleGetSoundStatus = () => {
      window.dispatchEvent(
        new CustomEvent(SOUND_STATUS_EVENT, {
          detail: {
            preference: localStorage.getItem(SOUND_STORAGE_KEY) === 'true',
            active: soundReadyRef.current,
          },
        })
      )
    }

    window.addEventListener(ACTIVATE_SOUND_EVENT, handleActivateSound)
    window.addEventListener(GET_SOUND_STATUS_EVENT, handleGetSoundStatus)

    return () => {
      window.removeEventListener(ACTIVATE_SOUND_EVENT, handleActivateSound)
      window.removeEventListener(GET_SOUND_STATUS_EVENT, handleGetSoundStatus)
    }
  }, [enableSound])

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
              console.error('Realtime notification update failed:', error)
            }
          }
        )
        .subscribe((status, error) => {
          console.log('NearStock shared Realtime status:', status)

          if (error) {
            console.error('NearStock shared Realtime error:', error)
          }
        })
    }

    connectRealtime().catch((error) => {
      console.error('Could not connect seller notifications:', error)
    })

    return () => {
      active = false

      if (channel) {
        void supabase.removeChannel(channel)
      }
    }
  }, [playNotificationSound])

  return (
    <>
      {alert && (
        <div
          className="fixed right-5 top-5 z-[70] w-[calc(100%-40px)] max-w-sm rounded-xl border border-brand-primary/20 bg-white p-5 shadow-2xl"
          role="alert"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-brand-primary">
                New product request!
              </p>

              <h3 className="mt-2 font-semibold text-gray-900">
                {alert.request?.product_name || 'New product request'}
              </h3>

              <p className="mt-1 text-sm text-gray-600">
                Quantity: {alert.request?.quantity} {alert.request?.unit}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setAlert(null)}
              className="text-gray-500 hover:text-gray-900"
              aria-label="Close notification"
            >
              ✕
            </button>
          </div>

          <Link
            href={`/seller/requests/${alert.request_id}`}
            onClick={() => setAlert(null)}
            className="mt-4 inline-block text-sm font-semibold text-brand-primary hover:underline"
          >
            View request →
          </Link>
        </div>
      )}
    </>
  )
}
