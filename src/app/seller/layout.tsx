'use client'

import { DashboardLayout } from '@/components/layout/dashboard-layout'
import SellerRealtimeNotifications from '@/components/seller/seller-realtime-notifications'

export default function SellerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <DashboardLayout role="seller">
      <SellerRealtimeNotifications />
      {children}
    </DashboardLayout>
  )
}