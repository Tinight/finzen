import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

    const { mensagem, cofres = [], categorias = [] } = await request.json()
    if (!mensagem?.trim()) return NextResponse.json({ erro: 'mensagem_vazia' }, { status: 400 })

    const listaCofresTxt = cofres.map((c: any) => `- ${c.nome} (${c.tipo}) [id: ${c.id}]`).join('\n')
    const listaCatsTxt   = categorias.filter((c: any) => c.tipo === 'gasto').map((c: any) => `- ${c.nome} [id: ${c.id}]`).join('\n')

    const prompt = `Você é o assistente financeiro do app Finzen. O usuário enviou esta mensagem:
"${mensagem}"

Cofres disponíveis:
${listaCofresTxt || '(nenhum cadastrado)'}

Categorias de gasto disponíveis:
${listaCatsTxt || '(nenhuma cadastrada)'}

Analise a mensagem e extraia as informações do lançamento financeiro.
Responda APENAS com JSON neste formato exato:

{
  "status": "completo" ou "incompleto",
  "lancamento": {
    "descricao": "descrição curta do que foi",
    "valor": 0.00,
    "tipo_movimento": "pix|debito|credito|dinheiro|investimento|transferencia|receita",
    "natureza": "entrada|saida|transferencia",
    "cofre_sugerido_id": "uuid do cofre ou null",
    "cofre_sugerido_nome": "nome do cofre ou null",
    "categoria_sugerida_id": "uuid da categoria ou null",
    "categoria_sugerida_nome": "nome da categoria ou null",
    "data_lancamento": "YYYY-MM-DD (hoje se não informado)"
  },
  "campo_faltando": "qual campo falta ou null",
  "pergunta": "pergunta ao usuário se faltar algo ou null"
}

Regras importantes:
- Todo lançamento PRECISA de cofre de origem (exceto receita que vai para um cofre destino)
- PIX e débito sempre precisam informar qual banco
- Crédito sempre precisa informar qual cartão
- Dinheiro físico: cofre = Carteira (se existir)
- Investimento: cofre_origem = banco, cofre_destino = corretora
- Se faltar informação obrigatória, status = "incompleto" e informe campo_faltando e pergunta
- Data de hoje: ${new Date().toISOString().split('T')[0]}`

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 800,
      messages: [{ role: 'user', content: prompt }]
    })

    const texto = response.content[0].type === 'text' ? response.content[0].text : ''
    const jsonMatch = texto.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('IA retornou formato inválido')

    const resultado = JSON.parse(jsonMatch[0])
    return NextResponse.json(resultado)

  } catch (error: any) {
    console.error('Erro IA:', error)
    return NextResponse.json({ erro: 'erro_interno', mensagem: error.message }, { status: 500 })
  }
}
