'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, UserPlus, Store, ShoppingBag, MapPin, Trash2 } from 'lucide-react'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/use-auth'
import { toast } from '@/components/ui/toast'

type Role = 'buyer' | 'seller'

interface BuyerForm {
  fullName: string
  email: string
  phone: string
  password: string
  confirmPassword: string
  city: string
}

interface SellerForm {
  ownerName: string
  businessName: string
  email: string
  phone: string
  password: string
  confirmPassword: string
  address: string
  city: string
  categories: string[]
  description: string
}

const categoryOptions = [
  { id: 'hardware-plumbing', label: 'Hardware & Plumbing' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'automobile-parts', label: 'Automobile Parts' },
  { id: 'industrial-supplies', label: 'Industrial Supplies' },
  { id: 'tools-machinery', label: 'Tools & Machinery' },
  { id: 'construction-materials', label: 'Construction Materials' },
]

function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { signUp } = useAuth()
  const [role, setRole] = React.useState<Role>(
    searchParams.get('type') === 'seller' ? 'seller' : 'buyer'
  )
  const [loading, setLoading] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [showPassword, setShowPassword] = React.useState(false)

  const [buyer, setBuyer] = React.useState<BuyerForm>({
    fullName: '', email: '', phone: '', password: '', confirmPassword: '', city: 'Greater Noida',
  })
  const [seller, setSeller] = React.useState<SellerForm>({
    ownerName: '', businessName: '', email: '', phone: '', password: '', confirmPassword: '',
    address: '', city: 'Greater Noida', categories: [], description: '',
  })

  const setBuyerField = (field: keyof BuyerForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setBuyer((f) => ({ ...f, [field]: e.target.value }))
  const setSellerField = (field: keyof SellerForm) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => setSeller((f) => ({ ...f, [field]: e.target.value }))

  const toggleCategory = (id: string) => {
    setSeller((f) => ({
      ...f,
      categories: f.categories.includes(id)
        ? f.categories.filter((c) => c !== id)
        : [...f.categories, id],
    }))
  }

  const validate = () => {
    const errs: Record<string, string> = {}
    const form = role === 'buyer' ? buyer : seller

    if (role === 'buyer' && !buyer.fullName.trim()) errs.fullName = 'Full name is required'
    if (role === 'seller' && !seller.ownerName.trim()) errs.ownerName = "Owner's name is required"
    if (role === 'seller' && !seller.businessName.trim()) errs.businessName = 'Business name is required'
    if (role === 'seller' && !seller.address.trim()) errs.address = 'Business address is required'
    if (role === 'seller' && seller.categories.length === 0) errs.categories = 'Select at least one product category'

    if (!form.email.trim()) errs.email = 'Email is required'
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email'

    if (!form.phone.trim()) errs.phone = 'Phone number is required'
    else if (!/^[+]?[\d\s-]{10,15}$/.test(form.phone)) errs.phone = 'Enter a valid phone number'

    if (!form.password) errs.password = 'Password is required'
    else if (form.password.length < 8) errs.password = 'Password must be at least 8 characters'

    if (form.confirmPassword !== form.password) errs.confirmPassword = 'Passwords do not match'

    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)

    const metadata =
      role === 'buyer'
        ? {
            full_name: buyer.fullName,
            phone: buyer.phone,
            role: 'buyer',
            preferred_location: buyer.city,
          }
        : {
            full_name: seller.ownerName,
            phone: seller.phone,
            role: 'seller',
            preferred_location: seller.city,
            business_name: seller.businessName,
            business_address: seller.address,
            business_categories: seller.categories,
            business_description: seller.description,
          }

    const email = role === 'buyer' ? buyer.email : seller.email
    const password = role === 'buyer' ? buyer.password : seller.password

    const { error } = await signUp(email, password, metadata)
    setLoading(false)

    if (error) {
      setErrors({ general: error.message })
      toast.error('Registration failed', { description: error.message })
      return
    }

    if (role === 'seller') {
      toast.success('Registration submitted!', {
        description: 'Your seller account is pending verification. Complete your business profile to continue.',
      })
      router.push('/seller/business-profile')
    } else {
      toast.success('Welcome to NearStock!')
      router.push('/buyer/dashboard')
    }
    router.refresh()
  }

  return (
    <div className="card w-full max-w-2xl p-8">
      <div className="mb-8 text-center">
        <h1 className="heading-3">Create your account</h1>
        <p className="body-sm mt-2">Join NearStock — free for buyers and sellers</p>
      </div>

      {/* Role toggle */}
      <div className="mb-8 grid grid-cols-2 gap-3" role="tablist" aria-label="Account type">
        {([
          { value: 'buyer', label: "I'm a Buyer", icon: ShoppingBag, desc: 'Find products nearby' },
          { value: 'seller', label: "I'm a Seller", icon: Store, desc: 'List my shop' },
        ] as const).map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={role === option.value}
            onClick={() => setRole(option.value)}
            className={cn(
              'flex items-center gap-3 rounded-card border-2 p-4 text-left transition-all duration-fast',
              role === option.value
                ? 'border-brand-primary bg-brand-primary/5 shadow-btn'
                : 'border-border bg-card hover:border-sand-300'
            )}
          >
            <div className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors',
              role === option.value ? 'bg-brand-primary text-white' : 'bg-sand-200 text-text-muted'
            )}>
              <option.icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary">{option.label}</p>
              <p className="text-xs text-text-muted">{option.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {errors.general && (
        <div className="mb-6 rounded-lg bg-error-light p-3 text-sm text-error" role="alert">
          {errors.general}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <AnimatePresence mode="wait">
          {role === 'buyer' ? (
            <motion.div
              key="buyer"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <Input label="Full name" value={buyer.fullName} onChange={setBuyerField('fullName')} error={errors.fullName} placeholder="Your name" required />
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="Email" type="email" value={buyer.email} onChange={setBuyerField('email')} error={errors.email} placeholder="you@example.com" required />
                <Input label="Phone number" type="tel" value={buyer.phone} onChange={setBuyerField('phone')} error={errors.phone} placeholder="+91 98765 43210" required />
              </div>
              <Input label="City or preferred location" value={buyer.city} onChange={setBuyerField('city')} placeholder="Greater Noida" />
            </motion.div>
          ) : (
            <motion.div
              key="seller"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="Owner's name" value={seller.ownerName} onChange={setSellerField('ownerName')} error={errors.ownerName} placeholder="Your name" required />
                <Input label="Business name" value={seller.businessName} onChange={setSellerField('businessName')} error={errors.businessName} placeholder="e.g. Sharma Hardware Store" required />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="Email" type="email" value={seller.email} onChange={setSellerField('email')} error={errors.email} placeholder="you@example.com" required />
                <Input label="Phone number" type="tel" value={seller.phone} onChange={setSellerField('phone')} error={errors.phone} placeholder="+91 98765 43210" required />
              </div>
              <Input label="Business address" value={seller.address} onChange={setSellerField('address')} error={errors.address} placeholder="Shop no., street, sector, city" required />
              <div>
                <span className="label">Product categories you deal in</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {categoryOptions.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      aria-pressed={seller.categories.includes(cat.id)}
                      className={cn(
                        'rounded-full border px-4 py-1.5 text-sm font-medium transition-all duration-fast',
                        seller.categories.includes(cat.id)
                          ? 'border-brand-primary bg-brand-primary text-white'
                          : 'border-border bg-card text-text-secondary hover:border-brand-primary/50'
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                {errors.categories && <p className="mt-1.5 text-sm text-error" role="alert">{errors.categories}</p>}
              </div>
              <Textarea label="Business description (optional)" value={seller.description} onChange={setSellerField('description')} placeholder="Tell customers what your shop specialises in..." rows={3} />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={role === 'buyer' ? buyer.password : seller.password}
              onChange={role === 'buyer' ? setBuyerField('password') : setSellerField('password')}
              error={errors.password}
              placeholder="Min. 8 characters"
              autoComplete="new-password"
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
          <Input
            label="Confirm password"
            type={showPassword ? 'text' : 'password'}
            value={role === 'buyer' ? buyer.confirmPassword : seller.confirmPassword}
            onChange={role === 'buyer' ? setBuyerField('confirmPassword') : setSellerField('confirmPassword')}
            error={errors.confirmPassword}
            placeholder="Repeat password"
            autoComplete="new-password"
            required
          />
        </div>

        {role === 'seller' && (
          <div className="rounded-lg bg-warning-light p-3 text-sm text-warning">
            <strong>Note:</strong> seller accounts are reviewed before they can
            receive customer requests. You'll complete your business profile
            after registering.
          </div>
        )}

        <Button type="submit" className="w-full" isLoading={loading} leftIcon={<UserPlus className="h-4 w-4" />}>
          Create {role === 'buyer' ? 'Buyer' : 'Seller'} Account
        </Button>

        <p className="caption text-center">
          By creating an account, you agree to our{' '}
          <Link href="/terms" className="link">Terms</Link> and{' '}
          <Link href="/privacy" className="link">Privacy Policy</Link>.
        </p>
      </form>

      <p className="body-sm mt-6 text-center">
        Already have an account?{' '}
        <Link href="/login" className="link">Sign in</Link>
      </p>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <MainLayout>
      <section className="container-main flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
        <React.Suspense fallback={<div className="skeleton h-96 w-full max-w-2xl rounded-card" />}>
          <RegisterForm />
        </React.Suspense>
      </section>
    </MainLayout>
  )
}