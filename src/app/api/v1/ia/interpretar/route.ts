import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

    const { mensagem, cofres = [], categorias = [], historico = [] } = await request.json()
    if (!mensagem?.trim()) return NextResponse.json({ erro: 'mensagem_vazia' }, { status: 400 })

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return NextResponse.json({ erro: 'gemini_nao_configurado' }, { status: 500 })

    const ai = new GoogleGenAI({ apiKey })

    // Lista detalhada de cofres com saldo para a IA ter mais contexto
    const listaCofres = cofres.map((c: any) =>
      `- id: ${c.id} | nome: "${c.nome}" | tipo: ${c.tipo} | saldo: R$${(c.saldo_atual || 0).toFixed(2)}`
    ).join('\n')

    const listaCats = categorias.map((c: any) =>
      `- id: ${c.id} | nome: "${c.nome}" | tipo: ${c.tipo}`
    ).join('\n')

    // Separa cofres por tipo para facilitar o matching
    const bancosDisponiveis = cofres.filter((c: any) => c.tipo === 'banco')
    const cartoesDisponiveis = cofres.filter((c: any) => c.tipo === 'cartao')
    const dinheiroDisponiveis = cofres.filter((c: any) => c.tipo === 'dinheiro')
    const corretorasDisponiveis = cofres.filter((c: any) => c.tipo === 'corretora')

    const hoje = new Date().toISOString().split('T')[0]

    const historicoTexto = historico.length > 0
      ? '\nHISTÓRICO DA CONVERSA:\n' + historico.map((h: any) => `${h.de === 'usuario' ? 'Usuário' : 'IA'}: ${h.texto}`).join('\n')
      : ''

    const prompt = `Você é o assistente financeiro do Finzen, um app de controle financeiro pessoal.
Responda APENAS sobre finanças pessoais e lançamentos do app.

COFRES CADASTRADOS DO USUÁRIO:
${listaCofres || '(nenhum cofre cadastrado ainda)'}

RESUMO POR TIPO:
- Contas bancárias (banco): ${bancosDisponiveis.length > 0 ? bancosDisponiveis.map((c: any) => `"${c.nome}" (id:${c.id})`).join(', ') : 'nenhuma'}
- Cartões de crédito (cartao): ${cartoesDisponiveis.length > 0 ? cartoesDisponiveis.map((c: any) => `"${c.nome}" (id:${c.id})`).join(', ') : 'nenhum'}
- Dinheiro físico (dinheiro): ${dinheiroDisponiveis.length > 0 ? dinheiroDisponiveis.map((c: any) => `"${c.nome}" (id:${c.id})`).join(', ') : 'nenhum'}
- Corretoras (corretora): ${corretorasDisponiveis.length > 0 ? corretorasDisponiveis.map((c: any) => `"${c.nome}" (id:${c.id})`).join(', ') : 'nenhuma'}

CATEGORIAS DISPONÍVEIS:
${listaCats || '(nenhuma)'}

DATA HOJE: ${hoje}
${historicoTexto}

MENSAGEM ATUAL DO USUÁRIO: "${mensagem}"

REGRAS DE COFRE (CRÍTICO):
- "débito" ou "PIX" → cofre_origem_id = id de um cofre tipo "banco"
- "crédito" ou "cartão" → cofre_origem_id = id de um cofre tipo "cartao"
- "dinheiro" → cofre_origem_id = id de um cofre tipo "dinheiro"
- "receita/salário/recebi" → cofre_destino_id = id de um cofre tipo "banco"
- "investimento" → cofre_origem_id = id de um cofre tipo "banco" ou "corretora"
- Se há apenas 1 cofre do tipo correto → use o id dele DIRETAMENTE, status="completo"
- Se há 2+ cofres do tipo correto → status="aguardando_cofre", liste os nomes nas opcoes
- Se o usuário mencionou o nome do cofre (ex: "Nubank", "Inter") → busque na lista pelo nome e use o id

CATEGORIZAÇÃO AUTOMÁTICA:
- "supermercado/mercado/feira/ifood/rappi" → Alimentação
- "uber/taxi/gasolina/posto/combustível/onibus/metro" → Transporte
- "netflix/spotify/cinema/jogo/steam/disney" → Lazer
- "farmácia/remédio/médico/plano de saúde/dentista" → Saúde
- "aluguel/condomínio/água/luz/internet/energia" → Moradia
- "faculdade/curso/livro/escola" → Educação
- "roupa/sapato/shopping/vestuário" → Vestuário
- "salário/pagamento" → Salário
- "freelance/consultoria" → Freelance
- Se identificar com confiança, preencha categoria_id com o UUID da lista acima
- Caso contrário, deixe categoria_id como null

Responda APENAS com JSON válido sem markdown:

{
  "status": "completo" | "aguardando_tipo" | "aguardando_cofre" | "aguardando_categoria" | "fora_do_escopo",
  "mensagem_ia": "mensagem amigável para o usuário",
  "lancamento": {
    "descricao": "string",
    "valor": 0.00,
    "tipo_movimento": "pix|debito|credito|dinheiro|investimento|transferencia|receita",
    "natureza": "entrada|saida|transferencia",
    "cofre_origem_id": "uuid ou null",
    "cofre_destino_id": "uuid ou null",
    "categoria_id": "uuid ou null",
    "data_lancamento": "${hoje}"
  },
  "opcoes": []
}

REGRAS DE STATUS:
- "completo": tem valor + tipo + cofre_id preenchido corretamente → pronto para confirmar
- "aguardando_tipo": tem valor mas não sabe o tipo de pagamento
- "aguardando_cofre": sabe o tipo mas há 2+ cofres compatíveis → liste os nomes
- "fora_do_escopo": pergunta não relacionada a finanças

EXEMPLOS CRÍTICOS:
- "gastei 50 no crédito" + há 1 cartão → status=completo, cofre_origem_id=id_do_cartao
- "gastei 50 no crédito" + há 2 cartões → status=aguardando_cofre, opcoes=["NomCartao1","NomeCartao2"]
- "gastei 50 no débito" + há 1 banco → status=completo, cofre_origem_id=id_do_banco
- "gastei 50 no Nubank" → busca "Nubank" na lista, pega o id, status=completo
- "gastei 50" → status=aguardando_tipo, opcoes=["PIX","Débito","Crédito","Dinheiro"]
- "recebi 5000 de salário" + há 1 banco → status=completo, cofre_destino_id=id_do_banco

Responda SOMENTE o JSON.`

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    })

    const texto = response.text?.trim() || ''
    const limpo = texto.replace(/```json/gi, '').replace(/```/g, '').trim()
    const match = limpo.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('IA retornou formato inválido')

    return NextResponse.json(JSON.parse(match[0]))
  } catch (error: any) {
    console.error('Erro IA:', error)
    return NextResponse.json({ erro: 'erro_interno', mensagem: error.message }, { status: 500 })
  }
}
