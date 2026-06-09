import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const next = searchParams.get('next') ?? '/dashboard'

  // Se o Google retornou erro direto
  if (error) {
    console.error('OAuth error from Google:', error, searchParams.get('error_description'))
    return NextResponse.redirect(`${origin}/auth/login?erro=oauth&detalhe=${error}`)
  }

  if (code) {
    try {
      const supabase = await createClient()
      const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
      
      if (exchangeError) {
        console.error('Exchange error:', exchangeError.message)
        return NextResponse.redirect(`${origin}/auth/login?erro=oauth`)
      }
      
      if (data.session) {
        return NextResponse.redirect(`${origin}${next}`)
      }
    } catch (err) {
      console.error('Callback exception:', err)
    }
  }

  // Em caso de erro generico, redireciona de volta ao login
  return NextResponse.redirect(`${origin}/auth/login?erro=oauth`)
}
