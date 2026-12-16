
'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Check,
  Clock3,
  Crown,
  Loader2,
  ShieldCheck,
  Sparkles,
  CalendarDays,
  XCircle,
  RefreshCw,
} from 'lucide-react'

type Subscription = {
  status: string
  billing_cycle: string | null
  is_demo: boolean
  trial_ends_at: string | null
  current_period_end: string | null
  cancel_at_period_end: boolean
}

type SubscriptionData = {
  business: {
    business_name: string
    verification_status: string
  }
  subscription: Subscription | null
  pricing: {
    monthly: number
    yearly: number
    currency: string
  }
}

const features = [
  'Receive matching buyer requests',
  'Send offers to interested buyers',
  'Showcase your business and products',
  'Connect directly with local customers',
  'Access seller analytics',
  'Manage incoming requests in one place',
]

export default function SellerSubscriptionPage() {
  const router = useRouter()

  const [data, setData] = useState<SubscriptionData | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [selectedCycle, setSelectedCycle] =
    useState<'monthly' | 'yearly'>('yearly')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadSubscription = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/seller/subscription')
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to load subscription.')
      }

      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSubscription()
  }, [loadSubscription])

  async function subscriptionAction(action: string) {
    setActionLoading(true)
    setError('')
    setMessage('')

    try {
      const response = await fetch('/api/seller/subscription', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to update subscription.')
      }

      setMessage(result.message)
      await loadSubscription()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setActionLoading(false)
    }
  }

  const subscription = data?.subscription

  const trialEnd = subscription?.trial_ends_at
    ? new Date(subscription.trial_ends_at)
    : null

  const paidEnd = subscription?.current_period_end
    ? new Date(subscription.current_period_end)
    : null

  const isTrialActive =
    subscription?.status === 'trialing' &&
    !!trialEnd &&
    trialEnd.getTime() > Date.now()

  const isSubscriptionActive =
    ['active', 'demo_active'].includes(subscription?.status || '') &&
    !!paidEnd &&
    paidEnd.getTime() > Date.now()

  const daysRemaining = trialEnd
    ? Math.max(0, Math.ceil((trialEnd.getTime() - Date.now()) / 86400000))
    : 0

  const monthlyPrice = data?.pricing.monthly ?? 499
  const yearlyPrice = data?.pricing.yearly ?? 4990

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-12">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
          <Sparkles className="h-4 w-4" />
          NEARSTOCK PRO
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          Subscription & Billing
        </h1>
        <p className="mt-2 text-text-secondary">
          Manage your seller access and grow your business with NearStock.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-text-muted">Business account</p>
            <h2 className="mt-1 text-xl font-semibold text-text-primary">
              {data?.business.business_name || 'Your business'}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Approval status: {data?.business.verification_status || 'Unknown'}
            </p>
          </div>

          <div className="rounded-xl bg-card px-5 py-4 sm:min-w-52">
            <p className="text-xs font-medium uppercase tracking-wide text-text-muted">
              Current access
            </p>
            <p className="mt-1 text-lg font-bold text-text-primary">
              {isTrialActive
                ? 'Free trial'
                : isSubscriptionActive
                  ? 'NearStock Pro'
                  : 'No active access'}
            </p>
            <p className="mt-1 text-sm text-text-muted">
              {isTrialActive
                ? `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining`
                : isSubscriptionActive && paidEnd
                  ? `Valid until ${paidEnd.toLocaleDateString('en-IN')}`
                  : 'Choose a plan to continue'}
            </p>
          </div>
        </div>

        {isTrialActive && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center gap-2 font-semibold text-amber-900">
              <Clock3 className="h-5 w-5" />
              Your 14-day free trial is active
            </div>
            <p className="mt-1 text-sm text-amber-800">
              Your trial ends on {trialEnd?.toLocaleDateString('en-IN')}.
              Subscribe before it ends to continue receiving new buyer requests.
            </p>
          </div>
        )}

        {isSubscriptionActive && subscription?.is_demo && (
          <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
            <strong>Demo subscription:</strong> This is a simulated subscription.
            No real payment has been collected.
          </div>
        )}

        {isSubscriptionActive && subscription?.cancel_at_period_end && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center gap-2 font-semibold text-amber-900">
              <CalendarDays className="h-5 w-5" />
              Cancellation scheduled
            </div>
            <p className="mt-1 text-sm text-amber-800">
              Your access remains active until{' '}
              {paidEnd?.toLocaleDateString('en-IN')}.
            </p>
            <button
              type="button"
              onClick={() => subscriptionAction('resume_subscription')}
              disabled={actionLoading}
              className="mt-4 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
            >
              Resume Subscription
            </button>
          </div>
        )}

        {!isTrialActive && !isSubscriptionActive && (
          <div className="mt-6 rounded-xl border border-border bg-card p-4 text-sm text-text-secondary">
            Your subscription does not currently provide seller access.
            Your business profile and saved data remain in your account.
          </div>
        )}

        {isSubscriptionActive && !subscription?.cancel_at_period_end && (
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                const nextCycle =
                  subscription?.billing_cycle === 'monthly' ? 'yearly' : 'monthly'
                router.push(`/seller/subscription/checkout?cycle=${nextCycle}&mode=change`)
              }}
              className="rounded-xl border border-emerald-600 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Change Plan
            </button>

            <button
              type="button"
              onClick={() => {
                if (window.confirm('Schedule cancellation at the end of your current period?')) {
                  subscriptionAction('cancel_subscription')
                }
              }}
              disabled={actionLoading}
              className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              Cancel Subscription
            </button>
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="h-full rounded-2xl bg-brown-900 p-7 text-white">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Crown className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-2xl font-bold">NearStock Pro</h2>
            <p className="mt-2 text-sm leading-6 text-sand-300">
              Everything your business needs to connect with nearby buyers and
              manage product enquiries.
            </p>

            <div className="mt-7 space-y-4">
              {features.map((feature) => (
                <div key={feature} className="flex items-start gap-3 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span className="text-sand-200">{feature}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex items-center gap-2 border-t border-white/10 pt-5 text-sm text-sand-300">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              Your business data stays saved if access expires.
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-7 shadow-sm lg:col-span-3">
          <h2 className="text-xl font-bold text-text-primary">
            {isSubscriptionActive ? 'Explore billing options' : 'Choose your plan'}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            One plan. Choose the billing period that works for you.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSelectedCycle('monthly')}
              className={`rounded-xl border p-5 text-left transition ${
                selectedCycle === 'monthly'
                  ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                  : 'border-border hover:border-brand-primary'
              }`}
            >
              <p className="font-semibold text-text-primary">Monthly</p>
              <p className="mt-3 text-3xl font-bold text-text-primary">
                ₹{monthlyPrice.toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-sm text-text-muted">per month</p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCycle('yearly')}
              className={`relative rounded-xl border p-5 text-left transition ${
                selectedCycle === 'yearly'
                  ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                  : 'border-border hover:border-brand-primary'
              }`}
            >
              <span className="absolute right-3 top-3 rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">
                Save ₹998
              </span>
              <p className="font-semibold text-text-primary">Yearly</p>
              <p className="mt-3 text-3xl font-bold text-text-primary">
                ₹{yearlyPrice.toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-sm text-text-muted">per year</p>
            </button>
          </div>

          <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-900">
              Demonstration checkout
            </p>
            <p className="mt-1 text-sm leading-5 text-blue-800">
              The checkout is simulated for demonstration. No real payment
              will be processed and no payment details will be collected.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              router.push(`/seller/subscription/checkout?cycle=${selectedCycle}`)
            }
            disabled={data?.business.verification_status !== 'approved'}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Continue to Checkout
          </button>

          {data?.business.verification_status !== 'approved' && (
            <p className="mt-3 text-center text-xs text-amber-700">
              Your business must be approved before subscription activation.
            </p>
          )}

          <p className="mt-4 text-center text-xs text-text-muted">
            Displayed prices are proposed plan prices. No real payment is
            available in this demo.
          </p>
        </div>
      </section>
    </div>
  )
}
