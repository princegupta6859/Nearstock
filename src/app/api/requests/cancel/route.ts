import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const cancellableStatuses = [
  'submitted',
  'sent_to_sellers',
  'responding',
  'offers_received',
  'no_response',
]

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

    const body = await request.json()
    const { request_id } = body

    if (typeof request_id !== 'string' || !request_id.trim()) {
      return NextResponse.json(
        { error: 'Invalid request ID.' },
        { status: 400 }
      )
    }

    const { data: productRequest, error: requestError } = await supabase
      .from('product_requests')
      .select('id, status, expires_at')
      .eq('id', request_id)
      .eq('buyer_id', user.id)
      .maybeSingle()

    if (requestError) throw requestError

    if (!productRequest) {
      return NextResponse.json(
        { error: 'Request not found or access denied.' },
        { status: 404 }
      )
    }

    if (
      !cancellableStatuses.includes(productRequest.status) ||
      new Date(productRequest.expires_at).getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: 'This request can no longer be cancelled.' },
        { status: 400 }
      )
    }

    const adminClient = createAdminClient()

    const { error: updateError } = await adminClient
      .from('product_requests')
      .update({
        status: 'cancelled',
        updated_at: new Date().toISOString(),
      })
      .eq('id', request_id)
      .eq('buyer_id', user.id)

    if (updateError) throw updateError

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Request cancellation error:', error)

    return NextResponse.json(
      { error: 'Unable to cancel request.' },
      { status: 500 }
    )
  }
}
