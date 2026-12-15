'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { MapPin, Search, Store, ArrowRight, Bell, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const categories = [
  { value: 'hardware-plumbing', label: 'Hardware & Plumbing' },
  { value: 'electrical', label: 'Electrical' },
  { value: 'automobile-parts', label: 'Automobile Parts' },
  { value: 'industrial-supplies', label: 'Industrial Supplies' },
  { value: 'tools-machinery', label: 'Tools & Machinery' },
  { value: 'construction-materials', label: 'Construction Materials' },
]

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
}

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Background decorations */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_70%_20%,rgba(201,107,69,0.08),transparent)]"
      />
      <div
        aria-hidden="true"
        className="absolute top-0 right-0 -z-10 h-96 w-96 translate-x-1/3 -translate-y-1/3 rounded-full bg-sand-200/50 blur-3xl"
      />

      <div className="container-main section grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
        {/* Left: Copy + Search */}
        <div>
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
            }}
          >
            <motion.div variants={fadeUp} className="mb-6 inline-flex items-center gap-2 rounded-full bg-brand-primary/10 px-4 py-1.5 text-sm font-medium text-brand-primary">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Now live in Greater Noida
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="heading-1 text-balance"
            >
              Find it <span className="text-brand-primary">before</span> you visit.
            </motion.h1>

            <motion.p variants={fadeUp} className="body-lg mt-6 max-w-lg">
              Stop visiting multiple shops to find what you need. Discover nearby
              stores, compare product availability, and connect directly with
              sellers — all before you leave home.
            </motion.p>

            <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-4">
              <Link href="/buyer/new-request">
                <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Find a Product
                </Button>
              </Link>
              <Link href="/for-sellers">
                <Button size="lg" variant="secondary">
                  Register Your Shop
                </Button>
              </Link>
            </motion.div>

            {/* Search interface */}
            <motion.div variants={fadeUp} className="card mt-10 p-4 sm:p-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  window.location.href = '/buyer/new-request'
                }}
                className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]"
              >
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" aria-hidden="true" />
                  <Input
                    placeholder="What are you looking for? e.g. CPVC pipe elbow"
                    className="pl-10"
                    aria-label="Product name"
                  />
                </div>
                <Select>
                  <SelectTrigger className="w-full sm:w-44" aria-label="Category">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Greater Noida"
                  className="w-full sm:w-40"
                  aria-label="Location"
                  defaultValue="Greater Noida"
                />
                <Button type="submit" aria-label="Search for product">
                  Search
                </Button>
              </form>
              <p className="caption mt-3">
                Free to use · No account needed to browse · Responses from verified local sellers
              </p>
            </motion.div>
          </motion.div>
        </div>

        {/* Right: Interactive illustration */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="relative hidden lg:block"
          aria-hidden="true"
        >
          <div className="relative mx-auto aspect-square max-w-md">
            {/* Center: buyer */}
            <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-primary shadow-btn-hover"
              >
                <Search className="h-9 w-9 text-white" />
              </motion.div>
              <p className="mt-2 text-center text-sm font-medium text-text-primary">You</p>
            </div>

            {/* Orbiting shops */}
            {[
              { angle: 0, label: 'Sharma Hardware', available: true },
              { angle: 72, label: 'Gupta Pipes', available: true },
              { angle: 144, label: 'Verma Sanitary', available: false },
              { angle: 216, label: 'Singh Electric', available: true },
              { angle: 288, label: 'Aggarwal Tools', available: false },
            ].map((shop, i) => {
              const radius = 42 // percentage
              const radian = (shop.angle * Math.PI) / 180
              const x = 50 + radius * Math.cos(radian)
              const y = 50 + radius * Math.sin(radian)
              return (
                <motion.div
                  key={shop.label}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + i * 0.15, type: 'spring', stiffness: 200 }}
                  className="absolute"
                  style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
                >
                  <motion.div
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 3, delay: i * 0.4, ease: 'easeInOut' }}
                    className={`flex w-32 flex-col items-center gap-1 rounded-xl border bg-card p-3 shadow-card ${
                      shop.available ? 'border-brand-primary/30' : 'border-border opacity-70'
                    }`}
                  >
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${shop.available ? 'bg-success-light text-success' : 'bg-sand-200 text-text-muted'}`}>
                      {shop.available ? <CheckCircle2 className="h-5 w-5" /> : <Store className="h-5 w-5" />}
                    </div>
                    <span className="text-center text-[11px] font-medium leading-tight text-text-primary">
                      {shop.label}
                    </span>
                    <span className={`text-[10px] ${shop.available ? 'text-success' : 'text-text-muted'}`}>
                      {shop.available ? 'In stock' : 'No reply'}
                    </span>
                  </motion.div>
                </motion.div>
              )
            })}

            {/* Connection lines */}
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100">
              {[
                { angle: 0 },
                { angle: 72 },
                { angle: 216 },
              ].map((s, i) => {
                const radian = (s.angle * Math.PI) / 180
                const radius = 42
                const x1 = 50 + radius * Math.cos(radian)
                const y1 = 50 + radius * Math.sin(radian)
                return (
                  <motion.line
                    key={i}
                    x1="50" y1="50" x2={x1} y2={y1}
                    stroke="#C96B45"
                    strokeWidth="0.4"
                    strokeDasharray="2 2"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.5 }}
                    transition={{ delay: 1 + i * 0.2, duration: 0.8 }}
                  />
                )
              })}
            </svg>

            {/* Notification badge */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.8 }}
              className="absolute -bottom-2 left-1/2 -translate-x-1/2"
            >
              <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 shadow-card-hover border border-border">
                <Bell className="h-4 w-4 text-brand-primary" />
                <span className="text-xs font-medium text-text-primary">
                  3 sellers responded to your request
                </span>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}