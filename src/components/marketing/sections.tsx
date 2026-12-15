'use client'

import Link from 'next/link'
import { motion, type Variants } from 'framer-motion'
import {
  Clock, Fuel, Search, Store, Bell, MessageSquare, MapPin,
  Wrench, Zap, Car, Factory, Hammer, Building2,
  ShieldCheck, BadgeCheck, Timer, IndianRupee, PhoneCall, Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const staggerContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
}

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
}

const SectionHeading = ({ eyebrow, title, subtitle, align = 'center' }: { eyebrow?: string; title: string; subtitle?: string; align?: 'center' | 'left' }) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, margin: '-80px' }}
    variants={staggerContainer}
    className={cn('mb-12 max-w-2xl', align === 'center' && 'mx-auto text-center')}
  >
    {eyebrow && (
      <motion.p variants={fadeUp} className="mb-3 text-sm font-semibold uppercase tracking-wider text-brand-primary">
        {eyebrow}
      </motion.p>
    )}
    <motion.h2 variants={fadeUp} className="heading-2 text-balance">{title}</motion.h2>
    {subtitle && <motion.p variants={fadeUp} className="body-lg mt-4">{subtitle}</motion.p>}
  </motion.div>
)

/* ============ Problem vs Solution ============ */

const problems = [
  { icon: Clock, title: 'Hours wasted travelling', text: 'Customers drive shop to shop hoping to find one specific item.' },
  { icon: Search, title: 'Stock is a mystery', text: 'No way to know if a nearby shop actually has the product in stock.' },
  { icon: Store, title: 'Shops stay invisible', text: 'Local retailers stock exactly what customers need — but customers never find them.' },
]

export function ProblemSolution() {
  return (
    <section className="section-sm">
      <div className="container-main">
        <SectionHeading
          eyebrow="The problem"
          title="Searching for a product shouldn't mean visiting five different shops."
          subtitle="Finding specialized products in local markets is slow, expensive, and frustrating — for customers and shop owners alike."
        />
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={staggerContainer}
          className="grid gap-6 md:grid-cols-3"
        >
          {problems.map((p, i) => (
            <motion.div key={p.title} variants={fadeUp} className="card p-6">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-error-light text-error">
                <p.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="heading-4 mb-2 text-lg">{p.title}</h3>
              <p className="body-sm">{p.text}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Arrow / transition */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="my-12 flex justify-center"
        >
          <div className="flex items-center gap-3 rounded-full bg-brand-primary px-6 py-2.5 text-white shadow-btn">
            <span className="text-sm font-medium">NearStock solves this</span>
          </div>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={staggerContainer}
          className="card card-lg p-8 sm:p-12 bg-gradient-to-br from-card to-sand-100"
        >
          <div className="grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <h3 className="heading-3 mb-4">One request. Every nearby shop. All the answers.</h3>
              <p className="body mb-6">
                Submit what you're looking for once. Nearby sellers who deal in
                that category respond with availability, price, and quantity.
                Compare offers, pick the best one, and visit only one shop.
              </p>
              <Link href="/how-it-works">
                <Button variant="outline">See how it works</Button>
              </Link>
            </div>
            <div className="space-y-3">
              {[
                { icon: Bell, text: 'Sellers are notified instantly' },
                { icon: MessageSquare, text: 'Compare real responses side by side' },
                { icon: MapPin, text: 'Visit only the shop that has it' },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  variants={fadeUp}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="text-sm font-medium text-text-primary">{item.text}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* ============ How It Works ============ */

const buyerSteps = [
  { icon: Search, title: 'Search for a product', text: 'Tell us what you need — name, brand, specs, quantity, and even a photo.' },
  { icon: Bell, title: 'Submit a product request', text: 'Choose your location and search radius. Your request goes out instantly.' },
  { icon: Store, title: 'Nearby sellers receive it', text: 'Verified local sellers dealing in that category get notified immediately.' },
  { icon: MessageSquare, title: 'Compare seller responses', text: 'See availability, price, quantity and distance — side by side.' },
  { icon: PhoneCall, title: 'Contact the shop & visit', text: 'Call or WhatsApp the seller directly, then pick it up from the shop.' },
]

const sellerSteps = [
  { icon: Store, title: 'Register your shop', text: 'Create your free business profile in a few minutes.' },
  { icon: BadgeCheck, title: 'Complete your business profile', text: 'Add your categories, location, timings and contact details.' },
  { icon: Bell, title: 'Receive relevant requests', text: 'Get notified only for products you actually deal in, near you.' },
  { icon: MessageSquare, title: 'Respond with availability', text: 'Confirm stock, set your price, or suggest an alternative in seconds.' },
  { icon: PhoneCall, title: 'Connect with customers', text: 'Interested buyers contact you directly — no commission, no middlemen.' },
]

function HowItWorksTabs() {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      {[
        { label: 'For Buyers', steps: buyerSteps, href: '/buyer/new-request', cta: 'Submit your first request' },
        { label: 'For Sellers', steps: sellerSteps, href: '/for-sellers', cta: 'Register your shop' },
      ].map((persona, pi) => (
        <motion.div
          key={persona.label}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={staggerContainer}
          className="card p-8"
        >
          <div className="mb-8 flex items-center justify-between">
            <h3 className="heading-4">{persona.label}</h3>
            <span className="badge-primary">Step by step</span>
          </div>
          <ol className="relative space-y-8" role="list">
            {persona.steps.map((step, i) => (
              <motion.li key={step.title} variants={fadeUp} className="relative flex gap-4">
                {i < persona.steps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="absolute left-[23px] top-12 h-[calc(100%-16px)] w-px bg-border"
                  />
                )}
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                  <step.icon className="h-5 w-5" aria-hidden="true" />
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-primary text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                </div>
                <div>
                  <h4 className="text-base font-semibold text-text-primary">{step.title}</h4>
                  <p className="body-sm mt-1">{step.text}</p>
                </div>
              </motion.li>
            ))}
          </ol>
          <div className="mt-8">
            <Link href={persona.href}>
              <Button variant={pi === 0 ? 'primary' : 'secondary'} className="w-full">
                {persona.cta}
              </Button>
            </Link>
          </div>
        </motion.div>
      ))}
    </div>
  )
}

export function HowItWorksSection() {
  return (
    <section className="section-sm bg-sand-50">
      <div className="container-main">
        <SectionHeading
          eyebrow="How it works"
          title="From question to answer in five steps"
          subtitle="Whether you're hunting for a product or selling one, NearStock keeps it simple."
        />
        <HowItWorksTabs />
      </div>
    </section>
  )
}

/* ============ Categories ============ */

export const categoryData = [
  { slug: 'hardware-plumbing', name: 'Hardware & Plumbing', icon: Wrench, description: 'Pipes, fittings, valves, sanitary ware and hardware supplies.', active: true },
  { slug: 'electrical', name: 'Electrical', icon: Zap, description: 'Wiring, switches, lighting, breakers and electrical fittings.', active: false },
  { slug: 'automobile-parts', name: 'Automobile Parts', icon: Car, description: 'Spare parts, accessories and consumables for all vehicles.', active: false },
  { slug: 'industrial-supplies', name: 'Industrial Supplies', icon: Factory, description: 'Industrial equipment, raw materials and maintenance supplies.', active: false },
  { slug: 'tools-machinery', name: 'Tools & Machinery', icon: Hammer, description: 'Power tools, hand tools and machinery for professionals.', active: false },
  { slug: 'construction-materials', name: 'Construction Materials', icon: Building2, description: 'Cement, steel, tiles, paints and building materials.', active: false },
]

export function CategoriesSection() {
  return (
    <section className="section-sm">
      <div className="container-main">
        <SectionHeading
          eyebrow="Categories"
          title="What can you find on NearStock?"
          subtitle="Starting with hardware & plumbing in Greater Noida — more categories opening soon."
        />
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={staggerContainer}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {categoryData.map((cat) => (
            <motion.div key={cat.slug} variants={fadeUp}>
              <Link
                href={cat.active ? '/categories' : '/categories'}
                className="card card-hover group block h-full p-6"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary transition-transform duration-normal group-hover:scale-110 group-hover:-rotate-6">
                    <cat.icon className="h-7 w-7" aria-hidden="true" />
                  </div>
                  {cat.active ? (
                    <span className="badge-success">Live now</span>
                  ) : (
                    <span className="badge-neutral">Coming soon</span>
                  )}
                </div>
                <h3 className="heading-4 mb-2 text-lg group-hover:text-brand-primary transition-colors">
                  {cat.name}
                </h3>
                <p className="body-sm mb-4">{cat.description}</p>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-primary">
                  Explore category
                  <span aria-hidden="true" className="transition-transform duration-fast group-hover:translate-x-1">→</span>
                </span>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

/* ============ Why NearStock ============ */

const benefits = [
  { icon: Clock, title: 'Save time & travel', text: 'Know where your product is before you step out. One trip instead of five.' },
  { icon: MessageSquare, title: 'Compare local sellers', text: 'Multiple responses for every request — compare price, quantity and distance.' },
  { icon: Search, title: 'Find specialized products', text: 'The hard-to-find items are exactly what local specialists stock.' },
  { icon: MapPin, title: 'Discover nearby retailers', text: 'Find quality shops in your neighbourhood you never knew existed.' },
  { icon: PhoneCall, title: 'Contact shops directly', text: 'Call or WhatsApp sellers directly. No middlemen, no commission.' },
  { icon: Store, title: 'Help local businesses', text: 'Every request sends customers to real local shops — not warehouses.' },
]

export function WhyNearStock() {
  return (
    <section className="section-sm bg-sand-50">
      <div className="container-main">
        <SectionHeading
          eyebrow="Why NearStock"
          title="Built for buyers and sellers alike"
          subtitle="A discovery platform that keeps things honest, local, and direct."
        />
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={staggerContainer}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {benefits.map((b) => (
            <motion.div key={b.title} variants={fadeUp} className="card p-6">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                <b.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold text-text-primary mb-2">{b.title}</h3>
              <p className="body-sm">{b.text}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

/* ============ Seller Acquisition ============ */

export function SellerAcquisition() {
  return (
    <section className="section-sm">
      <div className="container-main">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={staggerContainer}
          className="relative overflow-hidden rounded-card-lg bg-brown-900 p-8 text-white sm:p-12 lg:p-16"
        >
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-primary/20 blur-3xl"
          />
          <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <motion.h2 variants={fadeUp} className="text-3xl font-heading font-bold text-balance sm:text-4xl">
                Your shop could be the answer someone is searching for.
              </motion.h2>
              <motion.p variants={fadeUp} className="mt-4 text-white/80 leading-relaxed">
                Right now, customers nearby are searching for products you have
                on your shelves. NearStock sends their enquiries straight to you
                — free during our launch phase.
              </motion.p>
              <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-4">
                <Link href="/register?type=seller">
                  <Button size="lg" variant="primary">List Your Business</Button>
                </Link>
                <Link href="/for-sellers">
                  <Button size="lg" variant="outline" className="border-white/40 text-white hover:bg-white/10">
                    Learn more
                  </Button>
                </Link>
              </motion.div>
            </div>
            <motion.div variants={staggerContainer} className="space-y-4">
              {[
                { icon: Bell, title: 'Relevant enquiries only', text: 'You only see requests matching your product categories and area.' },
                { icon: Timer, title: 'Respond in seconds', text: 'A quick tap confirms availability — no long forms.' },
                { icon: IndianRupee, title: 'Free during launch', text: 'No charges while we grow in Greater Noida. Grow with us.' },
              ].map((item) => (
                <motion.div key={item.title} variants={fadeUp} className="flex gap-4 rounded-xl bg-white/5 p-5 backdrop-blur-sm">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-primary text-white">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-semibold">{item.title}</h4>
                    <p className="text-sm text-white/70">{item.text}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* ============ Trust & Transparency ============ */

const trustItems = [
  { icon: Store, title: 'Real seller profiles', text: 'Every seller has a public business profile with address, timings, and contact details.' },
  { icon: ShieldCheck, title: 'Business verification', text: 'We review each shop before it can receive customer requests.' },
  { icon: Timer, title: 'Last-confirmed availability', text: 'Every offer shows exactly when the seller last confirmed stock.' },
  { icon: IndianRupee, title: 'Transparent pricing', text: 'Sellers state their price upfront. Compare before you travel.' },
  { icon: PhoneCall, title: 'Direct communication', text: 'Talk to the shop directly by call or WhatsApp. No filtered messaging.' },
  { icon: Eye, title: 'No misleading claims', text: '"No response" means just that — we never claim a shop has or lacks stock without confirmation.' },
]

export function TrustSection() {
  return (
    <section className="section-sm bg-sand-50">
      <div className="container-main">
        <SectionHeading
          eyebrow="Trust & transparency"
          title="Honest availability, every time"
          subtitle="Availability is only ever shown when a seller actually confirmed it. We label everything else honestly."
        />
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={staggerContainer}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {trustItems.map((t) => (
            <motion.div key={t.title} variants={fadeUp} className="card p-6">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-success-light text-success">
                <t.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold text-text-primary mb-2">{t.title}</h3>
              <p className="body-sm">{t.text}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

/* ============ Final CTA ============ */

export function FinalCTA() {
  return (
    <section className="section">
      <div className="container-main">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={staggerContainer}
          className="mx-auto max-w-3xl text-center"
        >
          <motion.h2 variants={fadeUp} className="heading-2 text-balance">
            Find what you need. Right around the corner.
          </motion.h2>
          <motion.p variants={fadeUp} className="body-lg mt-4">
            Join NearStock today — free for buyers and free for shops during our
            Greater Noida launch.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/register?type=buyer">
              <Button size="lg">Find Products</Button>
            </Link>
            <Link href="/register?type=seller">
              <Button size="lg" variant="secondary">Join as a Seller</Button>
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}