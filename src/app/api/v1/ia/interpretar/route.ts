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

    const { mensagem, cofres = [], categorias = [], historico = [] } = await request.json()
    if (!mensagem?.trim()) return NextResponse.json({ erro: 'mensagem_vazia' }, { status: 400 })

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return NextResponse.json({ erro: 'gemini_nao_configurado' }, { status: 500 })

    const ai = new GoogleGenerativeAI(apiKey)

    const listaCofres = cofres.map((c: any) =>
      `- id: ${c.id} | nome: "${c.nome}" | tipo: ${c.tipo} | saldo: R$${(c.saldo_atual || 0).toFixed(2)}`
    ).join('\n')

    const listaCats = categorias.map((c: any) =>
      `- id: ${c.id} | nome: "${c.nome}" | tipo: ${c.tipo}`
    ).join('\n')

    const bancosDisponiveis = cofres.filter((c: any) => c.tipo === 'banco')
    const cartoesDisponiveis = cofres.filter((c: any) => c.tipo === 'cartao')
    const dinheiroDisponiveis = cofres.filter((c: any) => c.tipo === 'dinheiro')
    const corretorasDisponiveis = cofres.filter((c: any) => c.tipo === 'corretora')

    const hoje = new Date().toISOString().split('T')[0]
    const historicoTexto = historico.length > 0
      ? '\nHISTÓRICO DA CONVERSA:\n' + historico.map((h: any) => `${h.de === 'usuario' ? 'Usuário' : 'IA'}: ${h.texto}`).join('\n')
      : ''

    const prompt = `Você é o assistente financeiro do Finzen.

COFRES DO USUÁRIO:
${listaCofres || '(nenhum)'}

RESUMO POR TIPO:
- Banco: ${bancosDisponiveis.length > 0 ? bancosDisponiveis.map((c: any) => `"${c.nome}" (id:${c.id})`).join(', ') : 'nenhum'}
- Cartão: ${cartoesDisponiveis.length > 0 ? cartoesDisponiveis.map((c: any) => `"${c.nome}" (id:${c.id})`).join(', ') : 'nenhum'}
- Dinheiro: ${dinheiroDisponiveis.length > 0 ? dinheiroDisponiveis.map((c: any) => `"${c.nome}" (id:${c.id})`).join(', ') : 'nenhum'}
- Corretora: ${corretorasDisponiveis.length > 0 ? corretorasDisponiveis.map((c: any) => `"${c.nome}" (id:${c.id})`).join(', ') : 'nenhuma'}

CATEGORIAS:
${listaCats || '(nenhuma)'}

DATA HOJE: ${hoje}
${historicoTexto}

MENSAGEM: "${mensagem}"

REGRAS DE RECORRÊNCIA:
- Se o usuário mencionar "todo mês", "mensalmente", "sempre no dia X", "todo dia X", "todo ano" → é uma RECORRÊNCIA
- Recorrência: gasto ou receita que se repete automaticamente
- Para recorrências: status="recorrencia", preencher dia_vencimento (dia do mês)
- Exemplos: "todo mês pago 800 de aluguel no dia 5" → recorrencia, dia_vencimento=5, valor=800
- Se não mencionar o dia → perguntar qual dia do mês

REGRAS DE PARCELAMENTO (CRÍTICO):
- Se o usuário mencionar "x vezes", "parcelas", "parcelado", "3x", "12x" etc → é um PARCELAMENTO
- Parcelamento: o valor informado é o TOTAL, não a parcela. Ex: "1000 em 3x" = valor_total=1000, num_parcelas=3, valor_parcela=333.33
- Para parcelamentos: status="parcelamento", preencher num_parcelas e valor_parcela
- Parcelamentos SEMPRE usam cartão de crédito (tipo="cartao")
- Se identificou parcelamento mas não tem categoria → status="aguardando_categoria" com opcoes das categorias

REGRAS DE COFRE:
- "débito" ou "PIX" → cofre do tipo "banco"
- "crédito" ou "cartão" → cofre do tipo "cartao"
- "dinheiro" → cofre do tipo "dinheiro"
- "receita/salário/recebi" → cofre_destino do tipo "banco"
- Se há 1 cofre do tipo correto → usa direto. Se há 2+ → status="aguardando_cofre"
- Se mencionou nome (ex: "Nubank") → busca na lista pelo nome

CATEGORIZAÇÃO AUTOMÁTICA:
- "supermercado/mercado/feira/ifood/rappi" → Alimentação
- "uber/taxi/gasolina/posto/combustível" → Transporte
- "netflix/spotify/cinema/jogo/steam/disney/série" → Lazer
- "farmácia/remédio/médico/plano/dentista" → Saúde
- "aluguel/condomínio/água/luz/internet/energia" → Moradia
- "faculdade/curso/livro/escola" → Educação
- "roupa/sapato/shopping/vestuário" → Vestuário
- "salário/pagamento recebido" → Salário
- "celular/notebook/tv/eletronico/eletrodoméstico" → Tecnologia/Eletrônicos
- Se NÃO identificar com confiança → categoria_id=null e SE FOR parcelamento: status="aguardando_categoria"

JSON DE RESPOSTA (sem markdown):
{
  "status": "completo" | "parcelamento" | "recorrencia" | "aguardando_tipo" | "aguardando_cofre" | "aguardando_categoria" | "fora_do_escopo",
  "mensagem_ia": "mensagem amigável",
  "lancamento": {
    "descricao": "string",
    "valor": 0.00,
    "tipo_movimento": "pix|debito|credito|dinheiro|investimento|transferencia|receita",
    "natureza": "entrada|saida|transferencia",
    "cofre_origem_id": "uuid ou null",
    "cofre_destino_id": "uuid ou null",
    "categoria_id": "uuid ou null",
    "data_lancamento": "${hoje}",
    "num_parcelas": null,
    "valor_parcela": null,
    "dia_vencimento": null
  },
  "opcoes": []
}

REGRAS DE STATUS:
- "completo": lançamento simples com valor + tipo + cofre preenchidos
- "parcelamento": detectou parcelamento, tem num_parcelas, valor_total, cofre e categoria → pronto para criar parcelamento
- "aguardando_tipo": tem valor mas não sabe débito/crédito/pix
- "aguardando_cofre": 2+ cofres do tipo certo → lista nomes
- "aguardando_categoria": parcelamento identificado mas sem categoria → lista categorias nas opcoes
- "fora_do_escopo": não é financeiro

EXEMPLOS:
- "gastei 1000 no crédito em 3x" + 1 cartão + sem categoria clara → status="aguardando_categoria", opcoes=["Eletrônicos","Vestuário","Saúde",...]
- "gastei 1000 no crédito em 3x em roupas" + 1 cartão → status="parcelamento", valor=1000, num_parcelas=3, valor_parcela=333.33, categoria=Vestuário
- "gastei 50 no débito no mercado" + 1 banco → status="completo"
- "comprei celular 2400 em 12x no nubank" → status="parcelamento", valor=2400, num_parcelas=12, valor_parcela=200, cofre=Nubank

Responda SOMENTE o JSON.`

    const model = ai.getGenerativeModel({ model: 'gemini-2.5-flash' })
    const result = await model.generateContent(prompt)
    const response = result.response

    const texto = response.text()?.trim() || ''
    const limpo = texto.replace(/```json/gi, '').replace(/```/g, '').trim()
    const match = limpo.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('IA retornou formato inválido')

    return NextResponse.json(JSON.parse(match[0]))
  } catch (error: any) {
    console.error('Erro IA:', error)
    return NextResponse.json({ erro: 'erro_interno', mensagem: error.message }, { status: 500 })
  }
}
