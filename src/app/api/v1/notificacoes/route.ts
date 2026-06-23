import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { IS_DEMO } from '@/lib/mock-data'

// Cache server-side por 2 minutos (o Vercel vai cachear a resposta)
export const revalidate = 120

export async function GET() {
  if (IS_DEMO) {
    return NextResponse.json({
      notificacoes: [
        { titulo: 'Fatura fechando', mensagem: 'Sua fatura do cartão Nubank Gold fecha em 3 dias.', urgente: true },
        { titulo: 'Meta alcançada', mensagem: 'Parabéns! Você atingiu 80% da sua meta de Viagem!', urgente: false }
      ]
    })
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ notificacoes: [] })

  const hoje = new Date()
  const inicioMes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`

  // 3 queries em paralelo em vez de 5
  const [metasRes, lancRes, agendaRes] = await Promise.all([
    supabase.from('metas')
      .select('id,tipo,descricao,valor_meta,categoria_id,categoria:categorias(id,nome,icone)')
      .eq('user_id', user.id).eq('ativo', true),
    supabase.from('lancamentos')
      .select('valor,natureza,categoria_id')
      .eq('user_id', user.id).gte('data_lancamento', inicioMes),
    // Busca recorrências, financiamentos e parcelamentos em paralelo numa query só via union simulado
    Promise.all([
      supabase.from('recorrencias').select('id,descricao,valor,natureza,proxima_data').eq('user_id', user.id).eq('ativo', true),
      supabase.from('financiamentos').select('id,descricao,valor_parcela,dia_vencimento').eq('user_id', user.id).eq('ativo', true),
      supabase.from('parcelamentos').select('id,descricao,valor_parcela,num_parcelas,parcelas_pagas').eq('user_id', user.id).eq('ativo', true),
    ])
  ])

  const [recRes, finRes, parcelRes] = agendaRes
  const metas = metasRes.data || []
  const lancs = lancRes.data || []
  const recorrencias = recRes.data || []
  const financiamentos = finRes.data || []
  const parcelamentos = parcelRes.data || []

  const totalGastos = lancs.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0)
  const totalReceitas = lancs.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0)
  const notificacoes: { tipo: string; titulo: string; mensagem: string; urgente: boolean }[] = []

  // Metas
  for (const meta of metas) {
    if (meta.tipo === 'gasto') {
      const gasto = meta.categoria_id
        ? lancs.filter(l => l.natureza === 'saida' && l.categoria_id === meta.categoria_id).reduce((a, l) => a + l.valor, 0)
        : totalGastos
      const pct = (gasto / meta.valor_meta) * 100
      const cat = meta.categoria as any
      const nome = cat?.nome ? `${cat.icone} ${cat.nome}` : 'gastos gerais'
      if (pct >= 100) notificacoes.push({ tipo: 'meta_excedida', titulo: 'Meta excedida', mensagem: `Limite de ${nome} ultrapassado em R$${(gasto - meta.valor_meta).toFixed(2)}`, urgente: true })
      else if (pct >= 80) notificacoes.push({ tipo: 'meta_alerta', titulo: `Atenção com ${nome}`, mensagem: `${Math.round(pct)}% do limite de ${meta.descricao} utilizado`, urgente: false })
    }
    if (meta.tipo === 'poupanca' && totalReceitas - totalGastos >= meta.valor_meta) {
      notificacoes.push({ tipo: 'meta_atingida', titulo: 'Meta atingida! 🎉', mensagem: `Meta de poupança ${meta.descricao} conquistada!`, urgente: false })
    }
  }

  // Recorrências
  for (const rec of recorrencias) {
    const proxima = new Date(rec.proxima_data + 'T00:00:00')
    const diffDias = Math.ceil((proxima.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDias < 0) notificacoes.push({ tipo: 'recorrencia_vencida', titulo: 'Recorrência vencida', mensagem: `"${rec.descricao}" venceu há ${Math.abs(diffDias)}d — R$${rec.valor.toFixed(2)}`, urgente: true })
    else if (diffDias <= 3) notificacoes.push({ tipo: 'recorrencia_vencendo', titulo: 'Recorrência vence em breve', mensagem: `"${rec.descricao}" vence ${diffDias === 0 ? 'hoje' : `em ${diffDias}d`} — R$${rec.valor.toFixed(2)}`, urgente: diffDias === 0 })
  }

  // Financiamentos
  for (const fin of financiamentos) {
    const diaHoje = hoje.getDate()
    const diffDias = fin.dia_vencimento >= diaHoje ? fin.dia_vencimento - diaHoje : Math.round((new Date(hoje.getFullYear(), hoje.getMonth() + 1, fin.dia_vencimento).getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDias <= 5) notificacoes.push({ tipo: 'financiamento_vencendo', titulo: 'Parcela de financiamento', mensagem: `"${fin.descricao}" vence dia ${fin.dia_vencimento} — R$${fin.valor_parcela.toFixed(2)}`, urgente: diffDias <= 1 })
  }

  // Parcelamentos (última parcela)
  for (const p of parcelamentos) {
    if (p.num_parcelas - p.parcelas_pagas === 1) notificacoes.push({ tipo: 'parcelamento_ultima', titulo: 'Última parcela! 🎉', mensagem: `"${p.descricao}" — última parcela de R$${p.valor_parcela.toFixed(2)}`, urgente: false })
  }

  notificacoes.sort((a, b) => (b.urgente ? 1 : 0) - (a.urgente ? 1 : 0))
  return NextResponse.json({ notificacoes }, { headers: { 'Cache-Control': 'private, max-age=120' } })
}
