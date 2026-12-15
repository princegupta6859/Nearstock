import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  try {
    // Authenticate the buyer
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'You must be signed in to submit a request.' },
        { status: 401 }
      )
    }

    const body = await request.json()

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { error: 'Invalid request data.' },
        { status: 400 }
      )
    }

    const {
      product_name,
      category_id,
      quantity,
      unit,
      brand_preference,
      specifications,
      image_url,
      location_text,
      latitude,
      longitude,
      radius_km,
    } = body

    // Validate required fields
    if (
      typeof product_name !== 'string' ||
      !product_name.trim() ||
      typeof category_id !== 'string' ||
      !category_id.trim() ||
      typeof unit !== 'string' ||
      !unit.trim() ||
      typeof location_text !== 'string' ||
      !location_text.trim()
    ) {
      return NextResponse.json(
        { error: 'Please provide all required request details.' },
        { status: 400 }
      )
    }

    // Validate numeric fields
    if (
      typeof quantity !== 'number' ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      typeof latitude !== 'number' ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      typeof longitude !== 'number' ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180 ||
      typeof radius_km !== 'number' ||
      !Number.isFinite(radius_km) ||
      radius_km <= 0 ||
      radius_km > 50
    ) {
      return NextResponse.json(
        { error: 'Please provide valid quantity, location and search radius.' },
        { status: 400 }
      )
    }

    // Insert only explicitly permitted fields.
    // buyer_id is always taken from the authenticated session.
    const adminClient = createAdminClient()

    const { data, error } = await adminClient
      .from('product_requests')
      .insert({
        buyer_id: user.id,
        product_name: product_name.trim(),
        category_id,
        quantity,
        unit: unit.trim(),
        brand_preference: brand_preference ?? null,
        specifications: specifications ?? null,
        image_url: image_url ?? null,
        location_text: location_text.trim(),
        latitude,
        longitude,
        radius_km,
      })
      .select()
      .single()

    if (error) {
      console.error('Product request creation error:', error)
      return NextResponse.json(
        { error: 'Unable to create product request.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, request: data })
  } catch (error) {
    console.error('Request creation API error:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred.' },
      { status: 500 }
    )
  }
}
