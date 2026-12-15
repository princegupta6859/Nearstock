import type { Metadata } from 'next'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { CategoriesSection, FinalCTA } from '@/components/marketing/sections'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Categories | NearStock',
  description: 'Browse NearStock product categories: hardware & plumbing, electrical, automobile parts, industrial supplies, tools & machinery, and construction materials.',
}

export default function CategoriesPage() {
  return (
    <MainLayout>
      <div className="container-main pt-16 pb-8 text-center">
        <h1 className="heading-1">Product categories</h1>
        <p className="body-lg mx-auto mt-4 max-w-2xl">
          NearStock launches with hardware &amp; plumbing in Greater Noida.
          More categories will open as verified sellers join — admins can
          activate new categories anytime.
        </p>
      </div>
      <CategoriesSection />
      <FinalCTA />
    </MainLayout>
  )
}