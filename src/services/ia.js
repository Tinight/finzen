const Anthropic = require('@anthropic-ai/sdk')

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

/**
 * Interpreta uma mensagem em linguagem natural e extrai dados do lançamento.
 * @param {string} mensagem - Texto do usuário
 * @param {Array}  cofres   - Lista de cofres do usuário para contextualizar
 * @returns {object} - { status, lancamento, campo_faltando, pergunta }
 */
async function interpretarMensagem(mensagem, cofres = []) {
  const listaCofres = cofres.map(c =>
    `- ID: ${c.id} | Nome: "${c.nome}" | Tipo: ${c.tipo}`
  ).join('\n')

  const prompt = `Você é o assistente financeiro do app Finzen. Analise a mensagem do usuário e extraia os dados do lançamento financeiro.

COFRES CADASTRADOS DO USUÁRIO:
${listaCofres || 'Nenhum cofre cadastrado ainda'}

REGRAS OBRIGATÓRIAS:
- Todo lançamento PRECISA de: valor, descricao, tipo_movimento, natureza
- Saída PRECISA de cofre_origem_id
- Entrada PRECISA de cofre_destino_id  
- Transferência PRECISA de cofre_origem_id E cofre_destino_id
- PIX sempre precisa saber de qual banco saiu
- Débito sempre precisa saber de qual banco saiu
- Crédito sempre precisa saber qual cartão foi usado
- Dinheiro físico: cofre_origem é automaticamente o cofre tipo "dinheiro"

TIPOS DE MOVIMENTO: pix | debito | credito | dinheiro | investimento | transferencia | receita
NATUREZA: entrada | saida | transferencia

CATEGORIAS SUGERIDAS (use o nome, não ID):
- Alimentação, Transporte, Moradia, Saúde, Lazer, Educação, Vestuário, Assinaturas, Outros (para saídas)
- Salário, Freelance (para entradas)
- Investimento (para aportes)
- Transferência (para transferências)

Responda SOMENTE com JSON válido, sem texto antes ou depois:

Se tiver TODOS os dados:
{
  "status": "completo",
  "lancamento": {
    "descricao": "string",
    "valor": number,
    "tipo_movimento": "string",
    "natureza": "string",
    "cofre_origem_id": "uuid ou null",
    "cofre_destino_id": "uuid ou null",
    "categoria_sugerida": "string",
    "data_lancamento": "YYYY-MM-DD ou null"
  },
  "campo_faltando": null,
  "pergunta": null
}

Se FALTAR alguma informação obrigatória:
{
  "status": "incompleto",
  "lancamento": { dados que conseguiu extrair },
  "campo_faltando": "nome_do_campo",
  "pergunta": "Pergunta clara e curta para o usuário"
}

MENSAGEM DO USUÁRIO: "${mensagem}"
DATA DE HOJE: ${new Date().toISOString().split('T')[0]}`

  const response = await client.messages.create({
    model:      'claude-sonnet-4-20250514',
    max_tokens: 1000,
    messages:   [{ role: 'user', content: prompt }],
  })

  const texto = response.content[0].text.trim()

  // Remove possíveis backticks de markdown
  const jsonLimpo = texto.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()

  try {
    return JSON.parse(jsonLimpo)
  } catch {
    return {
      status:          'incompleto',
      lancamento:      {},
      campo_faltando:  'mensagem',
      pergunta:        'Não entendi muito bem. Pode me dizer o valor e o que foi?'
    }
  }
}

/**
 * Gera uma confirmação amigável após salvar o lançamento.
 */
async function gerarConfirmacao(lancamento, nomeCofreOrigem, nomeCofreDestino) {
  const tipo = {
    pix:           'PIX',
    debito:        'Débito',
    credito:       'Crédito',
    dinheiro:      'Dinheiro',
    investimento:  'Investimento',
    transferencia: 'Transferência',
    receita:       'Receita',
  }[lancamento.tipo_movimento] || lancamento.tipo_movimento

  const valor = new Intl.NumberFormat('pt-BR', {
    style: 'currency', currency: 'BRL'
  }).format(lancamento.valor)

  if (lancamento.natureza === 'saida') {
    return `✅ ${valor} em ${lancamento.categoria_sugerida || 'Outros'} — ${tipo} ${nomeCofreOrigem}. Registrado!`
  }
  if (lancamento.natureza === 'entrada') {
    return `✅ ${valor} recebido em ${nomeCofreDestino}. Registrado!`
  }
  if (lancamento.natureza === 'transferencia') {
    return `✅ ${valor} transferido de ${nomeCofreOrigem} para ${nomeCofreDestino}. Registrado!`
  }

  return `✅ ${lancamento.descricao} — ${valor} registrado!`
}

module.exports = { interpretarMensagem, gerarConfirmacao }
