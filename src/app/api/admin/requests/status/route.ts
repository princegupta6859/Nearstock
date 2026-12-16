import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// This route reads the authenticated user's cookies and must run dynamically.
export const dynamic = 'force-dynamic'

const allowedStatuses = [
  'submitted',
  'sent_to_sellers',
  'responding',
  'offers_received',
  'no_response',
  'expired',
  'cancelled',
] as const

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'You must be logged in.' },
        { status: 401 }
      )
    }

    const { data: isAdmin, error: roleError } = await supabase.rpc(
      'has_role',
      { role: 'admin' }
    )

    if (roleError || !isAdmin) {
      return NextResponse.json(
        { error: 'Admin permission required.' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { request_id, status } = body

    if (
      typeof request_id !== 'string' ||
      !request_id.trim() ||
      typeof status !== 'string' ||
      !allowedStatuses.includes(status as (typeof allowedStatuses)[number])
    ) {
      return NextResponse.json(
        { error: 'Invalid request ID or status.' },
        { status: 400 }
      )
    }

    const adminClient = createAdminClient()

    const { data, error } = await adminClient
      .from('product_requests')
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', request_id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ request: data })
  } catch (error) {
    console.error('Request status update error:', error)

    return NextResponse.json(
      { error: 'Unable to update request status.' },
      { status: 500 }
    )
  }
}
