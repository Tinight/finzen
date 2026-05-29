import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { createClient } from '@/lib/supabase/server'
import { rateLimit, LIMITS } from '@/lib/rateLimit'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

    // Rate limiting: 15 requests/min por usuário nas APIs de IA
    const rl = rateLimit(`ia:${user.id}`, LIMITS.IA)
    if (!rl.ok) {
      return NextResponse.json(
        { erro: 'muitas_requisicoes', mensagem: `Muitas requisições. Tente novamente em ${rl.retryAfter}s.` },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
      )
    }

    const { mensagem, historico = [] } = await request.json()
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return NextResponse.json({ erro: 'gemini_nao_configurado' }, { status: 500 })

    // Busca dados financeiros reais do usuário
    const hoje = new Date()
    const inicioMes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`
    const inicioAno = `${hoje.getFullYear()}-01-01`

    const [cofresRes, lancMesRes, lancAnoRes, metasRes] = await Promise.all([
      supabase.from('cofres').select('nome,tipo,saldo_atual').eq('user_id', user.id).eq('ativo', true),
      supabase.from('lancamentos').select('valor,natureza,categoria_id,categoria:categorias(nome)').eq('user_id', user.id).gte('data_lancamento', inicioMes),
      supabase.from('lancamentos').select('valor,natureza,data_lancamento,categoria_id,categoria:categorias(nome)').eq('user_id', user.id).gte('data_lancamento', inicioAno),
      supabase.from('metas').select('descricao,valor_meta,tipo').eq('user_id', user.id).eq('ativo', true),
    ])

    const cofres = cofresRes.data || []
    const lancMes = lancMesRes.data || []
    const lancAno = lancAnoRes.data || []
    const metas = metasRes.data || []

    const totalMes = {
      receitas: lancMes.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0),
      gastos: lancMes.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0),
    }

    const porCategoriaMes: Record<string, number> = {}
    lancMes.filter(l => l.natureza === 'saida').forEach((l: any) => {
      const nome = l.categoria?.nome || 'Outros'
      porCategoriaMes[nome] = (porCategoriaMes[nome] || 0) + l.valor
    })

    const patrimonio = cofres.reduce((a, c) => a + c.saldo_atual, 0)

    const contexto = `
DADOS FINANCEIROS REAIS DO USUÁRIO (${hoje.toLocaleDateString('pt-BR')}):

PATRIMÔNIO:
${cofres.map(c => `- ${c.nome} (${c.tipo}): R$${c.saldo_atual.toFixed(2)}`).join('\n')}
Total: R$${patrimonio.toFixed(2)}

MÊS ATUAL:
- Receitas: R$${totalMes.receitas.toFixed(2)}
- Gastos: R$${totalMes.gastos.toFixed(2)}
- Saldo: R$${(totalMes.receitas - totalMes.gastos).toFixed(2)}
- Taxa de poupança: ${totalMes.receitas > 0 ? Math.round(((totalMes.receitas - totalMes.gastos) / totalMes.receitas) * 100) : 0}%

GASTOS POR CATEGORIA (mês atual):
${Object.entries(porCategoriaMes).sort(([,a],[,b]) => b - a).map(([cat, val]) => `- ${cat}: R$${val.toFixed(2)}`).join('\n') || '- Nenhum gasto registrado'}

METAS ATIVAS:
${metas.map(m => `- ${m.descricao} (${m.tipo}): R$${m.valor_meta.toFixed(2)}`).join('\n') || '- Nenhuma meta'}

ANO ATUAL - Total gasto: R$${lancAno.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0).toFixed(2)}
`

    const histTexto = historico.slice(-8).map((h: any) => `${h.de === 'usuario' ? 'Usuário' : 'Assistente'}: ${h.texto}`).join('\n')

    const ai = new GoogleGenerativeAI(apiKey)
    const prompt = `Você é o assistente financeiro do Finzen. Responda perguntas sobre as finanças do usuário usando os dados reais abaixo.
Seja direto, amigável e use os números reais. Se não souber algo, diga que não tem essa informação disponível.
Responda em português, de forma concisa (máximo 3 parágrafos).
Não use markdown com asteriscos ou hashtags — escreva em texto simples.

${contexto}

${histTexto ? `HISTÓRICO:\n${histTexto}\n` : ''}
Usuário: ${mensagem}`

    const model = ai.getGenerativeModel({ model: 'gemini-2.5-flash' })
    const result = await model.generateContent(prompt)
    const resposta = result.response.text()?.trim() || 'Desculpe, não consegui processar sua pergunta.'

    return NextResponse.json({ resposta })
  } catch (error: any) {
    return NextResponse.json({ erro: 'erro_interno', mensagem: error.message }, { status: 500 })
  }
}
