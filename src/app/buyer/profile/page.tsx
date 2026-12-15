'use client'

import * as React from 'react'
import { Save, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchMyProfile, updateMyProfile } from '@/lib/api'
import { useAuth } from '@/hooks/use-auth'
import { toast } from '@/components/ui/toast'
import type { Profile } from '@/lib/types'

export default function BuyerProfilePage() {
  const { updatePassword } = useAuth()
  const [profile, setProfile] = React.useState<Profile | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [changingPassword, setChangingPassword] = React.useState(false)
  const [passwordData, setPasswordData] = React.useState({ password: '', confirm: '' })
  const [showPassword, setShowPassword] = React.useState(false)

  React.useEffect(() => {
    fetchMyProfile()
      .then(setProfile)
      .catch(() => toast.error('Could not load profile'))
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setSaving(true)
    try {
      await updateMyProfile({
        full_name: profile.full_name,
        phone: profile.phone,
        preferred_location: profile.preferred_location,
      })
      toast.success('Profile updated')
    } catch (err) {
      toast.error('Could not update profile', {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (passwordData.password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    if (passwordData.password !== passwordData.confirm) {
      toast.error('Passwords do not match')
      return
    }
    setChangingPassword(true)
    const { error } = await updatePassword(passwordData.password)
    setChangingPassword(false)
    if (error) {
      toast.error('Could not change password', { description: error.message })
    } else {
      toast.success('Password updated')
      setPasswordData({ password: '', confirm: '' })
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full rounded-card" />
      </div>
    )
  }

  if (!profile) {
    return <div className="card p-10 text-center body-sm">Could not load your profile.</div>
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="heading-3">My profile</h1>
        <p className="body-sm mt-1">Manage your account details.</p>
      </div>

      <form onSubmit={handleSave} className="card space-y-5 p-6 sm:p-8">
        <h2 className="heading-4">Account details</h2>
        <Input
          label="Full name"
          value={profile.full_name}
          onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
          required
        />
        <Input
          label="Email"
          type="email"
          value={profile.email}
          disabled
          hint="Email cannot be changed. Contact support if needed."
        />
        <Input
          label="Phone number"
          type="tel"
          value={profile.phone || ''}
          onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
          placeholder="+91 98765 43210"
        />
        <Input
          label="Preferred location"
          value={profile.preferred_location || ''}
          onChange={(e) => setProfile({ ...profile, preferred_location: e.target.value })}
          placeholder="e.g. Greater Noida"
        />
        <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
          Save changes
        </Button>
      </form>

      <form onSubmit={handlePasswordChange} className="card space-y-5 p-6 sm:p-8">
        <h2 className="heading-4">Change password</h2>
        <div className="relative">
          <Input
            label="New password"
            type={showPassword ? 'text' : 'password'}
            value={passwordData.password}
            onChange={(e) => setPasswordData((d) => ({ ...d, password: e.target.value }))}
            placeholder="Min. 8 characters"
            autoComplete="new-password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-[38px] text-text-muted hover:text-text-primary"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <Input
          label="Confirm new password"
          type={showPassword ? 'text' : 'password'}
          value={passwordData.confirm}
          onChange={(e) => setPasswordData((d) => ({ ...d, confirm: e.target.value }))}
          autoComplete="new-password"
          required
        />
        <Button type="submit" variant="secondary" isLoading={changingPassword}>
          Update password
        </Button>
      </form>
    </div>
  )
}