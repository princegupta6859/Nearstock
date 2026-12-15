'use client'

import * as React from 'react'
import Link from 'next/link'
import { MailCheck } from 'lucide-react'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/use-auth'
import { toast } from '@/components/ui/toast'

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth()
  const [email, setEmail] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [sent, setSent] = React.useState(false)
  const [error, setError] = React.useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Enter a valid email address')
      return
    }
    setError('')
    setLoading(true)
    const { error: err } = await resetPassword(email)
    setLoading(false)
    if (err) {
      setError(err.message)
      toast.error('Could not send reset email', { description: err.message })
      return
    }
    setSent(true)
  }

  return (
    <MainLayout>
      <section className="container-main flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
        <div className="card w-full max-w-md p-8">
          {sent ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-success-light text-success">
                <MailCheck className="h-7 w-7" aria-hidden="true" />
              </div>
              <h1 className="heading-4 mb-2">Check your email</h1>
              <p className="body-sm mb-6">
                We've sent a password reset link to <strong>{email}</strong>.
                The link expires in one hour.
              </p>
              <Link href="/login">
                <Button variant="secondary" className="w-full">Back to login</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8 text-center">
                <h1 className="heading-3">Reset your password</h1>
                <p className="body-sm mt-2">
                  Enter your email and we'll send you a reset link.
                </p>
              </div>
              {error && (
                <div className="mb-6 rounded-lg bg-error-light p-3 text-sm text-error" role="alert">
                  {error}
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <Input
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={error}
                  placeholder="you@example.com"
                  required
                />
                <Button type="submit" className="w-full" isLoading={loading}>
                  Send reset link
                </Button>
              </form>
              <p className="body-sm mt-6 text-center">
                Remembered it? <Link href="/login" className="link">Back to login</Link>
              </p>
            </>
          )}
        </div>
      </section>
    </MainLayout>
  )
}