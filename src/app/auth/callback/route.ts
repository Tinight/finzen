import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Redireciona o usuário para o dashboard após login bem-sucedido
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Em caso de erro, redireciona de volta ao login com um parâmetro de erro
  return NextResponse.redirect(`${origin}/auth/login?error=oauth_error`)
}
