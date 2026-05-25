import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Listar lançamentos
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { data, error } = await supabase
    .from('lancamentos')
    .select(`
      *,
      cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone),
      cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone),
      categoria:categorias(id,nome,icone,cor)
    `)
    .order('data_lancamento', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ lancamentos: data || [] })
}

// Criar lançamento
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const {
    descricao, valor, tipo_movimento, natureza,
    cofre_origem_id, cofre_destino_id, categoria_id,
    data_lancamento, observacao, origem_registro,
  } = body

  if (!descricao || !valor || !tipo_movimento || !natureza) {
    return NextResponse.json({ erro: 'Campos obrigatórios faltando' }, { status: 400 })
  }

  const { data: lancamento, error } = await supabase
    .from('lancamentos')
    .insert({
      user_id: user.id,
      descricao,
      valor: Number(valor),
      tipo_movimento,
      natureza,
      cofre_origem_id: cofre_origem_id || null,
      cofre_destino_id: cofre_destino_id || null,
      categoria_id: categoria_id || null,
      data_lancamento: data_lancamento || new Date().toISOString().split('T')[0],
      observacao: observacao || null,
      origem_registro: origem_registro || 'app',
    })
    .select(`
      *,
      cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone),
      cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone),
      categoria:categorias(id,nome,icone,cor)
    `)
    .single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ lancamento })
}
