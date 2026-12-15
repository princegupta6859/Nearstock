'use client'

// Demo data for when Supabase is not configured
// Clearly labeled as illustrative only - never presented as real data

export const DEMO_CATEGORIES = [
  { id: '1', name: 'Hardware & Plumbing', slug: 'hardware-plumbing', description: 'Pipes, fittings, valves, sanitary ware and hardware supplies.', icon: 'Wrench', is_active: true, is_launch_category: true, sort_order: 1 },
  { id: '2', name: 'Electrical', slug: 'electrical', description: 'Wiring, switches, lighting, breakers and electrical fittings.', icon: 'Zap', is_active: false, is_launch_category: false, sort_order: 2 },
  { id: '3', name: 'Automobile Parts', slug: 'automobile-parts', description: 'Spare parts, accessories and consumables for all vehicles.', icon: 'Car', is_active: false, is_launch_category: false, sort_order: 3 },
  { id: '4', name: 'Industrial Supplies', slug: 'industrial-supplies', description: 'Industrial equipment, raw materials and maintenance supplies.', icon: 'Factory', is_active: false, is_launch_category: false, sort_order: 4 },
  { id: '5', name: 'Tools & Machinery', slug: 'tools-machinery', description: 'Power tools, hand tools and machinery for professionals.', icon: 'Hammer', is_active: false, is_launch_category: false, sort_order: 5 },
  { id: '6', name: 'Construction Materials', slug: 'construction-materials', description: 'Cement, steel, tiles, paints and building materials.', icon: 'Building2', is_active: false, is_launch_category: false, sort_order: 6 },
] as const

export const DEMO_SELLERS = [
  {
    id: 's1', business_name: 'Sharma Hardware & Pipes', description: 'Leading supplier of CPVC, UPVC pipes and fittings. Authorised dealer for Astral, Ashirvad, Finolex.',
    phone: '+91 98765 43210', whatsapp: '+91 98765 43210',
    address: 'Shop 12, Market Road, Alpha-1, Greater Noida',
    city: 'Greater Noida', state: 'Uttar Pradesh',
    latitude: 28.4744, longitude: 77.5040,
    verification_status: 'approved',
    business_hours: { mon: { open: '09:00', close: '20:00', closed: false }, tue: { open: '09:00', close: '20:00', closed: false }, wed: { open: '09:00', close: '20:00', closed: false }, thu: { open: '09:00', close: '20:00', closed: false }, fri: { open: '09:00', close: '20:00', closed: false }, sat: { open: '09:00', close: '20:00', closed: false }, sun: { open: '10:00', close: '18:00', closed: true } },
    logo_url: null, store_images: [], verification_documents: [],
    categories: ['hardware-plumbing'],
  },
  {
    id: 's2', business_name: 'Gupta Sanitary Ware', description: 'Complete bathroom solutions - tiles, sanitary ware, CPVC/UPVC fittings. 15 years experience.',
    phone: '+91 98765 43211', whatsapp: '+91 98765 43211',
    address: 'Shop 45, Commercial Complex, Beta-2, Greater Noida',
    city: 'Greater Noida', state: 'Uttar Pradesh',
    latitude: 28.4800, longitude: 77.5100,
    verification_status: 'approved',
    business_hours: { mon: { open: '09:30', close: '19:30', closed: false }, tue: { open: '09:30', close: '19:30', closed: false }, wed: { open: '09:30', close: '19:30', closed: false }, thu: { open: '09:30', close: '19:30', closed: false }, fri: { open: '09:30', close: '19:30', closed: false }, sat: { open: '09:30', close: '19:30', closed: false }, sun: { open: '10:00', close: '17:00', closed: true } },
    logo_url: null, store_images: [], verification_documents: [],
    categories: ['hardware-plumbing'],
  },
  {
    id: 's3', business_name: 'Verma Pipes & Fittings', description: 'Stockist of all major pipe brands. Specialised in agricultural and industrial piping.',
    phone: '+91 98765 43212', whatsapp: null,
    address: 'Shop 8, Industrial Area, Site IV, Greater Noida',
    city: 'Greater Noida', state: 'Uttar Pradesh',
    latitude: 28.4600, longitude: 77.4900,
    verification_status: 'approved',
    business_hours: { mon: { open: '09:00', close: '20:00', closed: false }, tue: { open: '09:00', close: '20:00', closed: false }, wed: { open: '09:00', close: '20:00', closed: false }, thu: { open: '09:00', close: '20:00', closed: false }, fri: { open: '09:00', close: '20:00', closed: false }, sat: { open: '09:00', close: '20:00', closed: false }, sun: { open: '10:00', close: '18:00', closed: true } },
    logo_url: null, store_images: [], verification_documents: [],
    categories: ['hardware-plumbing'],
  },
] as const

// Helper to detect demo mode
export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false
  return !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL === 'https://your-project-ref.supabase.co'
}

// Demo banner component for pages
export const DEMO_NOTICE = '🧪 Demo mode — using illustrative data. Configure Supabase to enable real backend.'