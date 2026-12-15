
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

export default function SellerRealtimeNotifications() {
  const [alert, setAlert] = React.useState<IncomingRequest | null>(null)
  const [soundPreference, setSoundPreference] = React.useState(false)
  const [soundActive, setSoundActive] = React.useState(false)

  const audioContextRef = React.useRef<AudioContext | null>(null)

  // Restore the saved sound preference.
  React.useEffect(() => {
    const saved = localStorage.getItem(SOUND_STORAGE_KEY) === 'true'
    setSoundPreference(saved)
  }, [])

  // Activate sound after a user interaction.
  const enableSound = async () => {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext

      if (!AudioContextClass) return

      const context =
        audioContextRef.current || new AudioContextClass()

      audioContextRef.current = context

      if (context.state !== 'running') {
        await context.resume()
      }

      setSoundPreference(true)
      setSoundActive(context.state === 'running')
      localStorage.setItem(SOUND_STORAGE_KEY, 'true')

      if (context.state === 'running') {
        playNotificationSound(context)
      }
    } catch (error) {
      console.error('Could not activate notification sound:', error)
    }
  }

  // Longer two-tone notification sound.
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
      <div className="fixed bottom-5 right-5 z-[60]">
        <button
          type="button"
          onClick={enableSound}
          className="rounded-lg border border-brand-primary bg-white px-4 py-2 text-sm font-semibold text-brand-primary shadow-lg hover:bg-brand-primary/5"
        >
          {soundActive
            ? 'Notification sound enabled ✓'
            : soundPreference
              ? 'Activate notification sound 🔔'
              : 'Enable notification sound 🔔'}
        </button>
      </div>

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
