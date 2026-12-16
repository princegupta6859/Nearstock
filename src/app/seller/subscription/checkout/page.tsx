
'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  CheckCircle2,
  Crown,
  ShieldCheck,
  Loader2,
  ArrowLeft,
  Sparkles,
} from 'lucide-react'

type Cycle = 'monthly' | 'yearly'

type SubscriptionData = {
  business: {
    business_name: string
    verification_status: string
  }
  pricing: {
    monthly: number
    yearly: number
  }
}

function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const cycleParam = searchParams.get('cycle')
  const mode = searchParams.get('mode')

  const cycle: Cycle = cycleParam === 'monthly' ? 'monthly' : 'yearly'
  const isChangingPlan = mode === 'change'
  const price = cycle === 'monthly' ? 499 : 4990

  const [data, setData] = useState<SubscriptionData | null>(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadDetails() {
      try {
        const response = await fetch('/api/seller/subscription')
        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || 'Unable to load checkout details.')
        }

        setData(result)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong.')
      } finally {
        setLoading(false)
      }
    }

    loadDetails()
  }, [])

  async function confirmCheckout() {
    setProcessing(true)
    setError('')

    try {
      const response = await fetch('/api/seller/subscription', {
        method: isChangingPlan ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isChangingPlan
            ? { action: 'change_plan', billing_cycle: cycle }
            : { billing_cycle: cycle }
        ),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to complete checkout.')
      }

      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setProcessing(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    )
  }

  if (success) {
    return (
      <div className="relative flex min-h-[75vh] items-center justify-center overflow-hidden px-4">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {Array.from({ length: 36 }).map((_, index) => (
            <span
  key={index}
  className="checkout-confetti absolute -top-5 h-3 w-2 rounded-sm"
  style={{
    left: `${(index * 17 + 3) % 100}%`,
    backgroundColor: [
      '#10b981',
      '#f59e0b',
      '#3b82f6',
      '#ec4899',
      '#8b5cf6',
    ][index % 5],
    animationDelay: `${(index % 12) * 0.12}s`,
    animationDuration: `${2 + (index % 4) * 0.4}s`,
  }}
/>
          ))}
        </div>

        <div className="relative z-10 w-full max-w-lg rounded-3xl border border-border bg-card p-8 text-center shadow-xl sm:p-12">
          <div className="mx-auto flex h-24 w-24 animate-bounce items-center justify-center rounded-full bg-emerald-100">
            <CheckCircle2 className="h-16 w-16 text-emerald-600" />
          </div>

          <p className="mt-7 text-sm font-bold tracking-[0.2em] text-emerald-700">
            SUCCESS
          </p>

          <h1 className="mt-3 text-3xl font-bold text-text-primary">
            {isChangingPlan ? 'Plan Updated!' : 'Welcome to NearStock Pro!'}
          </h1>

          <p className="mt-3 leading-7 text-text-secondary">
            {isChangingPlan
              ? 'Your NearStock Pro billing plan has been updated successfully.'
              : 'Your NearStock Pro demo subscription has been activated successfully.'}
          </p>

          <div className="mt-7 rounded-2xl bg-card p-5 text-left">
            <div className="flex justify-between py-2 text-sm">
              <span className="text-text-muted">Plan</span>
              <strong className="text-text-primary">NearStock Pro</strong>
            </div>
            <div className="flex justify-between py-2 text-sm">
              <span className="text-text-muted">Billing</span>
              <strong className="capitalize text-text-primary">{cycle}</strong>
            </div>
            <div className="flex justify-between py-2 text-sm">
              <span className="text-text-muted">Demo amount</span>
              <strong className="text-text-primary">₹{price.toLocaleString('en-IN')}</strong>
            </div>
          </div>

          <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-xs leading-5 text-emerald-800">
            Demonstration only. No money was charged and no real payment was processed.
          </p>

          <button
            type="button"
            onClick={() => router.push('/seller/subscription')}
            className="mt-7 w-full rounded-xl bg-emerald-600 px-5 py-3.5 font-semibold text-white transition hover:bg-emerald-700"
          >
            Go to My Subscription
          </button>
        </div>

        <style jsx>{`
  .checkout-confetti {
    animation-name: confetti-fall;
    animation-timing-function: linear;
    animation-iteration-count: 1;
    animation-fill-mode: forwards;
  }

  @keyframes confetti-fall {
    0% {
      transform: translateY(-10px) rotate(0deg);
      opacity: 1;
    }
    100% {
      transform: translateY(100vh) rotate(900deg);
      opacity: 0;
    }
  }
`}</style>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 pb-12">
      <button
        type="button"
        onClick={() => router.push('/seller/subscription')}
        className="flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-brand-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Subscription
      </button>

      <div>
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
          <Sparkles className="h-4 w-4" />
          NEARSTOCK PRO
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">
          {isChangingPlan ? 'Change Your Plan' : 'Checkout'}
        </h1>
        <p className="mt-2 text-text-secondary">
          Review your subscription details before confirming.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-border bg-card p-7 shadow-sm lg:col-span-3">
          <h2 className="text-xl font-bold text-text-primary">Order Summary</h2>

          <div className="mt-6 flex items-center gap-4 rounded-xl bg-brown-900 p-5 text-white">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Crown className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold">NearStock Pro</h3>
              <p className="text-sm text-sand-300">Seller subscription</p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div className="flex justify-between gap-4 text-sm">
              <span className="text-text-muted">Business</span>
              <strong className="text-right text-text-primary">
                {data?.business.business_name || 'Your business'}
              </strong>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Billing period</span>
              <strong className="capitalize text-text-primary">{cycle}</strong>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Subscription type</span>
              <strong className="text-text-primary">Demo activation</strong>
            </div>

            <div className="border-t border-border pt-5">
              <div className="flex justify-between text-base">
                <span className="font-semibold text-text-secondary">
                  Displayed plan price
                </span>
                <strong className="text-2xl text-text-primary">
                  ₹{price.toLocaleString('en-IN')}
                </strong>
              </div>
              <p className="mt-1 text-right text-xs text-text-muted">
                Per {cycle === 'monthly' ? 'month' : 'year'}
              </p>
            </div>
          </div>

          <div className="mt-7 rounded-xl border border-blue-200 bg-blue-50 p-4">
            <div className="flex items-center gap-2 font-semibold text-blue-900">
              <ShieldCheck className="h-5 w-5" />
              Safe demo checkout
            </div>
            <p className="mt-2 text-sm leading-6 text-blue-800">
              This is a simulated checkout for your NearStock demonstration.
              No actual payment will be taken. You do not need to enter card,
              UPI, or bank details.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-7 shadow-sm lg:col-span-2">
          <h2 className="text-xl font-bold text-text-primary">Confirm Plan</h2>

          <div className="mt-6 rounded-xl bg-emerald-50 p-4">
            <p className="text-sm text-emerald-800">Selected plan</p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">
              NearStock Pro
            </p>
            <p className="mt-2 text-sm capitalize text-emerald-800">
              {cycle} billing
            </p>
          </div>

          <div className="mt-6 space-y-3 text-sm text-text-secondary">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Access to matching buyer requests
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Seller offer management
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Seller analytics
            </p>
          </div>

          <button
            type="button"
            onClick={confirmCheckout}
            disabled={
              processing ||
              data?.business.verification_status !== 'approved'
            }
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Confirming...
              </>
            ) : (
              'Confirm Demo Subscription'
            )}
          </button>

          {data?.business.verification_status !== 'approved' && (
            <p className="mt-3 text-center text-xs text-amber-700">
              Your business must be approved first.
            </p>
          )}

          <p className="mt-4 text-center text-xs text-text-muted">
            No real payment. No payment details required.
          </p>
        </section>
      </div>
    </div>
  )
}

export default function SubscriptionCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  )
}
