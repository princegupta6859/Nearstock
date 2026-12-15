'use client'

import { createClient } from '@/lib/supabase/client'
import type {
  Category,
  ProductRequest,
  RequestRecipient,
  SellerResponse,
  Notification,
  SellerBusiness,
  Profile,
} from '@/lib/types'

// ============================================================
// Categories
// ============================================================

export async function fetchCategories(activeOnly = true): Promise<Category[]> {
  const supabase = createClient()
  let query = supabase.from('categories').select('*').order('sort_order')
  if (activeOnly) query = query.eq('is_active', true)
  const { data, error } = await query
  if (error) throw error
  return data as Category[]
}

// ============================================================
// Product requests (buyer)
// ============================================================

export interface NewRequestInput {
  product_name: string
  category_id: string
  quantity: number
  unit: string
  brand_preference?: string | null
  specifications?: string | null
  image_url?: string | null
  location_text: string
  latitude: number
  longitude: number
  radius_km: number
}


export async function createProductRequest(input: NewRequestInput): Promise<ProductRequest> {
  const response = await fetch('/api/requests/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.error || 'Unable to submit request.')
  }

  return result.request as ProductRequest
}

export async function fetchMyRequests(): Promise<ProductRequest[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('product_requests')
    .select(`
      *,
      category:categories(*)
    `)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as ProductRequest[]
}

export async function fetchRequest(id: string): Promise<ProductRequest | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('product_requests')
    .select(`
      *,
      category:categories(*)
    `)
    .eq('id', id)
    .single()
  if (error) return null
  return data as ProductRequest
}

export async function cancelRequest(id: string): Promise<void> {
  const response = await fetch('/api/requests/cancel', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ request_id: id }),
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.error || 'Unable to cancel request.')
  }
}

export async function expandRequestRadius(
  id: string,
  newRadiusKm: number
): Promise<void> {
  const supabase = createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError) throw authError
  if (!user) throw new Error('Not signed in')

  if (!Number.isFinite(newRadiusKm) || newRadiusKm <= 0) {
    throw new Error('Invalid search radius')
  }

  const { data, error } = await supabase
    .from('product_requests')
    .update({ radius_km: newRadiusKm })
    .eq('id', id)
    .eq('buyer_id', user.id)
    .in('status', [
      'submitted',
      'sent_to_sellers',
      'responding',
      'offers_received',
      'no_response',
    ])
    .gt('expires_at', new Date().toISOString())
    .select('id')
    .maybeSingle()

  if (error) throw error

  if (!data) {
    throw new Error('Request not found or no longer active')
  }

  const response = await fetch('/api/requests/rematch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ request_id: id }),
  })

  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new Error(result?.error || 'Could not rematch sellers')
  }
}

// ============================================================
// Recipients & responses
// ============================================================

export async function fetchRequestRecipients(requestId: string): Promise<RequestRecipient[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('request_recipients')
    .select(`
      *,
      seller_business:seller_businesses(*)
    `)
    .eq('request_id', requestId)
  if (error) throw error
  return data as RequestRecipient[]
}

export async function fetchRequestResponses(requestId: string): Promise<SellerResponse[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('seller_responses')
    .select(`
      *,
      seller_business:seller_businesses(*)
    `)
    .eq('request_id', requestId)
  if (error) throw error
  return data as SellerResponse[]
}

export async function fetchSellerResponsesForSeller(): Promise<SellerResponse[]> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { data: business } = await supabase
    .from('seller_businesses')
    .select('id')
    .eq('owner_id', user.id)
    .single()
  if (!business) return []
  const { data, error } = await supabase
    .from('seller_responses')
    .select(`
      *,
      seller_business:seller_businesses(*),
      request:product_requests(product_name, status, expires_at, created_at)
    `)
    .eq('seller_id', business.id)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as SellerResponse[]
}

// ============================================================
// Notifications
// ============================================================

export async function fetchNotifications(): Promise<Notification[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) throw error
  return data as Notification[]
}

export async function markNotificationRead(id: string): Promise<void> {
  const supabase = createClient()
  await supabase.from('notifications').update({ is_read: true }).eq('id', id)
}

export async function markAllNotificationsRead(): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false)
}

export function subscribeToNotifications(
  userId: string,
  onInsert: (notification: Notification) => void
) {
  const supabase = createClient()
  const channel = supabase
    .channel(`notifications-${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => onInsert(payload.new as Notification)
    )
    .subscribe()
  return () => {
    supabase.removeChannel(channel)
  }
}

// ============================================================
// Seller business
// ============================================================

export async function fetchMyBusiness(): Promise<SellerBusiness | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data, error } = await supabase
    .from('seller_businesses')
    .select('*')
    .eq('owner_id', user.id)
    .single()
  if (error) return null
  return data as SellerBusiness
}

export async function upsertMyBusiness(
  values: Partial<SellerBusiness>
): Promise<SellerBusiness> {
  const supabase = createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError) throw authError
  if (!user) throw new Error('Not signed in')

  const { data, error } = await supabase
    .from('seller_businesses')
    .upsert(
      {
        owner_id: user.id,
        ...values,
      },
      {
        onConflict: 'owner_id',
      }
    )
    .select()
    .single()

  if (error) throw error

  return data as SellerBusiness
}

export async function setMyCategories(categoryIds: string[]): Promise<void> {
  const supabase = createClient()
  const business = await fetchMyBusiness()
  if (!business) throw new Error('Business profile not found')
  await supabase.from('seller_categories').delete().eq('seller_id', business.id)
  if (categoryIds.length > 0) {
    await supabase.from('seller_categories').insert(
      categoryIds.map((category_id) => ({ seller_id: business.id, category_id }))
    )
  }
}

export async function fetchMyCategories(): Promise<string[]> {
  const supabase = createClient()
  const business = await fetchMyBusiness()
  if (!business) return []
  const { data } = await supabase
    .from('seller_categories')
    .select('category_id')
    .eq('seller_id', business.id)
  return (data || []).map((d) => d.category_id)
}

export async function fetchMyServiceArea(): Promise<number> {
  const supabase = createClient()
  const business = await fetchMyBusiness()

  if (!business) return 15

  const { data, error } = await supabase
    .from('service_areas')
    .select('radius_km')
    .eq('seller_id', business.id)
    .maybeSingle()

  if (error) throw error

  return data?.radius_km ? Number(data.radius_km) : 15
}

export async function setMyServiceArea(radiusKm: number): Promise<void> {
  const supabase = createClient()
  const business = await fetchMyBusiness()

  if (!business) throw new Error('Business profile not found')

  const { error } = await supabase
    .from('service_areas')
    .upsert(
      {
        seller_id: business.id,
        radius_km: radiusKm,
      },
      {
        onConflict: 'seller_id',
      }
    )

  if (error) throw error
}

// ============================================================
// Seller: incoming requests
// ============================================================

export async function fetchIncomingRequests(): Promise<(RequestRecipient & { request?: ProductRequest })[]> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { data: business } = await supabase
    .from('seller_businesses')
    .select('id')
    .eq('owner_id', user.id)
    .single()
  if (!business) return []
  const { data, error } = await supabase
    .from('request_recipients')
    .select(`
      *,
      request:product_requests(
        *,
        category:categories(*)
      )
    `)
    .eq('seller_id', business.id)
    .order('notified_at', { ascending: false })
  if (error) throw error
  return data as (RequestRecipient & { request?: ProductRequest })[]
}

export async function submitSellerResponse(input: {
  request_id: string
  response_type: 'exact_match' | 'alternative'
  product_name: string
  price?: number | null
  available_quantity?: number | null
  brand?: string | null
  specifications?: string | null
  notes?: string | null
  availability_status: 'in_stock' | 'limited_stock' | 'needs_confirmation'
}): Promise<void> {
  const supabase = createClient()
  const business = await fetchMyBusiness()
  if (!business) throw new Error('Business profile not found')

  const { error } = await supabase.from('seller_responses').insert({
    seller_id: business.id,
    is_exact_match: input.response_type === 'exact_match',
    ...input,
  })
  if (error) throw error
}

export async function rejectRequest(requestId: string): Promise<void> {
  const supabase = createClient()
  const business = await fetchMyBusiness()
  if (!business) throw new Error('Business profile not found')
  const { error } = await supabase
    .from('request_recipients')
    .update({ response_status: 'rejected', responded_at: new Date().toISOString() })
    .eq('request_id', requestId)
    .eq('seller_id', business.id)
  if (error) throw error
}

export async function trackContactClick(responseId: string): Promise<void> {
  const supabase = createClient()
  const { data } = await supabase.rpc('increment_contact_clicks', { response_id: responseId })
  return data
}

// ============================================================
// Profiles
// ============================================================

export async function fetchMyProfile(): Promise<Profile | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  return (data as Profile) || null
}

export async function updateMyProfile(values: Partial<Profile>): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { error } = await supabase.from('profiles').update(values).eq('id', user.id)
  if (error) throw error
}

// ============================================================
// Image upload
// ============================================================

export async function uploadRequestImage(file: File): Promise<string> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')

  const ext = file.name.split('.').pop()
  const path = `${user.id}/${Date.now()}.${ext}`

  const { error } = await supabase.storage
    .from('request-images')
    .upload(path, file, { cacheControl: '3600', upsert: false })
  if (error) throw error

  const { data: { publicUrl } } = supabase.storage.from('request-images').getPublicUrl(path)
  return publicUrl
}

export async function uploadSellerImage(file: File, bucket: 'seller-logos' | 'store-images'): Promise<string> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')

  const ext = file.name.split('.').pop()
  const path = `${user.id}/${Date.now()}.${ext}`

  const { error } = await supabase.storage.from(bucket).upload(path, file)
  if (error) throw error

  const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(path)
  return publicUrl
}