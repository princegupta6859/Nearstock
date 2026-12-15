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

  const audioContextRef = React.useRef<AudioContext | null>(null)

  const playNotificationSound = (context: AudioContext) => {
    if (context.state !== 'running') return

    const playTone = (
      frequency: number,
      startTime: number,
      duration: number
    ) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()

      oscillator.type = 'sine'
      oscillator.frequency.value = frequency

      oscillator.connect(gain)
      gain.connect(context.destination)

      gain.gain.setValueAtTime(0.001, startTime)
      gain.gain.linearRampToValueAtTime(0.28, startTime + 0.08)
      gain.gain.setValueAtTime(0.28, startTime + duration - 0.12)
      gain.gain.linearRampToValueAtTime(0.001, startTime + duration)

      oscillator.start(startTime)
      oscillator.stop(startTime + duration)
    }

    const now = context.currentTime

    playTone(784, now, 0.65)
    playTone(988, now + 0.55, 0.85)
  }

  const enableSound = async () => {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as Window & {
          webkitAudioContext?: typeof AudioContext
        }).webkitAudioContext

      if (!AudioContextClass) return

      const context =
        audioContextRef.current || new AudioContextClass()

      audioContextRef.current = context

      if (context.state !== 'running') {
        await context.resume()
      }

      const active = context.state === 'running'

      localStorage.setItem(SOUND_STORAGE_KEY, 'true')

      if (active) {
        playNotificationSound(context)
      }

      window.dispatchEvent(
        new CustomEvent(SOUND_STATUS_EVENT, {
          detail: {
            preference: true,
            active,
          },
        })
      )
    } catch (error) {
      console.error('Could not activate notification sound:', error)
    }
  }

  // Listen for sound activation requests from the Business Profile page.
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
            active: audioContextRef.current?.state === 'running',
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
  }, [])

  // Shared Realtime subscription for all seller pages.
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

                const context = audioContextRef.current

                if (context?.state === 'running') {
                  playNotificationSound(context)
                }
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
  }, [])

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
                Quantity: {alert.request?.quantity}{' '}
                {alert.request?.unit}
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