'use client'

import * as React from 'react'
import type { Metadata } from 'next'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Mail, Phone, MapPin, Send } from 'lucide-react'

export default function ContactPage() {
  const [submitted, setSubmitted] = React.useState(false)
  const [sending, setSending] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSending(true)
    // In production this would post to a support endpoint / email service.
    // Demo mode: simulate a short delay and show success.
    await new Promise((r) => setTimeout(r, 800))
    setSending(false)
    setSubmitted(true)
  }

  return (
    <MainLayout>
      <section className="container-main section">
        <div className="mx-auto max-w-2xl text-center mb-12">
          <h1 className="heading-1">Contact us</h1>
          <p className="body-lg mt-4">
            Questions about NearStock, seller onboarding, or partnerships?
            We'd love to hear from you.
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-5">
          {/* Contact info */}
          <div className="space-y-4 lg:col-span-2">
            {[
              { icon: Mail, title: 'Email', text: 'hello@neartstock.com', href: 'mailto:hello@neartstock.com' },
              { icon: Phone, title: 'Phone', text: '+91 12345 67890', href: 'tel:+911234567890' },
              { icon: MapPin, title: 'Location', text: 'Greater Noida, Uttar Pradesh, India' },
            ].map((item) => (
              <div key={item.title} className="card flex items-start gap-4 p-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-semibold text-text-primary">{item.title}</h3>
                  {item.href ? (
                    <a href={item.href} className="body-sm link">{item.text}</a>
                  ) : (
                    <p className="body-sm">{item.text}</p>
                  )}
                </div>
              </div>
            ))}
            <div className="card p-5 bg-sand-50">
              <p className="body-sm">
                <strong className="text-text-primary">Shop owners:</strong> the
                fastest way to get started is to{' '}
                <a href="/register?type=seller" className="link">register your shop</a>{' '}
                directly — no appointment needed.
              </p>
            </div>
          </div>

          {/* Form */}
          <div className="lg:col-span-3">
            {submitted ? (
              <div className="card p-10 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-success-light text-success">
                  <Send className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="heading-4 mb-2">Message sent</h2>
                <p className="body-sm mb-6">
                  Thanks for reaching out. We typically reply within one
                  business day.
                </p>
                <Button variant="secondary" onClick={() => setSubmitted(false)}>
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="card p-8 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input label="Your name" name="name" required placeholder="Full name" />
                  <Input label="Email" name="email" type="email" required placeholder="you@example.com" />
                </div>
                <Input label="Phone (optional)" name="phone" type="tel" placeholder="+91" />
                <div>
                  <label className="label" htmlFor="topic">Topic</label>
                  <select id="topic" name="topic" className="input" required defaultValue="">
                    <option value="" disabled>Select a topic</option>
                    <option value="general">General question</option>
                    <option value="seller">Selling on NearStock</option>
                    <option value="support">Support issue</option>
                    <option value="partnership">Partnership</option>
                  </select>
                </div>
                <Textarea label="Message" name="message" required placeholder="How can we help?" rows={5} />
                <Button type="submit" isLoading={sending} rightIcon={<Send className="h-4 w-4" />}>
                  Send message
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </MainLayout>
  )
}