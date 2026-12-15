
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // 1. Verify logged-in user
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

    // 2. Verify admin role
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

    // 3. Validate target ID
    const targetId = params.id

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId)) {
      return NextResponse.json(
        { error: 'Invalid user ID.' },
        { status: 400 }
      )
    }

    // 4. Protect admin accounts
    const { data: targetProfile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', targetId)
      .single()

    if (profileError || !targetProfile) {
      return NextResponse.json(
        { error: 'User not found.' },
        { status: 404 }
      )
    }

    if (targetProfile.role === 'admin') {
      return NextResponse.json(
        { error: 'Admin accounts cannot be managed here.' },
        { status: 403 }
      )
    }

    // 5. Reactivate account
    const adminClient = createAdminClient()

    const { error: reactivateError } =
      await adminClient.auth.admin.updateUserById(targetId, {
        ban_duration: 'none',
      })

    if (reactivateError) throw reactivateError

// 6. Record the reactivation in the audit log
const { error: auditError } = await adminClient
  .from('audit_logs')
  .insert({
    admin_id: user.id,
    action: 'user_reactivated',
    entity_type: 'user',
    entity_id: targetId,
    details: {
      message: 'User account reactivated by admin.',
    },
  })

if (auditError) {
  console.error('Reactivation audit log error:', auditError)
}

return NextResponse.json({
  success: true,
  auditLogged: !auditError,
  message: auditError
    ? 'User reactivated, but audit log could not be saved.'
    : 'User reactivated successfully.',
})
  } catch (error) {
    console.error('User reactivation error:', error)

    return NextResponse.json(
      { error: 'Unable to reactivate user.' },
      { status: 500 }
    )
  }
}
