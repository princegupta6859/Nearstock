'use client'

import { ReactNode } from 'react'
import { AuthProvider } from '@/hooks/use-auth'
import { Toaster } from '@/components/ui/toast'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      {children}
      <Toaster />
    </AuthProvider>
  )
}