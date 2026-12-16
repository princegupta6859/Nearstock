'use client'

import { DashboardLayout } from '@/components/layout/dashboard-layout'
import BuyerRealtimeNotifications from '@/components/buyer/buyer-realtime-notifications'

export default function BuyerLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardLayout role="buyer">
      <BuyerRealtimeNotifications />
      {children}
    </DashboardLayout>
  )
}
