
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  try {
    // 1. Verify the logged-in user
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // 2. Validate the request ID
    const body = (await request.json().catch(() => null)) as {
      request_id?: unknown
    } | null

    const requestId =
      typeof body?.request_id === 'string'
        ? body.request_id.trim()
        : ''

    if (!requestId) {
      return NextResponse.json(
        { error: 'Valid request_id required' },
        { status: 400 }
      )
    }

    // 3. Verify that this request belongs to the logged-in buyer
    const { data: req, error: reqError } = await supabase
      .from('product_requests')
      .select(
        'id, buyer_id, product_name, status, expires_at'
      )
      .eq('id', requestId)
      .eq('buyer_id', user.id)
      .maybeSingle()

    if (reqError) {
      throw reqError
    }

    if (!req) {
      return NextResponse.json(
        { error: 'Request not found or access denied' },
        { status: 404 }
      )
    }

    // 4. Reject inactive or expired requests
    const expiryTime = req.expires_at
      ? new Date(req.expires_at).getTime()
      : 0

    if (
      ['expired', 'cancelled'].includes(req.status) ||
      !Number.isFinite(expiryTime) ||
      expiryTime <= Date.now()
    ) {
      return NextResponse.json(
        { error: 'Request is no longer active' },
        { status: 400 }
      )
    }

    // 5. Use the privileged client only after ownership verification
    const admin = createAdminClient()

    const { data: matches, error: matchError } = await admin
      .rpc('match_sellers_for_request', {
        request_id: req.id,
      })

    if (matchError) {
      throw matchError
    }

    if (!matches || matches.length === 0) {
      return NextResponse.json({
        success: true,
        notified: 0,
        message: 'No additional matching sellers found',
      })
    }

    // 6. Prepare recipient records
    const recipients = matches.map(
      (match: { seller_id: string; distance_km: number }) => ({
        request_id: req.id,
        seller_id: match.seller_id,
        distance_km: match.distance_km,
        delivery_status: 'notified',
        response_status: 'pending',
        notified_at: new Date().toISOString(),
      })
    )

    // 7. Fetch the matched sellers' owners
    const sellerIds = recipients.map(
  (recipient: { seller_id: string }) => recipient.seller_id
)

    const { data: sellers, error: sellerError } = await admin
      .from('seller_businesses')
      .select('id, owner_id')
      .in('id', sellerIds)

    if (sellerError) {
      throw sellerError
    }

    // 8. Create recipient records
    const { error: insertError } = await admin
      .from('request_recipients')
      .insert(recipients)

    if (insertError) {
      throw insertError
    }

    // 9. Notify the matched sellers
    const notifications = (sellers ?? []).map((seller) => ({
      user_id: seller.owner_id,
      title: 'New product request nearby',
      message: `A customer near you is looking for "${req.product_name}". Respond before it expires.`,
      notification_type: 'new_request',
      related_request_id: req.id,
    }))

    if (notifications.length > 0) {
      const { error: notificationError } = await admin
        .from('notifications')
        .insert(notifications)

      if (notificationError) {
        throw notificationError
      }
    }

    // 10. Change status only when the request was still submitted
    if (req.status === 'submitted') {
      const { error: updateError } = await admin
        .from('product_requests')
        .update({ status: 'sent_to_sellers' })
        .eq('id', req.id)

      if (updateError) {
        throw updateError
      }
    }

    return NextResponse.json({
      success: true,
      notified: recipients.length,
    })
  } catch (error) {
    console.error('Request rematch error:', error)

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Internal server error',
      },
      { status: 500 }
    )
  }
}
