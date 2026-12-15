import type { Metadata } from 'next'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { HowItWorksSection, FinalCTA } from '@/components/marketing/sections'
import { Button } from '@/components/ui/button'
import { Store, Bell, MessageSquare, IndianRupee, TrendingUp, ShieldCheck } from 'lucide-react'

export const metadata: Metadata = {
  title: 'For Sellers | NearStock',
  description: 'Register your shop on NearStock and receive product enquiries from nearby customers. Free during our Greater Noida launch phase.',
}

const benefits = [
  { icon: Bell, title: 'Qualified, relevant enquiries', text: 'You only receive requests for product categories you deal in, within your service area. No spam, no noise.' },
  { icon: MessageSquare, title: 'Respond in under a minute', text: 'One tap confirms availability with your price and quantity. Or suggest an alternative you stock.' },
  { icon: IndianRupee, title: 'Zero commission', text: 'Customers contact you directly. NearStock takes no cut of your sale — ever.' },
  { icon: TrendingUp, title: 'New customers nearby', text: 'Reach buyers actively searching for what you stock, right in your neighbourhood.' },
  { icon: ShieldCheck, title: 'Verified marketplace', text: 'Every buyer request is tracked. Build your reputation with a verified business profile.' },
  { icon: Store, title: 'Your digital shopfront', text: 'A public profile with your timings, location, photos and contact — free.' },
]

export default function ForSellersPage() {
  return (
    <MainLayout>
      {/* Hero */}
      <section className="container-main section text-center">
        <div className="mx-auto max-w-3xl">
          <span className="badge-primary mb-6">For shop owners</span>
          <h1 className="heading-1 text-balance">
            Get customers who are already looking for your products.
          </h1>
          <p className="body-lg mx-auto mt-6 max-w-2xl">
            When a customer nearby needs something you stock, NearStock tells
            you instantly. Respond with availability — and they walk into your
            shop, not your competitor's.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/register?type=seller">
              <Button size="lg">Register Your Shop — Free</Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline">Seller Login</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="section-sm bg-sand-50">
        <div className="container-main">
          <div className="mb-12 text-center">
            <h2 className="heading-2">Why shops join NearStock</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map((b) => (
              <div key={b.title} className="card p-6">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                  <b.icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-text-primary mb-2">{b.title}</h3>
                <p className="body-sm">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <HowItWorksSection />

      {/* Honest note */}
      <section className="section-sm">
        <div className="container-main max-w-3xl">
          <div className="card p-8">
            <h2 className="heading-3 mb-4">What to expect at launch</h2>
            <p className="body">
              NearStock is starting small and honest: a 30-day pilot in Greater
              Noida with hardware &amp; plumbing shops. We won't promise you a
              flood of enquiries on day one — we'll grow request volume with you
              as buyers discover the platform. During the pilot, registration
              and all seller features are completely free.
            </p>
          </div>
        </div>
      </section>

      <FinalCTA />
    </MainLayout>
  )
}