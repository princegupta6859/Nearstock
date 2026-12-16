import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// This route reads the authenticated user's cookies and must run dynamically.
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    // Verify the logged-in user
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

    // Verify admin permission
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

    // Fetch account suspension status using the server-only admin client
    const adminClient = createAdminClient()
    const { data, error } = await adminClient.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    })

    if (error) throw error

    const users = data.users.map((authUser) => ({
      id: authUser.id,
      banned_until: authUser.banned_until ?? null,
    }))

    return NextResponse.json({ users })
  } catch (error) {
    console.error('User status fetch error:', error)
    return NextResponse.json(
      { error: 'Unable to fetch account statuses.' },
      { status: 500 }
    )
  }
}
