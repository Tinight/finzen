import { createBrowserClient } from '@supabase/ssr'
import { IS_DEMO } from '../mock-data'

export function createClient() {
  if (IS_DEMO) {
    return {
      auth: {
        getUser: async () => ({ data: { user: { id: 'demo-user-001', email: 'demo@finzen.app' } }, error: null }),
        getSession: async () => ({ data: { session: null }, error: null }),
        signOut: async () => ({ error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () => Promise.resolve({ data: [], error: null }),
            single: () => Promise.resolve({ data: null, error: null }),
          }),
          order: () => Promise.resolve({ data: [], error: null }),
        }),
      }),
    } as any
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: {
        name: 'sb-finzen-auth-token',
        path: '/',
        sameSite: 'lax',
        secure: true,
      },
    }
  )
}

