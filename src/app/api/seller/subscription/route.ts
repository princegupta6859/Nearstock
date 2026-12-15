import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

async function getSellerContext() {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { error: 'You must be logged in.', status: 401 as const }
  }

  const { data: business, error: businessError } = await supabase
    .from('seller_businesses')
    .select('id, business_name, verification_status')
    .eq('owner_id', user.id)
    .maybeSingle()

  if (businessError) throw businessError

  if (!business) {
    return { error: 'Seller business not found.', status: 404 as const }
  }

  return { user, business }
}

function getPeriodEnd(start: Date, billingCycle: string) {
  const end = new Date(start)

  if (billingCycle === 'monthly') {
    end.setDate(end.getDate() + 30)
  } else {
    end.setFullYear(end.getFullYear() + 1)
  }

  return end
}

export async function GET() {
  try {
    const context = await getSellerContext()

    if ('error' in context) {
      return NextResponse.json(
        { error: context.error },
        { status: context.status }
      )
    }

    const adminClient = createAdminClient()

    const { data: subscription, error } = await adminClient
      .from('seller_subscriptions')
      .select('*')
      .eq('seller_id', context.business.id)
      .maybeSingle()

    if (error) throw error

    return NextResponse.json({
      business: context.business,
      subscription,
      pricing: {
        monthly: 499,
        yearly: 4990,
        currency: 'INR',
      },
    })
  } catch (error) {
    console.error('Fetch subscription error:', error)

    return NextResponse.json(
      { error: 'Unable to load subscription details.' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const context = await getSellerContext()

    if ('error' in context) {
      return NextResponse.json(
        { error: context.error },
        { status: context.status }
      )
    }

    if (context.business.verification_status !== 'approved') {
      return NextResponse.json(
        { error: 'Your business must be approved before activating a subscription.' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const billingCycle = body.billing_cycle

    if (!['monthly', 'yearly'].includes(billingCycle)) {
      return NextResponse.json(
        { error: 'Choose a valid billing cycle.' },
        { status: 400 }
      )
    }

    const now = new Date()
    const periodEnd = getPeriodEnd(now, billingCycle)
    const adminClient = createAdminClient()

    const { data: subscription, error } = await adminClient
      .from('seller_subscriptions')
      .upsert(
        {
          seller_id: context.business.id,
          plan_name: 'NearStock Pro',
          billing_cycle: billingCycle,
          status: 'demo_active',
          is_demo: true,
          cancel_at_period_end: false,
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
          updated_at: now.toISOString(),
        },
        { onConflict: 'seller_id' }
      )
      .select('*')
      .single()

    if (error) throw error

    return NextResponse.json({
      success: true,
      demo: true,
      message: 'NearStock Pro demo activated. No payment was collected.',
      subscription,
    })
  } catch (error) {
    console.error('Demo subscription activation error:', error)

    return NextResponse.json(
      { error: 'Unable to activate demo subscription.' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await getSellerContext()

    if ('error' in context) {
      return NextResponse.json(
        { error: context.error },
        { status: context.status }
      )
    }

    const body = await request.json()
    const action = body.action
    const adminClient = createAdminClient()

    const { data: currentSubscription, error: fetchError } =
      await adminClient
        .from('seller_subscriptions')
        .select('*')
        .eq('seller_id', context.business.id)
        .maybeSingle()

    if (fetchError) throw fetchError

    if (!currentSubscription) {
      return NextResponse.json(
        { error: 'No subscription was found.' },
        { status: 404 }
      )
    }

    const now = new Date()
    const periodEnd = currentSubscription.current_period_end
      ? new Date(currentSubscription.current_period_end)
      : null

    const hasAccess =
      ['active', 'demo_active'].includes(currentSubscription.status) &&
      periodEnd !== null &&
      periodEnd.getTime() > now.getTime()

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Your active subscription is required for this action.' },
        { status: 403 }
      )
    }

    let updates: Record<string, unknown>
    let message: string

    if (action === 'change_plan') {
      const billingCycle = body.billing_cycle

      if (!['monthly', 'yearly'].includes(billingCycle)) {
        return NextResponse.json(
          { error: 'Choose a valid billing cycle.' },
          { status: 400 }
        )
      }

      if (currentSubscription.cancel_at_period_end) {
        return NextResponse.json(
          { error: 'Resume your subscription before changing the plan.' },
          { status: 400 }
        )
      }

      if (billingCycle === currentSubscription.billing_cycle) {
        return NextResponse.json(
          { error: 'You are already using this billing cycle.' },
          { status: 400 }
        )
      }

      const newPeriodEnd = getPeriodEnd(now, billingCycle)

      updates = {
        billing_cycle: billingCycle,
        current_period_start: now.toISOString(),
        current_period_end: newPeriodEnd.toISOString(),
        cancel_at_period_end: false,
        updated_at: now.toISOString(),
      }

      message = 'Demo plan changed successfully. No payment was collected.'
    } else if (action === 'cancel_subscription') {
      if (currentSubscription.cancel_at_period_end) {
        return NextResponse.json(
          { error: 'Your subscription is already scheduled for cancellation.' },
          { status: 400 }
        )
      }

      updates = {
        cancel_at_period_end: true,
        updated_at: now.toISOString(),
      }

      message = 'Cancellation scheduled. Your access will continue until the current period ends.'
    } else if (action === 'resume_subscription') {
      if (!currentSubscription.cancel_at_period_end) {
        return NextResponse.json(
          { error: 'Your subscription is not scheduled for cancellation.' },
          { status: 400 }
        )
      }

      updates = {
        cancel_at_period_end: false,
        updated_at: now.toISOString(),
      }

      message = 'Your subscription cancellation has been reversed.'
    } else {
      return NextResponse.json(
        { error: 'Invalid subscription action.' },
        { status: 400 }
      )
    }

    const { data: subscription, error: updateError } = await adminClient
      .from('seller_subscriptions')
      .update(updates)
      .eq('seller_id', context.business.id)
      .select('*')
      .single()

    if (updateError) throw updateError

    return NextResponse.json({
      success: true,
      message,
      subscription,
    })
  } catch (error) {
    console.error('Update subscription error:', error)

    return NextResponse.json(
      { error: 'Unable to update subscription.' },
      { status: 500 }
    )
  }
}
