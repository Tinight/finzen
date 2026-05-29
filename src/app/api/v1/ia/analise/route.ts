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

    const { mes, ano, lancamentos, categorias, cofres } = await request.json()

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return NextResponse.json({ erro: 'gemini_nao_configurado' }, { status: 500 })

    const ai = new GoogleGenerativeAI(apiKey)

    const totalReceitas = lancamentos.filter((l: any) => l.natureza === 'entrada').reduce((a: number, l: any) => a + l.valor, 0)
    const totalGastos = lancamentos.filter((l: any) => l.natureza === 'saida').reduce((a: number, l: any) => a + l.valor, 0)
    const saldo = totalReceitas - totalGastos
    const taxaPoup = totalReceitas > 0 ? Math.round((saldo / totalReceitas) * 100) : 0

    // Agrupa por categoria
    const porCat: Record<string, number> = {}
    lancamentos.filter((l: any) => l.natureza === 'saida').forEach((l: any) => {
      const nome = l.categoria?.nome || 'Outros'
      porCat[nome] = (porCat[nome] || 0) + l.valor
    })
    const topCats = Object.entries(porCat).sort(([,a],[,b]) => b - a).slice(0, 5)
      .map(([nome, valor]) => `${nome}: R$${valor.toFixed(2)}`).join(', ')

    const mesesNomes = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

    const prompt = `Você é um consultor financeiro pessoal amigável e direto. Analise os dados financeiros abaixo e gere um relatório conciso em português.

DADOS DE ${mesesNomes[mes - 1]} DE ${ano}:
- Receitas: R$${totalReceitas.toFixed(2)}
- Gastos: R$${totalGastos.toFixed(2)}
- Saldo: R$${saldo.toFixed(2)}
- Taxa de poupança: ${taxaPoup}%
- Top categorias de gasto: ${topCats || 'Nenhum gasto registrado'}
- Total de lançamentos: ${lancamentos.length}

Gere um JSON com esta estrutura exata (sem markdown, só o JSON):
{
  "resumo": "2-3 frases resumindo o mês de forma clara e empática",
  "pontos_positivos": ["ponto 1", "ponto 2"],
  "pontos_atencao": ["ponto 1", "ponto 2"],
  "dicas": ["dica prática 1", "dica prática 2", "dica prática 3"],
  "nota_mes": 7,
  "emoji_mood": "😊"
}

A nota_mes vai de 1 a 10 baseada na saúde financeira. O emoji_mood deve refletir a situação (😊 bom, 😐 neutro, 😟 atenção).`

    const model = ai.getGenerativeModel({ model: 'gemini-2.5-flash' })
    const result = await model.generateContent(prompt)
    const response = result.response

    const texto = response.text()?.trim() || ''
    const limpo = texto.replace(/```json/gi, '').replace(/```/g, '').trim()
    const match = limpo.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('IA retornou formato inválido')

    return NextResponse.json(JSON.parse(match[0]))
  } catch (error: any) {
    console.error('Erro análise IA:', error)
    return NextResponse.json({ erro: 'erro_interno', mensagem: error.message }, { status: 500 })
  }
}
