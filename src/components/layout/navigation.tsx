'use client'

import * as React from 'react'
import { Separator } from '@/components/ui/separator'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Menu, X, ChevronDown } from 'lucide-react'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useAuth } from '@/hooks/use-auth'

const navigation = [
  { name: 'Home', href: '/' },
  { name: 'How It Works', href: '/how-it-works' },
  { name: 'Categories', href: '/categories' },
  { name: 'For Sellers', href: '/for-sellers' },
  { name: 'About', href: '/about' },
  { name: 'Contact', href: '/contact' },
]

export function Navigation() {
  const pathname = usePathname()
  const { user, signOut } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const userRole = user?.user_metadata?.role || user?.app_metadata?.role

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-normal',
        scrolled ? 'bg-background/95 backdrop-blur-sm shadow-card' : 'bg-transparent'
      )}
    >
      <nav className="container-main" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2" aria-label="NearStock Home">
            <motion.div
              initial={{ scale: 0.8, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-brand-primary"
            >
              <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="M21 10V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4" />
                <path d="M3 14h18" />
                <path d="M12 14v8" />
                <circle cx="18" cy="18" r="3" />
              </svg>
            </motion.div>
            <span className="heading-4 font-heading text-text-primary">NearStock</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex md:items-center md:gap-6">
            {navigation.map((item) => (
              <NavLink key={item.name} href={item.href} isActive={pathname === item.href}>
                {item.name}
              </NavLink>
            ))}
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex md:items-center md:gap-3">
            {user ? (
              <UserMenu userRole={userRole} onSignOut={signOut} />
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" size="sm">Login</Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">Get Started</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 rounded-lg text-text-secondary hover:bg-sand-100 hover:text-text-primary transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden bg-background border-t border-border py-4"
            >
              <div className="flex flex-col gap-2">
                {navigation.map((item) => (
                  <NavLink key={item.name} href={item.href} isActive={pathname === item.href} className="px-2 py-3">
                    {item.name}
                  </NavLink>
                ))}
                <Separator className="my-2" />
                {user ? (
                  <UserMenu userRole={userRole} onSignOut={signOut} mobile />
                ) : (
                  <div className="flex flex-col gap-2 px-2 pt-2">
                    <Link href="/login">
                      <Button variant="outline" className="w-full justify-start">Login</Button>
                    </Link>
                    <Link href="/register">
                      <Button variant="primary" className="w-full justify-start">Get Started</Button>
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  )
}

function NavLink({ href, isActive, children, className = '' }: { href: string; isActive: boolean; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'relative px-2 py-2 text-sm font-medium transition-colors duration-fast',
        isActive
          ? 'text-brand-primary'
          : 'text-text-secondary hover:text-text-primary',
        className
      )}
      aria-current={isActive ? 'page' : undefined}
    >
      {children}
      {isActive && (
        <motion.div
          layoutId="active-nav"
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-primary rounded-full"
        />
      )}
    </Link>
  )
}

function UserMenu({ userRole, onSignOut, mobile = false }: { userRole?: string; onSignOut: () => void; mobile?: boolean }) {
  const dashboardHref = userRole === 'seller' ? '/seller/dashboard' : userRole === 'admin' ? '/admin/dashboard' : '/buyer/dashboard'
  const dashboardLabel = userRole === 'seller' ? 'Seller Dashboard' : userRole === 'admin' ? 'Admin Dashboard' : 'Buyer Dashboard'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={cn('gap-2', mobile && 'w-full justify-start')}>
          <Avatar className="h-8 w-8">
            <AvatarFallback />
          </Avatar>
          <span className="hidden sm:inline">{dashboardLabel}</span>
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem asChild>
          <Link href={dashboardHref} className="flex w-full items-center justify-between">
            <span>Dashboard</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/profile" className="flex w-full items-center justify-between">
            <span>Profile</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onSignOut} className="text-error focus:text-error">
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}