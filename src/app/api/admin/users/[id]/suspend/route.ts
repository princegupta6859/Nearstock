
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 1. Verify the logged-in user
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

    // 3. Validate target user ID
    const targetId = params.id

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId)) {
      return NextResponse.json(
        { error: 'Invalid user ID.' },
        { status: 400 }
      )
    }

    // 4. Prevent self-suspension
    if (targetId === user.id) {
      return NextResponse.json(
        { error: 'You cannot suspend your own account.' },
        { status: 400 }
      )
    }

    // 5. Check target account role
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
        { error: 'Admin accounts cannot be suspended here.' },
        { status: 403 }
      )
    }

    // 6. Suspend through Supabase Auth
    const adminClient = createAdminClient()

    const { error: suspendError } =
      await adminClient.auth.admin.updateUserById(targetId, {
        ban_duration: '876000h',
      })

    if (suspendError) throw suspendError

// 7. Record the suspension in the audit log
const { error: auditError } = await adminClient
  .from('audit_logs')
  .insert({
    admin_id: user.id,
    action: 'user_suspended',
    entity_type: 'user',
    entity_id: targetId,
    details: {
      message: 'User account suspended by admin.',
    },
  })

if (auditError) {
  console.error('Suspension audit log error:', auditError)
}

return NextResponse.json({
  success: true,
  auditLogged: !auditError,
  message: auditError
    ? 'User suspended, but audit log could not be saved.'
    : 'User suspended successfully.',
})
  } catch (error) {
    console.error('User suspension error:', error)

    return NextResponse.json(
      { error: 'Unable to suspend user.' },
      { status: 500 }
    )
  }
}
