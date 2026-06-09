import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

type CookieToSet = { name: string; value: string; options?: CookieOptions }

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname
  const isCallbackPage = path.startsWith('/auth/callback')
  const isResetPage = path.startsWith('/auth/reset')
  const isApiRoute = path.startsWith('/api')

  // Retorna diretamente para rotas de API, callback ou reset de senha do OAuth para evitar interferência nos cookies e no PKCE
  if (isApiRoute || isCallbackPage || isResetPage) {
    return NextResponse.next()
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
      cookieOptions: {
        name: 'sb-finzen-auth-token',
        path: '/',
        sameSite: 'lax',
        secure: true,
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const isAuthPage = path.startsWith('/auth')

  if (!user && !isAuthPage) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }
  if (user && path === '/auth/login') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|auth/callback|auth/reset|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
