'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Save,
  MapPin,
  BadgeCheck,
  Clock,
  Upload,
  Trash2,
  Bell,
  Volume2,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import dynamic from 'next/dynamic'
import {
  fetchMyBusiness,
  upsertMyBusiness,
  fetchMyCategories,
  setMyCategories,
  fetchMyServiceArea,
  setMyServiceArea,
  fetchCategories,
  uploadSellerImage,
} from '@/lib/api'
import type { SellerBusiness, Category } from '@/lib/types'
import { cn } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

const LocationPicker = dynamic(
  () =>
    import('@/components/location/location-picker').then(
      (mod) => mod.LocationPicker
    ),
  { ssr: false }
)

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const

const DAY_LABELS: Record<string, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
}

type BusinessHours = Record<
  string,
  { open: string; close: string; closed: boolean }
>

const SOUND_STORAGE_KEY = 'nearstock-seller-notification-sound'
const ACTIVATE_SOUND_EVENT = 'nearstock:activate-notification-sound'
const SOUND_STATUS_EVENT = 'nearstock:notification-sound-status'
const GET_SOUND_STATUS_EVENT = 'nearstock:get-notification-sound-status'

export default function BusinessProfilePage() {
  const [business, setBusiness] = React.useState<SellerBusiness | null>(null)
  const [categories, setCategories] = React.useState<Category[]>([])
  const [selectedCategories, setSelectedCategories] = React.useState<string[]>([])
  const [serviceRadius, setServiceRadius] = React.useState(15)
  const [hours, setHours] = React.useState<BusinessHours>({})
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [logoUploading, setLogoUploading] = React.useState(false)

  // Notification sound settings.
  const [soundPreference, setSoundPreference] = React.useState(false)
  const [soundActive, setSoundActive] = React.useState(false)

  React.useEffect(() => {
    setSoundPreference(
      localStorage.getItem(SOUND_STORAGE_KEY) === 'true'
    )

    const handleSoundStatus = (event: Event) => {
      const customEvent = event as CustomEvent<{
        preference: boolean
        active: boolean
      }>

      setSoundPreference(customEvent.detail.preference)
      setSoundActive(customEvent.detail.active)
    }

    window.addEventListener(SOUND_STATUS_EVENT, handleSoundStatus)

    // Ask the shared notification component for the current sound status.
    window.dispatchEvent(new Event(GET_SOUND_STATUS_EVENT))

    return () => {
      window.removeEventListener(SOUND_STATUS_EVENT, handleSoundStatus)
    }
  }, [])

  const handleActivateSound = () => {
    window.dispatchEvent(new Event(ACTIVATE_SOUND_EVENT))
  }

  React.useEffect(() => {
    async function load() {
      try {
        const [biz, cats, myCats, radius] = await Promise.all([
          fetchMyBusiness(),
          fetchCategories(false),
          fetchMyCategories(),
          fetchMyServiceArea(),
        ])

        setBusiness(biz)
        setCategories(cats)
        setSelectedCategories(myCats)
        setServiceRadius(radius)

        if (biz?.business_hours) {
          setHours(biz.business_hours as BusinessHours)
        } else {
          const defaults: BusinessHours = {}

          DAYS.forEach((d) => {
            defaults[d] = {
              open: '09:00',
              close: '20:00',
              closed: d === 'sun',
            }
          })

          setHours(defaults)
        }
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!business) return

    setSaving(true)

    try {
      await upsertMyBusiness({
        business_name: business.business_name,
        description: business.description,
        phone: business.phone,
        whatsapp: business.whatsapp,
        address: business.address,
        latitude: business.latitude,
        longitude: business.longitude,
        business_hours: hours,
        logo_url: business.logo_url,
        store_images: business.store_images,
      })

      await setMyCategories(selectedCategories)
      await setMyServiceArea(serviceRadius)

      toast.success('Business profile saved')
    } catch (err) {
      console.error('PROFILE SAVE ERROR:', err)

      const errorMessage =
        err instanceof Error
          ? err.message
          : JSON.stringify(err, null, 2)

      toast.error('Could not save profile', {
        description: errorMessage || 'Unknown error occurred',
      })
    } finally {
      setSaving(false)
    }
  }

  const uploadLogo = async (file: File) => {
    setLogoUploading(true)

    try {
      const url = await uploadSellerImage(file, 'seller-logos')

      setBusiness((b) => (b ? { ...b, logo_url: url } : b))

      toast.success('Logo uploaded — remember to save')
    } catch {
      toast.error('Logo upload failed')
    } finally {
      setLogoUploading(false)
    }
  }

  const uploadStoreImage = async (file: File) => {
    try {
      const url = await uploadSellerImage(file, 'store-images')

      setBusiness((b) =>
        b
          ? { ...b, store_images: [...(b.store_images || []), url] }
          : b
      )

      toast.success('Image uploaded — remember to save')
    } catch {
      toast.error('Image upload failed')
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-[600px] w-full rounded-card" />
      </div>
    )
  }

  if (!business) {
    return (
      <div className="card mx-auto max-w-lg p-10 text-center">
        <h2 className="heading-4 mb-2">No business profile yet</h2>

        <p className="body-sm">
          Your business profile is being created from your registration details.
          If you see this page, please complete registration first or contact support.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-3">Business profile</h1>
          <p className="body-sm mt-1">
            This is what customers see about your shop.
          </p>
        </div>

        <div>
          {business.verification_status === 'approved' && (
            <span className="badge-success">
              <BadgeCheck className="mr-1 inline h-3.5 w-3.5" />
              Verified
            </span>
          )}

          {business.verification_status === 'pending' && (
            <span className="badge-warning">Pending verification</span>
          )}

          {business.verification_status === 'rejected' && (
            <span className="badge-error">Rejected</span>
          )}

          {business.verification_status === 'suspended' && (
            <span className="badge-error">Suspended</span>
          )}
        </div>
      </div>

      {business.rejection_reason && (
        <div className="rounded-lg bg-error-light p-4 text-sm text-error">
          <strong>Application feedback:</strong> {business.rejection_reason}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Basic information */}
        <div className="card space-y-5 p-6 sm:p-8">
          <h2 className="heading-4">Basic information</h2>

          <div className="flex items-center gap-4">
            {business.logo_url ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={business.logo_url}
                  alt="Business logo"
                  className="h-16 w-16 rounded-xl object-cover"
                />

                <button
                  type="button"
                  onClick={() =>
                    setBusiness({ ...business, logo_url: null })
                  }
                  className="absolute -right-1.5 -top-1.5 rounded-full bg-error p-1 text-white"
                  aria-label="Remove logo"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <label className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border text-text-muted hover:border-brand-primary hover:text-brand-primary">
                <Upload className="h-5 w-5" aria-hidden="true" />
                <span className="text-[10px]">Logo</span>

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={logoUploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) uploadLogo(f)
                  }}
                />
              </label>
            )}

            <p className="caption">
              A logo builds trust. Square images work best.
            </p>
          </div>

          <Input
            label="Business name"
            value={business.business_name}
            onChange={(e) =>
              setBusiness({ ...business, business_name: e.target.value })
            }
            required
          />

          <Textarea
            label="Business description"
            value={business.description || ''}
            onChange={(e) =>
              setBusiness({ ...business, description: e.target.value })
            }
            placeholder="What does your shop specialise in? Which brands do you carry?"
            rows={3}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Phone number (customers will call this)"
              type="tel"
              value={business.phone}
              onChange={(e) =>
                setBusiness({ ...business, phone: e.target.value })
              }
              required
            />

            <Input
              label="WhatsApp number (optional)"
              type="tel"
              value={business.whatsapp || ''}
              onChange={(e) =>
                setBusiness({ ...business, whatsapp: e.target.value })
              }
            />
          </div>
        </div>

        {/* Location and service area */}
        <div className="card space-y-5 p-6 sm:p-8">
          <h2 className="heading-4">Location & service area</h2>

          <Input
            label="Business address"
            value={business.address}
            onChange={(e) =>
              setBusiness({ ...business, address: e.target.value })
            }
            placeholder="Shop no., street, sector, city"
            required
          />

          <LocationPicker
            latitude={
              business.latitude != null
                ? Number(business.latitude)
                : null
            }
            longitude={
              business.longitude != null
                ? Number(business.longitude)
                : null
            }
            radiusKm={serviceRadius}
            locationText={business.address}
            onChange={({ latitude, longitude }) =>
              setBusiness((b) =>
                b ? { ...b, latitude, longitude } : b
              )
            }
            onRadiusChange={setServiceRadius}
          />

          <p className="caption">
            The radius controls how far from your shop you're willing to receive
            customer requests. Currently: <strong>{serviceRadius} km</strong>.
          </p>
        </div>

        {/* Product categories */}
        <div className="card space-y-4 p-6 sm:p-8">
          <h2 className="heading-4">Product categories</h2>

          <p className="body-sm">
            You'll only receive customer requests in these categories.
          </p>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const selected = selectedCategories.includes(cat.id)

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setSelectedCategories((prev) =>
                      selected
                        ? prev.filter((c) => c !== cat.id)
                        : [...prev, cat.id]
                    )
                  }
                  aria-pressed={selected}
                  className={cn(
                    'rounded-full border px-4 py-1.5 text-sm font-medium transition-all',
                    selected
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-border bg-card text-text-secondary hover:border-brand-primary/50',
                    !cat.is_active && 'opacity-60'
                  )}
                >
                  {cat.name}
                  {!cat.is_active && ' (coming soon)'}
                </button>
              )
            })}
          </div>
        </div>

        {/* Operating hours */}
        <div className="card space-y-4 p-6 sm:p-8">
          <h2 className="heading-4">Operating hours</h2>

          <div className="space-y-3">
            {DAYS.map((day) => (
              <div key={day} className="flex flex-wrap items-center gap-3">
                <span className="w-24 text-sm font-medium text-text-primary">
                  {DAY_LABELS[day]}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setHours((h) => ({
                      ...h,
                      [day]: {
                        ...h[day],
                        closed: !h[day].closed,
                      },
                    }))
                  }
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium',
                    hours[day]?.closed
                      ? 'bg-sand-200 text-text-muted'
                      : 'bg-success-light text-success'
                  )}
                >
                  {hours[day]?.closed ? 'Closed' : 'Open'}
                </button>

                {!hours[day]?.closed && (
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      className="input w-28 py-1.5 text-sm"
                      value={hours[day]?.open || '09:00'}
                      onChange={(e) =>
                        setHours((h) => ({
                          ...h,
                          [day]: {
                            ...h[day],
                            open: e.target.value,
                          },
                        }))
                      }
                      aria-label={`${DAY_LABELS[day]} opening time`}
                    />

                    <span className="text-text-muted">–</span>

                    <input
                      type="time"
                      className="input w-28 py-1.5 text-sm"
                      value={hours[day]?.close || '20:00'}
                      onChange={(e) =>
                        setHours((h) => ({
                          ...h,
                          [day]: {
                            ...h[day],
                            close: e.target.value,
                          },
                        }))
                      }
                      aria-label={`${DAY_LABELS[day]} closing time`}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Store images */}
        <div className="card space-y-4 p-6 sm:p-8">
          <h2 className="heading-4">Store photos (optional)</h2>

          <div className="flex flex-wrap gap-3">
            {(business.store_images || []).map((url, i) => (
              <div key={i} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Store photo ${i + 1}`}
                  className="h-24 w-24 rounded-xl object-cover"
                />

                <button
                  type="button"
                  onClick={() =>
                    setBusiness((b) =>
                      b
                        ? {
                            ...b,
                            store_images: b.store_images.filter(
                              (_, j) => j !== i
                            ),
                          }
                        : b
                    )
                  }
                  className="absolute -right-1.5 -top-1.5 rounded-full bg-error p-1 text-white"
                  aria-label={`Remove photo ${i + 1}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}

            <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border text-text-muted hover:border-brand-primary hover:text-brand-primary">
              <Upload className="h-5 w-5" aria-hidden="true" />
              <span className="text-[10px]">Add photo</span>

              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) uploadStoreImage(f)
                }}
              />
            </label>
          </div>
        </div>

        {/* Notification preferences */}
        <div className="card space-y-5 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-brand-primary/10 p-3">
              <Bell className="h-5 w-5 text-brand-primary" />
            </div>

            <div>
              <h2 className="heading-4">Notification preferences</h2>

              <p className="body-sm mt-1">
                Manage how you receive alerts when customers send new product
                requests.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Volume2 className="mt-1 h-5 w-5 shrink-0 text-brand-primary" />

              <div>
                <p className="font-semibold text-text-primary">
                  New request sound
                </p>

                <p className="mt-1 text-sm text-text-secondary">
                  Play an audio alert whenever a new customer request arrives.
                </p>

                <div className="mt-2 flex items-center gap-2 text-sm">
                  {soundActive ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-success" />
                      <span className="font-medium text-success">
                        Sound is active
                      </span>
                    </>
                  ) : soundPreference ? (
                    <span className="text-text-muted">
                      Preference saved. Activation may be needed after refreshing.
                    </span>
                  ) : (
                    <span className="text-text-muted">
                      Sound notifications are currently disabled.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <Button
              type="button"
              onClick={handleActivateSound}
              size="lg"
            >
              {soundActive
                ? 'Sound enabled ✓'
                : soundPreference
                  ? 'Activate sound'
                  : 'Enable sound'}
            </Button>
          </div>

          <p className="text-xs text-text-muted">
            Your browser may require you to activate sound again after
            refreshing the page.
          </p>
        </div>

        {/* Save profile */}
        <div className="flex justify-end">
          <Button
            type="submit"
            isLoading={saving}
            leftIcon={<Save className="h-4 w-4" />}
            size="lg"
          >
            Save business profile
          </Button>
        </div>
      </form>
    </div>
  )
}