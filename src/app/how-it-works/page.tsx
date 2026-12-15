import type { Metadata } from 'next'
import { MainLayout } from '@/components/layout/main-layout'
import { HowItWorksSection, FinalCTA } from '@/components/marketing/sections'

export const metadata: Metadata = {
  title: 'How It Works | NearStock',
  description: 'Learn how NearStock connects buyers with nearby sellers. Submit a product request, compare seller offers, and visit the right shop the first time.',
}

export default function HowItWorksPage() {
  return (
    <MainLayout>
      <div className="container-main pt-16 pb-8 text-center">
        <h1 className="heading-1">How NearStock works</h1>
        <p className="body-lg mx-auto mt-4 max-w-2xl">
          One simple flow for buyers, one for sellers. No carts, no checkout —
          just real answers from real shops near you.
        </p>
      </div>
      <HowItWorksSection />

      {/* Honest expectations */}
      <section className="section-sm">
        <div className="container-main max-w-3xl">
          <h2 className="heading-3 mb-6">What NearStock is — and isn't</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="card p-6">
              <h3 className="mb-3 text-lg font-semibold text-success">NearStock is</h3>
              <ul className="space-y-2 body-sm text-text-secondary" role="list">
                <li>• A way to check local availability before travelling</li>
                <li>• A direct line to nearby shop owners</li>
                <li>• A comparison of real, seller-confirmed offers</li>
                <li>• Free for buyers</li>
              </ul>
            </div>
            <div className="card p-6">
              <h3 className="mb-3 text-lg font-semibold text-brand-primary">NearStock isn't</h3>
              <ul className="space-y-2 body-sm text-text-secondary" role="list">
                <li>• An online store — there's no cart or checkout</li>
                <li>• A delivery service — you pick up from the shop</li>
                <li>• A reservation system — always confirm stock with the shop before visiting</li>
                <li>• A guarantee — availability reflects the seller's last confirmation</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <FinalCTA />
    </MainLayout>
  )
}