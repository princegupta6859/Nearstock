
'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import {
  Menu, X, ChevronDown, Bell, LayoutDashboard, Package,
  ShoppingBag, BarChart3, Settings, LogOut, User, Store,
  ClipboardList, TrendingUp, Users, FileText, CreditCard,
  PanelLeftClose, PanelLeftOpen,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { createClient } from '@/lib/supabase/client'

const buyerNavItems = [
  { name: 'Dashboard', href: '/buyer/dashboard', icon: LayoutDashboard },
  { name: 'New Request', href: '/buyer/new-request', icon: Package },
  { name: 'My Requests', href: '/buyer/requests', icon: ClipboardList },
  { name: 'Offers', href: '/buyer/offers', icon: ShoppingBag },
  { name: 'Profile', href: '/buyer/profile', icon: User },
  { name: 'Notifications', href: '/buyer/notifications', icon: Bell },
]

const sellerNavItems = [
  { name: 'Dashboard', href: '/seller/dashboard', icon: LayoutDashboard },
  { name: 'Incoming Requests', href: '/seller/requests', icon: ClipboardList },
  { name: 'My Offers', href: '/seller/offers', icon: ShoppingBag },
  { name: 'Products', href: '/seller/products', icon: Package },
  { name: 'Business Profile', href: '/seller/business-profile', icon: Store },
  { name: 'Subscription & Billing', href: '/seller/subscription', icon: CreditCard },
  { name: 'Analytics', href: '/seller/analytics', icon: TrendingUp },
  { name: 'Notifications', href: '/seller/notifications', icon: Bell },
]

const adminNavItems = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Users', href: '/admin/users', icon: Users },
  { name: 'Sellers', href: '/admin/sellers', icon: Store },
  { name: 'Categories', href: '/admin/categories', icon: Package },
  { name: 'Requests', href: '/admin/requests', icon: ClipboardList },
  { name: 'Reports', href: '/admin/reports', icon: BarChart3 },
  { name: 'Audit Logs', href: '/admin/audit-logs', icon: FileText },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
]

interface DashboardLayoutProps {
  children: React.ReactNode
  role: 'buyer' | 'seller' | 'admin'
}

export function DashboardLayout({ children, role }: DashboardLayoutProps) {
  const pathname = usePathname()
  const router = useRouter()

  const {
    user,
    profile,
    profileRole,
    loading,
    roleLoading,
    signOut,
  } = useAuth()

  const [sidebarOpen, setSidebarOpen] = React.useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)
  const [unreadCount, setUnreadCount] = React.useState(0)
  const notificationAudioRef = React.useRef<HTMLAudioElement | null>(null)
  const audioUnlockedRef = React.useRef(false)

  React.useEffect(() => {
    if (loading || roleLoading) return

    if (!user) {
      router.replace('/login')
      return
    }

    if (!profile || !profileRole) {
      router.replace('/login')
      return
    }

    if (profileRole !== role) {
      const dashboardRoutes = {
        buyer: '/buyer/dashboard',
        seller: '/seller/dashboard',
        admin: '/admin/dashboard',
      } as const

      router.replace(dashboardRoutes[profileRole])
    }
  }, [loading, roleLoading, user, profile, profileRole, role, router])

  React.useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Keep the badge tied to the signed-in user's real unread notification rows.
  React.useEffect(() => {
    if (!user?.id || role === 'admin') return

    const supabase = createClient()
    let active = true
    let newestNotificationId: string | null = null
    let notificationBaselineReady = false
    const playedNotificationIds = new Set<string>()

    const refreshUnreadCount = async () => {
      const { count, error } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false)

      if (!error && active) setUnreadCount(count ?? 0)

      // Poll the newest notification as a fallback if Realtime delivery is unavailable.
      const { data: latest } = await supabase
        .from('notifications')
        .select('id, is_read')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!active || !latest) return
      if (!notificationBaselineReady) {
        newestNotificationId = latest.id
        notificationBaselineReady = true
      } else if (latest.id !== newestNotificationId) {
        newestNotificationId = latest.id
        if (!latest.is_read && !playedNotificationIds.has(latest.id)) {
          playedNotificationIds.add(latest.id)
          playNotificationSound()
        }
      }
    }

    const playNotificationSound = () => {
      // Sound is enabled by default; users can opt out by setting this preference to false.
      if (window.localStorage.getItem('nearstock-seller-notification-sound') === 'false') return
      if (!audioUnlockedRef.current) return

      if (!notificationAudioRef.current) {
        notificationAudioRef.current = new Audio('/sounds/nearstock-notification.wav')
        notificationAudioRef.current.preload = 'auto'
      }

      const audio = notificationAudioRef.current
      audio.pause()
      audio.currentTime = 0
      audio.volume = 1
      void audio.play().catch((error) => {
        console.warn('NearStock notification sound could not play:', error)
      })
    }

    // Prime audio during a real user gesture; a boolean flag alone does not unlock autoplay.
    const unlockAudio = () => {
      if (audioUnlockedRef.current) return
      const audio = notificationAudioRef.current ?? new Audio('/sounds/nearstock-notification.wav')
      notificationAudioRef.current = audio
      audio.preload = 'auto'
      audio.muted = true
      audio.volume = 0
      void audio.play().then(() => {
        audio.pause()
        audio.currentTime = 0
        audio.muted = false
        audio.volume = 1
        audioUnlockedRef.current = true
      }).catch((error) => {
        console.warn('NearStock audio is not unlocked yet:', error)
      })
    }

    window.addEventListener('pointerdown', unlockAudio)
    window.addEventListener('keydown', unlockAudio)

    const channel = supabase
      .channel(`dashboard-notifications-${user.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        const notification = payload.new as { id: string; is_read?: boolean }
        if (!notification.is_read && !playedNotificationIds.has(notification.id)) {
          playedNotificationIds.add(notification.id)
          playNotificationSound()
        }
        void refreshUnreadCount()
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, () => {
        void refreshUnreadCount()
      })
      .subscribe()

    void refreshUnreadCount()
    const refreshInterval = window.setInterval(() => {
      void refreshUnreadCount()
    }, 10000)

    const handleFocus = () => { void refreshUnreadCount() }
    window.addEventListener('focus', handleFocus)

    return () => {
      active = false
      window.clearInterval(refreshInterval)
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
      void supabase.removeChannel(channel)
    }
  }, [user?.id, role])

  if (loading || roleLoading || !user || !profile || profileRole !== role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-8 w-8 border-4 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-text-secondary">
            Verifying your account...
          </p>
        </div>
      </div>
    )
  }

  const navItems = role === 'buyer'
    ? buyerNavItems
    : role === 'seller'
      ? sellerNavItems
      : adminNavItems

  const dashboardLabel = role === 'buyer'
    ? 'Buyer Dashboard'
    : role === 'seller'
      ? 'Seller Dashboard'
      : 'Admin Dashboard'

  return (
    <div className="min-h-screen bg-background flex">

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-brown-900/50 backdrop-blur-sm md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        id="sidebar"
        className={cn(
          'fixed top-0 left-0 z-50 h-screen bg-card border-r border-border flex flex-col transition-all duration-300 ease-in-out',
          'w-64',
          sidebarCollapsed ? 'md:w-20' : 'md:w-64',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
        aria-label="Dashboard navigation"
      >

        {/* Sidebar Header */}
        <div className={cn(
          'flex h-16 items-center border-b border-border flex-shrink-0',
          sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-6'
        )}>
          
<Link href="/" className="flex items-center gap-2" aria-label="NearStock Home">
  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-brand-primary">
    <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M21 10V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4" />
      <path d="M3 14h18" />
      <path d="M12 14v8" />
      <circle cx="18" cy="18" r="3" />
    </svg>
  </div>

  <span className={cn(
    'heading-4 font-heading text-text-primary whitespace-nowrap overflow-hidden transition-all duration-300',
    sidebarCollapsed ? 'md:hidden' : ''
  )}>
    NearStock
  </span>
</Link>


          <button
            className="md:hidden p-2 rounded-lg text-text-secondary hover:bg-sand-100 hover:text-text-primary"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          className={cn(
            'flex-1 py-6 space-y-1 overflow-y-auto',
            sidebarCollapsed ? 'px-3' : 'px-4'
          )}
          role="navigation"
          aria-label="Main navigation"
        >
          {navItems.map((item) => {
            const isActive = pathname === item.href ||
              (item.href !== `/${role}/dashboard` && pathname.startsWith(item.href))

            const Icon = item.icon

            return (
              <Link
                key={item.name}
                href={item.href}
                title={sidebarCollapsed ? item.name : undefined}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center rounded-input text-sm font-medium transition-all duration-300',
                  sidebarCollapsed
                    ? 'justify-center px-3 py-3'
                    : 'gap-3 px-3 py-2.5',
                  isActive
                    ? 'bg-brand-primary/10 text-brand-primary'
                    : 'text-text-secondary hover:bg-sand-100 hover:text-text-primary'
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />

                <span className={cn(
                  'whitespace-nowrap overflow-hidden transition-all duration-300',
                  sidebarCollapsed ? 'md:hidden' : ''
                )}>
                  {item.name}
                </span>

                {isActive && (
                  <motion.span
                    layoutId="active-nav"
                    className={cn(
                      'h-1.5 w-1.5 rounded-full bg-brand-primary',
                      sidebarCollapsed ? 'hidden' : 'ml-auto'
                    )}
                  />
                )}
              </Link>
            )
          })}
        </nav>

        {/* User Profile */}
        <div className={cn(
          'border-t border-border flex-shrink-0',
          sidebarCollapsed ? 'p-2' : 'p-4'
        )}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                title={sidebarCollapsed ? 'Account menu' : undefined}
                className={cn(
                  'w-full gap-3',
                  sidebarCollapsed ? 'justify-center px-2' : 'justify-start'
                )}
              >
                <Avatar className="h-9 w-9 flex-shrink-0">
                  <AvatarImage
                    src={user?.user_metadata?.avatar_url}
                    alt={user?.user_metadata?.full_name}
                  />
                  <AvatarFallback>
                    {user?.user_metadata?.full_name?.[0] || 'U'}
                  </AvatarFallback>
                </Avatar>

                <div className={cn(
                  'text-left flex-1 min-w-0',
                  sidebarCollapsed ? 'md:hidden' : ''
                )}>
                  <p className="text-sm font-medium text-text-primary truncate">
                    {user?.user_metadata?.full_name || 'User'}
                  </p>
                  <p className="text-xs text-text-muted capitalize">{role}</p>
                </div>

                <ChevronDown className={cn(
                  'h-4 w-4 text-text-muted',
                  sidebarCollapsed ? 'md:hidden' : ''
                )} aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem asChild>
                <Link href={`/${role}/profile`} className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Profile
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link href={`/${role}/settings`} className="flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Settings
                </Link>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem onClick={signOut} className="flex items-center gap-2 text-error focus:text-error">
                <LogOut className="h-4 w-4" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main Content */}
      <div className={cn(
        'flex min-h-screen flex-1 flex-col transition-all duration-300 ease-in-out',
        sidebarCollapsed ? 'md:ml-20' : 'md:ml-64'
      )}>

        {/* Top Bar */}
        <header
          className={cn(
            'sticky top-0 z-30 h-16 flex items-center justify-between px-6 border-b border-border bg-background/95 backdrop-blur-sm',
            scrolled ? 'shadow-card' : ''
          )}
        >

          <div className="flex items-center gap-3">

            {/* Mobile Menu */}
            <button
              className="md:hidden p-2 rounded-lg text-text-secondary hover:bg-sand-100 hover:text-text-primary"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              aria-expanded={sidebarOpen}
              aria-controls="sidebar"
            >
              <Menu className="h-6 w-6" />
            </button>

            {/* Desktop Collapse Button */}
            <button
              className="hidden md:flex h-9 w-9 items-center justify-center rounded-lg text-text-secondary hover:bg-sand-100 hover:text-text-primary transition-colors"
              onClick={() => setSidebarCollapsed((previous) => !previous)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!sidebarCollapsed}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed
                ? <PanelLeftOpen className="h-5 w-5" />
                : <PanelLeftClose className="h-5 w-5" />
              }
            </button>

            <h1 className="heading-4 truncate">{dashboardLabel}</h1>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-3">
            <Link
              href={`/${role}/notifications`}
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-sand-100 hover:text-text-primary"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-semibold leading-none text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage
                      src={user?.user_metadata?.avatar_url}
                      alt={user?.user_metadata?.full_name}
                    />
                    <AvatarFallback>
                      {user?.user_metadata?.full_name?.[0] || 'U'}
                    </AvatarFallback>
                  </Avatar>

                  <span className="hidden sm:inline text-sm font-medium text-text-primary">
                    {user?.user_metadata?.full_name || 'User'}
                  </span>

                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem asChild>
                  <Link href={`/${role}/profile`} className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link href={`/${role}/settings`} className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem onClick={signOut} className="flex items-center gap-2 text-error focus:text-error">
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 md:p-8 lg:p-10">
          {children}
        </main>
      </div>
    </div>
  )
}
