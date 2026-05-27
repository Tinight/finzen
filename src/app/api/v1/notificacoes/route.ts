import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ notificacoes: [] })

  const hoje = new Date()
  const inicioMes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`

  const [metasRes, lancRes] = await Promise.all([
    supabase.from('metas').select('*, categoria:categorias(id,nome,icone)').eq('user_id', user.id).eq('ativo', true),
    supabase.from('lancamentos').select('valor,natureza,categoria_id').eq('user_id', user.id).gte('data_lancamento', inicioMes),
  ])

  const metas = metasRes.data || []
  const lancs = lancRes.data || []

  const totalGastos = lancs.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0)
  const totalReceitas = lancs.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0)

  const notificacoes: { tipo: string; titulo: string; mensagem: string; urgente: boolean }[] = []

  for (const meta of metas) {
    if (meta.tipo === 'gasto') {
      let gasto = 0
      if (meta.categoria_id) {
        gasto = lancs.filter(l => l.natureza === 'saida' && l.categoria_id === meta.categoria_id).reduce((a, l) => a + l.valor, 0)
      } else {
        gasto = totalGastos
      }
      const pct = (gasto / meta.valor_meta) * 100
      const cat = (meta.categoria as any)
      const nome = cat?.nome ? `${cat.icone} ${cat.nome}` : 'gastos gerais'
      if (pct >= 100) {
        notificacoes.push({ tipo: 'meta_excedida', titulo: `Meta excedida`, mensagem: `Limite de ${nome} ultrapassado em R$${(gasto - meta.valor_meta).toFixed(2)}`, urgente: true })
      } else if (pct >= 80) {
        notificacoes.push({ tipo: 'meta_alerta', titulo: `Atenção com ${nome}`, mensagem: `Você usou ${Math.round(pct)}% do limite de ${meta.descricao}`, urgente: false })
      }
    }
    if (meta.tipo === 'poupanca') {
      const poupanca = totalReceitas - totalGastos
      if (poupanca >= meta.valor_meta) {
        notificacoes.push({ tipo: 'meta_atingida', titulo: `Meta atingida! 🎉`, mensagem: `Você economizou ${((poupanca / meta.valor_meta) * 100).toFixed(0)}% da meta de poupança`, urgente: false })
      }
    }
  }

  return NextResponse.json({ notificacoes })
}
