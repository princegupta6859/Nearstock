'use client'

import { DashboardLayout } from '@/components/layout/dashboard-layout'

export default function BuyerLayout({ children }: { children: React.ReactNode }) {
  return <DashboardLayout role="buyer">{children}</DashboardLayout>
}