'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/use-auth'
import { toast } from '@/components/ui/toast'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { signIn } = useAuth()
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [errors, setErrors] = React.useState<{ email?: string; password?: string; general?: string }>({})

  const validate = () => {
    const errs: typeof errors = {}
    if (!email.trim()) errs.email = 'Email is required'
    else if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = 'Enter a valid email'
    if (!password) errs.password = 'Password is required'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    const { error } = await signIn(email, password)
    setLoading(false)

    if (error) {
      setErrors({ general: error.message })
      toast.error('Login failed', { description: error.message })
      return
    }

    toast.success('Welcome back!')

    // Fetch role and redirect
    const redirect = searchParams.get('redirect')
    if (redirect) {
      router.push(redirect)
      return
    }

    // Determine role from profile via API
    try {
      const res = await fetch('/api/auth/role')
      const data = await res.json()
      if (data.role === 'seller') router.push('/seller/dashboard')
      else if (data.role === 'admin') router.push('/admin/dashboard')
      else router.push('/buyer/dashboard')
    } catch {
      router.push('/buyer/dashboard')
    }
  }

  return (
    <div className="card w-full max-w-md p-8">
      <div className="mb-8 text-center">
        <h1 className="heading-3">Welcome back</h1>
        <p className="body-sm mt-2">Sign in to your NearStock account</p>
      </div>

      {errors.general && (
        <div className="mb-6 rounded-lg bg-error-light p-3 text-sm text-error" role="alert">
          {errors.general}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-[38px] text-text-muted hover:text-text-primary transition-colors"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-sm link">Forgot password?</Link>
        </div>

        <Button type="submit" className="w-full" isLoading={loading} leftIcon={<LogIn className="h-4 w-4" />}>
          Sign In
        </Button>
      </form>

      <p className="body-sm mt-6 text-center">
        New to NearStock?{' '}
        <Link href="/register" className="link">Create an account</Link>
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <MainLayout>
      <section className="container-main flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
        <React.Suspense fallback={<div className="skeleton h-96 w-full max-w-md rounded-card" />}>
          <LoginForm />
        </React.Suspense>
      </section>
    </MainLayout>
  )
}