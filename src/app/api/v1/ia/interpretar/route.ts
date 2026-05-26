import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

    const { mensagem, cofres = [], categorias = [] } = await request.json()
    if (!mensagem?.trim()) return NextResponse.json({ erro: 'mensagem_vazia' }, { status: 400 })

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return NextResponse.json({ erro: 'gemini_nao_configurado' }, { status: 500 })

    const genAI = new GoogleGenerativeAI(apiKey)

    const listaCofres = cofres.map((c: any) => `- ${c.nome} (${c.tipo}) [id: ${c.id}]`).join('\n')
    const listaCats = categorias
      .filter((c: any) => c.tipo === 'gasto')
      .map((c: any) => `- ${c.nome} [id: ${c.id}]`).join('\n')

    const hoje = new Date().toISOString().split('T')[0]

    const prompt = `Você é o assistente financeiro do app Finzen. O usuário disse:
"${mensagem}"

COFRES DISPONÍVEIS:
${listaCofres || '(nenhum cadastrado)'}

CATEGORIAS DE GASTO:
${listaCats || '(nenhuma)'}

Analise e responda APENAS JSON válido, sem markdown:
{
  "status": "completo" ou "incompleto",
  "lancamento": {
    "descricao": "descrição curta",
    "valor": 0.00,
    "tipo_movimento": "pix|debito|credito|dinheiro|investimento|transferencia|receita",
    "natureza": "entrada|saida|transferencia",
    "cofre_sugerido_id": "uuid do cofre que melhor casa ou null",
    "cofre_sugerido_nome": "nome ou null",
    "categoria_sugerida_id": "uuid ou null",
    "categoria_sugerida_nome": "nome ou null",
    "data_lancamento": "${hoje}"
  },
  "campo_faltando": "cofre_origem se faltar banco/cartao, ou null",
  "pergunta": "pergunta curta se faltar algo, ou null"
}

REGRAS:
- PIX e débito: natureza saida, precisa cofre banco. Se o banco mencionado existe nos cofres, preencha cofre_sugerido_id.
- Crédito: natureza saida, precisa cofre cartão.
- Dinheiro: natureza saida, procure cofre tipo dinheiro.
- Receita/salário: natureza entrada, cofre_sugerido = banco onde caiu.
- Investimento/aporte: natureza transferencia.
- Se o cofre mencionado pelo usuário JÁ EXISTE na lista, status=completo e preencha o id.
- Se faltar o cofre e não houver na lista, status=incompleto, campo_faltando="cofre_origem", pergunta clara.
- Responda SÓ o JSON.`

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash-latest' })
    const result = await model.generateContent(prompt)
    const texto = result.response.text().trim()
    const limpo = texto.replace(/```json/gi, '').replace(/```/g, '').trim()
    const match = limpo.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('IA retornou formato inválido')

    return NextResponse.json(JSON.parse(match[0]))
  } catch (error: any) {
    console.error('Erro IA:', error)
    return NextResponse.json({ erro: 'erro_interno', mensagem: error.message }, { status: 500 })
  }
}
