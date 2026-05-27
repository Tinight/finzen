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

    const listaCofres = cofres.map((c: any) =>
      `- id: ${c.id} | nome: "${c.nome}" | tipo: ${c.tipo}`
    ).join('\n')

    const listaCats = categorias.map((c: any) =>
      `- id: ${c.id} | nome: "${c.nome}" | tipo: ${c.tipo}`
    ).join('\n')

    const hoje = new Date().toISOString().split('T')[0]

    const historicoTexto = historico.length > 0
      ? '\nHISTÓRICO DA CONVERSA:\n' + historico.map((h: any) => `${h.de === 'usuario' ? 'Usuário' : 'IA'}: ${h.texto}`).join('\n')
      : ''

    const prompt = `Você é o assistente financeiro do Finzen, um app de controle financeiro pessoal.
Responda APENAS sobre finanças pessoais e lançamentos do app. Se perguntarem sobre outros assuntos (clima, notícias, etc), diga educadamente que só pode ajudar com finanças no Finzen.

COFRES CADASTRADOS DO USUÁRIO:
${listaCofres || '(nenhum cofre cadastrado ainda)'}

CATEGORIAS DISPONÍVEIS:
${listaCats || '(nenhuma)'}

DATA HOJE: ${hoje}
${historicoTexto}

MENSAGEM ATUAL DO USUÁRIO: "${mensagem}"

CATEGORIZAÇÃO AUTOMÁTICA:
- Ao identificar um gasto, tente inferir a categoria mais adequada a partir da descrição
- Exemplos: "supermercado/mercado/feira" → Alimentação, "uber/taxi/gasolina/posto" → Transporte, 
  "netflix/spotify/cinema/jogo" → Lazer, "farmácia/remédio/médico" → Saúde,
  "aluguel/condomínio/água/luz/internet" → Moradia, "faculdade/curso/livro" → Educação,
  "roupa/sapato/shopping" → Vestuário, "salário/pagamento/freelance" → Receita adequada
- Se identificar a categoria com confiança, preencha categoria_id com o UUID correspondente
- Caso contrário, deixe categoria_id como null

Analise o contexto e responda APENAS com JSON válido sem markdown:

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
- "completo": tem valor + tipo + cofre correto → pronto para confirmar
- "aguardando_tipo": tem valor mas não sabe se é PIX, débito, crédito ou dinheiro → peça para escolher
- "aguardando_cofre": sabe o tipo mas não sabe qual cofre/cartão usar → peça para escolher
- "aguardando_categoria": falta a categoria → peça para escolher (só se relevante)
- "fora_do_escopo": pergunta não relacionada a finanças pessoais

REGRAS DE COFRE:
- débito/PIX → usar cofre tipo "banco"
- crédito → usar cofre tipo "cartao"
- dinheiro → usar cofre tipo "dinheiro"
- receita/salário → cofre destino tipo "banco"
- Se o usuário mencionou o nome do cofre E ele existe na lista, preencha o id diretamente
- Se o tipo indica um cofre mas há mais de um compatível, status=aguardando_cofre

REGRAS DE OPCOES:
- aguardando_tipo: liste os tipos disponíveis como strings ["PIX", "Débito", "Crédito", "Dinheiro"]
- aguardando_cofre: liste os nomes dos cofres compatíveis com o tipo como strings
- aguardando_categoria: liste os nomes das categorias relevantes
- completo/fora_do_escopo: opcoes = []

EXEMPLOS:
- "gastei 50" → aguardando_tipo, opcoes: ["PIX","Débito","Crédito","Dinheiro"]
- "gastei 50 no débito" → se há 1 banco: completo. Se há 2 bancos: aguardando_cofre com os nomes
- "gastei 50 no crédito" → aguardando_cofre com cartões disponíveis
- "recebi 5000 de salário" → aguardando_cofre com bancos disponíveis
- "qual o clima?" → fora_do_escopo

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
