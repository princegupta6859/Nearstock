// Shared application types

export interface Category {
  id: string
  name: string
  slug: string
  description: string | null
  icon: string | null
  is_active: boolean
  is_launch_category: boolean
  sort_order: number
}

export interface Profile {
  id: string
  full_name: string
  email: string
  phone: string | null
  role: 'buyer' | 'seller' | 'admin'
  preferred_location: string | null
  preferred_latitude: number | null
  preferred_longitude: number | null
  created_at: string
}

export interface SellerBusiness {
  id: string
  owner_id: string
  business_name: string
  description: string | null
  phone: string
  whatsapp: string | null
  address: string
  city: string
  state: string
  latitude: number | null
  longitude: number | null
  verification_status: 'pending' | 'approved' | 'rejected' | 'suspended'
  business_hours: Record<string, { open: string; close: string; closed: boolean }> | null
  logo_url: string | null
  store_images: string[]
  verification_documents: string[]
  rejection_reason: string | null
  created_at: string
}

export interface ProductRequest {
  id: string
  buyer_id: string
  product_name: string
  category_id: string
  quantity: number | null
  unit: string | null
  brand_preference: string | null
  specifications: string | null
  description: string | null
  image_url: string | null
  location_text: string
  latitude: number
  longitude: number
  radius_km: number
  status: 'submitted' | 'sent_to_sellers' | 'responding' | 'offers_received' | 'no_response' | 'expired' | 'cancelled'
  created_at: string
updated_at: string | null
expires_at: string | null
  // Joined data
  category?: Category
  response_count?: number
}

export interface RequestRecipient {
  id: string
  request_id: string
  seller_id: string
  delivery_status: string
  response_status: 'pending' | 'offer_received' | 'alternative_offered' | 'rejected' | 'no_response'
  distance_km: number | null
  notified_at: string
  responded_at: string | null
  // Joined
  seller_business?: SellerBusiness
}

export interface SellerResponse {
  id: string
  request_id: string
  seller_id: string
  response_type: 'exact_match' | 'alternative'
  is_exact_match: boolean
  product_name: string
  price: number | null
  available_quantity: number | null
  brand: string | null
  specifications: string | null
  notes: string | null
  availability_status: 'in_stock' | 'limited_stock' | 'needs_confirmation'
  contact_clicks: number
  confirmed_at: string
  created_at: string
  // Joined
  seller_business?: SellerBusiness
  distance_km?: number | null
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  notification_type: string
  related_request_id: string | null
  is_read: boolean
  created_at: string
}

export interface AdminSetting {
  id: string
  setting_key: string
  setting_value: unknown
  description: string | null
  updated_at: string
}