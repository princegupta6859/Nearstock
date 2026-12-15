import type { Metadata } from 'next'
import { MainLayout } from '@/components/layout/main-layout'
import { FinalCTA } from '@/components/marketing/sections'
import { MapPin, Target, Eye, HeartHandshake } from 'lucide-react'

export const metadata: Metadata = {
  title: 'About Us | NearStock',
  description: 'NearStock is a hyperlocal product-discovery platform connecting customers with nearby local retailers, starting in Greater Noida.',
}

export default function AboutPage() {
  return (
    <MainLayout>
      <section className="container-main section text-center">
        <div className="mx-auto max-w-3xl">
          <span className="badge-primary mb-6">About NearStock</span>
          <h1 className="heading-1 text-balance">
            Helping local markets work the way they should.
          </h1>
          <p className="body-lg mx-auto mt-6">
            NearStock exists because finding one specific product in a city
            shouldn't take an afternoon of driving around. We connect people
            searching for products with the local shops that actually have
            them.
          </p>
        </div>
      </section>

      <section className="section-sm bg-sand-50">
        <div className="container-main">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="card p-8">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                <Target className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold mb-3">Our mission</h2>
              <p className="body-sm">
                Make local product availability visible and verifiable, so no
                one wastes a trip to a shop that doesn't have what they need.
              </p>
            </div>
            <div className="card p-8">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                <Eye className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold mb-3">Our approach</h2>
              <p className="body-sm">
                We are a discovery platform, not a marketplace. No carts, no
                checkout, no delivery — just honest answers from nearby shops,
                and direct contact between buyers and sellers.
              </p>
            </div>
            <div className="card p-8">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                <HeartHandshake className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold mb-3">Local first</h2>
              <p className="body-sm">
                Every request on NearStock goes to real shops in real
                neighbourhoods. We're starting in Greater Noida and growing
                neighbourhood by neighbourhood.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container-main max-w-3xl text-center">
          <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary">
            <MapPin className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="heading-3 mb-4">Where we're launching</h2>
          <p className="body-lg">
            Greater Noida, Uttar Pradesh — starting with hardware &amp; plumbing
            suppliers. Electrical, automobile, industrial, tools and
            construction categories will follow as verified sellers join.
          </p>
        </div>
      </section>

      <FinalCTA />
    </MainLayout>
  )
}