'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { MapPin, Mail, Phone, Facebook, Twitter, Instagram, Linkedin } from 'lucide-react'

const footerLinks = {
  product: [
    { name: 'How It Works', href: '/how-it-works' },
    { name: 'Categories', href: '/categories' },
    { name: 'For Buyers', href: '/buyer/dashboard' },
    { name: 'For Sellers', href: '/for-sellers' },
  ],
  company: [
    { name: 'About Us', href: '/about' },
    { name: 'Contact', href: '/contact' },
    { name: 'Careers', href: '/careers' },
    { name: 'Blog', href: '/blog' },
  ],
  legal: [
    { name: 'Privacy Policy', href: '/privacy' },
    { name: 'Terms of Service', href: '/terms' },
    { name: 'Cookie Policy', href: '/cookies' },
  ],
  support: [
    { name: 'Help Center', href: '/help' },
    { name: 'Seller Guide', href: '/seller-guide' },
    { name: 'Buyer Guide', href: '/buyer-guide' },
    { name: 'Report Issue', href: '/report' },
  ],
}

const socialLinks = [
  { name: 'Facebook', href: '#', icon: Facebook },
  { name: 'Twitter', href: '#', icon: Twitter },
  { name: 'Instagram', href: '#', icon: Instagram },
  { name: 'LinkedIn', href: '#', icon: Linkedin },
]

export function Footer() {
  return (
    <footer className="bg-sand-50 border-t border-border" role="contentinfo">
      <div className="container-main py-16 lg:py-24">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-6">
          {/* Brand */}
          <div className="lg:col-span-2 space-y-6">
            <Link href="/" className="flex items-center gap-2" aria-label="NearStock Home">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-primary">
                <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <path d="M21 10V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4" />
                  <path d="M3 14h18" />
                  <path d="M12 14v8" />
                  <circle cx="18" cy="18" r="3" />
                </svg>
              </div>
              <span className="heading-4 font-heading text-text-primary">NearStock</span>
            </Link>
            <p className="body text-text-muted max-w-xs">
              Find it before you visit. Connect with nearby stores and discover local product availability instantly.
            </p>
            <div className="flex items-center gap-4 text-text-muted">
              <a href="#" className="flex items-center gap-1.5 hover:text-brand-primary transition-colors" aria-label="Facebook">
                <Facebook className="h-5 w-5" />
              </a>
              <a href="#" className="flex items-center gap-1.5 hover:text-brand-primary transition-colors" aria-label="Twitter">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="#" className="flex items-center gap-1.5 hover:text-brand-primary transition-colors" aria-label="Instagram">
                <Instagram className="h-5 w-5" />
              </a>
              <a href="#" className="flex items-center gap-1.5 hover:text-brand-primary transition-colors" aria-label="LinkedIn">
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Product */}
          <nav aria-label="Product links">
            <h3 className="heading-4 mb-4">Product</h3>
            <ul className="space-y-3" role="list">
              {footerLinks.product.map((link) => (
                <li key={link.name}>
                  <Link href={link.href} className="body-sm text-text-muted hover:text-brand-primary transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Company */}
          <nav aria-label="Company links">
            <h3 className="heading-4 mb-4">Company</h3>
            <ul className="space-y-3" role="list">
              {footerLinks.company.map((link) => (
                <li key={link.name}>
                  <Link href={link.href} className="body-sm text-text-muted hover:text-brand-primary transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Legal */}
          <nav aria-label="Legal links">
            <h3 className="heading-4 mb-4">Legal</h3>
            <ul className="space-y-3" role="list">
              {footerLinks.legal.map((link) => (
                <li key={link.name}>
                  <Link href={link.href} className="body-sm text-text-muted hover:text-brand-primary transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Support */}
          <nav aria-label="Support links">
            <h3 className="heading-4 mb-4">Support</h3>
            <ul className="space-y-3" role="list">
              {footerLinks.support.map((link) => (
                <li key={link.name}>
                  <Link href={link.href} className="body-sm text-text-muted hover:text-brand-primary transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-border">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <p className="body-sm text-text-muted">
              &copy; {new Date().getFullYear()} NearStock. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-end gap-6 text-text-muted">
              <a href="tel:+911234567890" className="flex items-center gap-1.5 body-sm hover:text-brand-primary transition-colors">
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>+91 12345 67890</span>
              </a>
              <a href="mailto:hello@neartstock.com" className="flex items-center gap-1.5 body-sm hover:text-brand-primary transition-colors">
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>hello@neartstock.com</span>
              </a>
              <span className="flex items-center gap-1.5 body-sm">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>Greater Noida, UP, India</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}