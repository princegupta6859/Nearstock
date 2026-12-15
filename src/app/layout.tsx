import type { Metadata, Viewport } from 'next'
import { Manrope, Inter } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/providers'

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'NearStock - Find it before you visit',
  description: 'Stop visiting multiple shops to find what you need. Discover nearby stores, compare product availability, and connect directly with sellers.',
  keywords: ['local shopping', 'product discovery', 'nearby stores', 'hardware supplies', 'plumbing supplies', 'Greater Noida'],
  authors: [{ name: 'NearStock' }],
  creator: 'NearStock',
  publisher: 'NearStock',
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://neartstock.com',
    siteName: 'NearStock',
    title: 'NearStock - Find it before you visit',
    description: 'Stop visiting multiple shops to find what you need. Discover nearby stores, compare product availability, and connect directly with sellers.',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'NearStock - Find products nearby',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NearStock - Find it before you visit',
    description: 'Stop visiting multiple shops to find what you need. Discover nearby stores, compare product availability, and connect directly with sellers.',
    images: ['/og-image.jpg'],
  },
  verification: {
    google: 'google-site-verification-code',
  },
}

export const viewport: Viewport = {
  themeColor: '#C96B45',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="font-body antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}