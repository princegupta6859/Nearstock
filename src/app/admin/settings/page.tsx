'use client'

import * as React from 'react'
import { Save, Bell, MapPin, Clock3, BadgeCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import { toast } from '@/components/ui/toast'

interface AdminSetting {
  setting_key: string
  setting_value: unknown
  description: string | null
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = React.useState<AdminSetting[]>([])
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [radiusOptionsInput, setRadiusOptionsInput] = React.useState('[5, 10, 15, 25]')
const [radiusOptionsError, setRadiusOptionsError] = React.useState('')

  React.useEffect(() => {
  async function load() {
    const supabase = createClient()

    try {
      const { data, error } = await supabase
        .from('admin_settings')
        .select('*')

      if (error) throw error

      const defaults: AdminSetting[] = [
        {
          setting_key: 'request_expiry_minutes',
          setting_value: 30,
          description: 'Default request expiry duration in minutes.',
        },
        {
          setting_key: 'search_radius_options',
          setting_value: [5, 10, 15, 25],
          description: 'Available buyer search radius options.',
        },
        {
          setting_key: 'default_search_radius_km',
          setting_value: 10,
          description: 'Default search radius in kilometres.',
        },
        {
          setting_key: 'seller_auto_approval',
          setting_value: false,
          description: 'Automatically approve new seller registrations.',
        },
        {
          setting_key: 'notifications_enabled',
          setting_value: true,
          description: 'Enable platform-wide in-app notifications.',
        },
      ]

      const existingSettings = (data ?? []) as AdminSetting[]

      const mergedSettings = [
  ...defaults.map((defaultSetting) => {
    const existing = existingSettings.find(
      (setting) => setting.setting_key === defaultSetting.setting_key
    )

    return existing ?? defaultSetting
  }),

  ...existingSettings.filter(
    (setting) =>
      !defaults.some(
        (defaultSetting) =>
          defaultSetting.setting_key === setting.setting_key
      )
  ),
]

      setSettings(mergedSettings)

const radiusSetting = mergedSettings.find(
  (setting) => setting.setting_key === 'search_radius_options'
)

setRadiusOptionsInput(
  JSON.stringify(radiusSetting?.setting_value ?? [5, 10, 15, 25])
)
    } catch (err) {
      console.error('Failed to load admin settings:', err)
      toast.error('Could not load settings')
    } finally {
      setLoading(false)
    }
  }

  load()
}, [])

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()

  if (radiusOptionsError) {
    toast.error('Please fix the search radius options before saving.')
    return
  }

  setSaving(true)

  try {
    const supabase = createClient()

    const updates = settings.map((setting) => ({
      setting_key: setting.setting_key,
      setting_value: setting.setting_value,
      updated_at: new Date().toISOString(),
    }))

    if (updates.length === 0) {
      toast.error('No settings available to save')
      return
    }

    const { error } = await supabase
      .from('admin_settings')
      .upsert(updates, { onConflict: 'setting_key' })

    if (error) throw error

    toast.success('Settings saved successfully')
  } catch (err) {
    toast.error('Could not save settings', {
      description: err instanceof Error ? err.message : 'Please try again.',
    })
  } finally {
    setSaving(false)
  }
}

  const getDefault = (key: string) => {
    const defaults: Record<string, unknown> = {
      request_expiry_minutes: 30,
      search_radius_options: [5, 10, 15, 25],
      default_search_radius_km: 10,
      seller_auto_approval: false,
      notifications_enabled: true,
    }
    return defaults[key] ?? ''
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-24 w-full rounded-card" />)}
      </div>
    )
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div>
        <h1 className="heading-3">Platform settings</h1>
        <p className="body-sm mt-1">Configure NearStock platform behavior.</p>
      </div>

      {/* Request settings */}
      <div className="card space-y-5 p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <Clock3 className="h-5 w-5 text-brand-primary" />
          <h2 className="heading-4">Request settings</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Input
              label="Default request expiry (minutes)"
              name="request_expiry_minutes"
              type="number"
              min="5"
              max="240"
              value={String(settings.find((s) => s.setting_key === 'request_expiry_minutes')?.setting_value ?? 30)}
              onChange={(e) => {
                const idx = settings.findIndex((s) => s.setting_key === 'request_expiry_minutes')
                setSettings((prev) => prev.map((s, i) => i === idx ? { ...s, setting_value: Number(e.target.value) } : s))
              }}
            />
          </div>
          <div>
            <Input
              label="Default search radius (km)"
              name="default_search_radius_km"
              type="number"
              min="1"
              max="50"
              value={String(settings.find((s) => s.setting_key === 'default_search_radius_km')?.setting_value ?? 10)}
              onChange={(e) => {
                const idx = settings.findIndex((s) => s.setting_key === 'default_search_radius_km')
                setSettings((prev) => prev.map((s, i) => i === idx ? { ...s, setting_value: Number(e.target.value) } : s))
              }}
            />
          </div>
        </div>

        <div>
          <span className="label">Available search radius options (km)</span>
          <p className="body-sm mt-1">
            <strong>Current:</strong> {JSON.stringify(settings.find((s) => s.setting_key === 'search_radius_options')?.setting_value ?? [5, 10, 15, 25])}
          </p>
          <Input
  name="search_radius_options"
  placeholder="JSON array, e.g. [5, 10, 15, 25]"
  value={radiusOptionsInput}
  onChange={(e) => {
    const input = e.target.value
    setRadiusOptionsInput(input)

    try {
      const parsed = JSON.parse(input)

      if (
        !Array.isArray(parsed) ||
        parsed.length === 0 ||
        !parsed.every(
          (value) =>
            typeof value === 'number' &&
            Number.isFinite(value) &&
            value >= 1 &&
            value <= 50
        ) ||
        new Set(parsed).size !== parsed.length
      ) {
        setRadiusOptionsError(
          'Enter a non-empty array of unique numbers between 1 and 50.'
        )
        return
      }

      setRadiusOptionsError('')

      setSettings((prev) =>
        prev.map((setting) =>
          setting.setting_key === 'search_radius_options'
            ? { ...setting, setting_value: parsed }
            : setting
        )
      )
    } catch {
      setRadiusOptionsError('Enter a valid JSON array, e.g. [5, 10, 15, 25].')
    }
  }}
/>

{radiusOptionsError && (
  <p className="mt-1 text-sm text-red-600">{radiusOptionsError}</p>
)}
          <p className="caption mt-1">Use 25 for "City-wide". Must be a valid JSON array of numbers.</p>
        </div>
      </div>

      {/* Seller settings */}
      <div className="card space-y-5 p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <BadgeCheck className="h-5 w-5 text-brand-primary" />
          <h2 className="heading-4">Seller settings</h2>
        </div>

        <div className="flex items-center gap-3">
          <input
  type="checkbox"
  id="seller_auto_approval"
  name="seller_auto_approval"
  checked={
    settings.find((s) => s.setting_key === 'seller_auto_approval')
      ?.setting_value === true
  }
  onChange={(e) => {
    const value = e.target.checked

    setSettings((prev) => {
      const exists = prev.some(
        (s) => s.setting_key === 'seller_auto_approval'
      )

      if (exists) {
        return prev.map((s) =>
          s.setting_key === 'seller_auto_approval'
            ? { ...s, setting_value: value }
            : s
        )
      }

      return [
        ...prev,
        {
          setting_key: 'seller_auto_approval',
          setting_value: value,
          description: null,
        },
      ]
    })
  }}
  className="h-4 w-4 rounded border-border text-brand-primary focus:ring-brand-primary"
/>
          <label htmlFor="seller_auto_approval" className="text-sm font-medium text-text-primary">
            Auto-approve new seller registrations
          </label>
        </div>
        <p className="caption">When enabled, new seller accounts are approved automatically. Currently disabled for manual review.</p>
      </div>

      {/* Notifications */}
      <div className="card space-y-5 p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-brand-primary" />
          <h2 className="heading-4">Notifications</h2>
        </div>

        <div className="flex items-center gap-3">
          <input
  type="checkbox"
  id="notifications_enabled"
  name="notifications_enabled"
  checked={
    settings.find((s) => s.setting_key === 'notifications_enabled')
      ?.setting_value !== false
  }
  onChange={(e) => {
    const value = e.target.checked

    setSettings((prev) => {
      const exists = prev.some(
        (s) => s.setting_key === 'notifications_enabled'
      )

      if (exists) {
        return prev.map((s) =>
          s.setting_key === 'notifications_enabled'
            ? { ...s, setting_value: value }
            : s
        )
      }

      return [
        ...prev,
        {
          setting_key: 'notifications_enabled',
          setting_value: value,
          description: null,
        },
      ]
    })
  }}
  className="h-4 w-4 rounded border-border text-brand-primary focus:ring-brand-primary"
/>
          <label htmlFor="notifications_enabled" className="text-sm font-medium text-text-primary">
            Enable in-app notifications platform-wide
          </label>
        </div>
      </div>

      {/* Radius explanation */}
      <div className="card bg-sand-50 p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 h-5 w-5 text-brand-primary" />
          <div>
            <h3 className="font-semibold text-text-primary">How radius matching works</h3>
            <ul className="mt-2 space-y-1 body-sm text-text-secondary list-disc list-inside">
              <li>Buyers choose a search radius (5, 10, 15 km, or city-wide)</li>
              <li>Sellers define their service area radius</li>
              <li>A request reaches a seller if <strong>either</strong> the buyer's radius includes the seller <strong>or</strong> the seller's service area includes the request location</li>
              <li>Distances shown are approximate straight-line distances, not road distances</li>
              <li>Admin can change available radius options above</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
          Save all settings
        </Button>
      </div>
    </form>
  )
}