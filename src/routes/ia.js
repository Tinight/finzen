const express = require('express')
const router  = express.Router()
const multer  = require('multer')
const OpenAI  = require('openai')
const { supabaseAdmin } = require('../lib/supabase')
const authMiddleware = require('../middleware/auth')
const { interpretarMensagem } = require('../services/ia')
const { aplicarMovimentacao }  = require('../services/saldo')

router.use(authMiddleware)

// Multer: armazena arquivos em memória temporariamente
const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 10 * 1024 * 1024 }, // 10MB
})

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

// Helper: busca cofres do usuário para dar contexto à IA
async function getCofresUsuario(userId) {
  const { data } = await supabaseAdmin
    .from('cofres')
    .select('id, nome, tipo, saldo_atual')
    .eq('user_id', userId)
    .eq('ativo', true)
    .order('ordem')
  return data || []
}

// Helper: busca categoria por nome
async function getCategoriaId(userId, nomeCategoria) {
  if (!nomeCategoria) return null
  const { data } = await supabaseAdmin
    .from('categorias')
    .select('id')
    .eq('user_id', userId)
    .ilike('nome', nomeCategoria)
    .single()
  return data?.id || null
}

// ── POST /api/v1/ia/interpretar ───────────────────────
// Interpreta mensagem de texto
router.post('/interpretar', async (req, res) => {
  try {
    const { mensagem } = req.body

    if (!mensagem?.trim()) {
      return res.status(400).json({
        erro: 'mensagem_vazia',
        mensagem: 'Envie uma mensagem para interpretar'
      })
    }

    const cofres     = await getCofresUsuario(req.userId)
    const resultado  = await interpretarMensagem(mensagem, cofres)

    // Se completo, resolve a categoria pelo nome
    if (resultado.status === 'completo' && resultado.lancamento?.categoria_sugerida) {
      resultado.lancamento.categoria_id = await getCategoriaId(
        req.userId,
        resultado.lancamento.categoria_sugerida
      )
    }

    return res.json(resultado)
  } catch (err) {
    console.error('Erro ao interpretar mensagem:', err)
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao processar mensagem' })
  }
})

// ── POST /api/v1/ia/audio ─────────────────────────────
// Transcreve áudio e interpreta
router.post('/audio', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ erro: 'audio_ausente', mensagem: 'Envie um arquivo de áudio' })
    }

    const formatosValidos = ['audio/mpeg','audio/wav','audio/ogg','audio/mp4','audio/m4a','audio/webm']
    if (!formatosValidos.includes(req.file.mimetype)) {
      return res.status(400).json({
        erro: 'formato_invalido',
        mensagem: 'Formatos aceitos: mp3, wav, ogg, m4a, webm'
      })
    }

    // Transcreve com Whisper
    const { Readable } = require('stream')
    const stream = Readable.from(req.file.buffer)
    stream.path = `audio.${req.file.originalname?.split('.').pop() || 'mp3'}`

    const transcricao = await openai.audio.transcriptions.create({
      file:  stream,
      model: 'whisper-1',
      language: 'pt',
    })

    // Interpreta o texto transcrito
    const cofres    = await getCofresUsuario(req.userId)
    const resultado = await interpretarMensagem(transcricao.text, cofres)

    if (resultado.status === 'completo' && resultado.lancamento?.categoria_sugerida) {
      resultado.lancamento.categoria_id = await getCategoriaId(
        req.userId,
        resultado.lancamento.categoria_sugerida
      )
    }

    return res.json({ ...resultado, transcricao: transcricao.text })
  } catch (err) {
    console.error('Erro ao processar áudio:', err)
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao processar áudio' })
  }
})

// ── POST /api/v1/ia/foto ──────────────────────────────
// Extrai dados de foto de comprovante via OCR (Google Vision)
router.post('/foto', upload.single('imagem'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ erro: 'imagem_ausente', mensagem: 'Envie uma imagem' })
    }

    // Usa a API do Google Vision para extrair texto
    const imageBase64 = req.file.buffer.toString('base64')

    const visionRes = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${process.env.GOOGLE_VISION_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{
            image:    { content: imageBase64 },
            features: [{ type: 'TEXT_DETECTION', maxResults: 1 }]
          }]
        })
      }
    )

    const visionData = await visionRes.json()
    const textoExtraido = visionData.responses?.[0]?.fullTextAnnotation?.text || ''

    if (!textoExtraido) {
      return res.status(422).json({
        erro: 'ocr_falhou',
        mensagem: 'Não foi possível ler o comprovante. Tente uma foto mais nítida.'
      })
    }

    // Interpreta o texto extraído
    const cofres    = await getCofresUsuario(req.userId)
    const resultado = await interpretarMensagem(
      `Comprovante/nota fiscal com o seguinte texto: ${textoExtraido}`,
      cofres
    )

    if (resultado.status === 'completo' && resultado.lancamento?.categoria_sugerida) {
      resultado.lancamento.categoria_id = await getCategoriaId(
        req.userId,
        resultado.lancamento.categoria_sugerida
      )
    }

    return res.json({ ...resultado, texto_extraido: textoExtraido })
  } catch (err) {
    console.error('Erro ao processar foto:', err)
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao processar imagem' })
  }
})

// ── POST /api/v1/ia/confirmar ─────────────────────────
// Confirma e salva o lançamento após IA interpretar
router.post('/confirmar', async (req, res) => {
  try {
    const {
      descricao, valor, tipo_movimento, natureza,
      cofre_origem_id, cofre_destino_id,
      categoria_id, data_lancamento, observacao
    } = req.body

    if (!descricao || !valor || !tipo_movimento || !natureza) {
      return res.status(400).json({
        erro: 'campos_incompletos',
        mensagem: 'Confirme todos os campos obrigatórios antes de salvar'
      })
    }

    const hoje = new Date().toISOString().split('T')[0]

    const { data: lancamento, error } = await supabaseAdmin
      .from('lancamentos')
      .insert({
        user_id:          req.userId,
        descricao,
        valor:            Math.abs(Number(valor)),
        tipo_movimento,
        natureza,
        cofre_origem_id:  cofre_origem_id  || null,
        cofre_destino_id: cofre_destino_id || null,
        categoria_id:     categoria_id     || null,
        data_lancamento:  data_lancamento  || hoje,
        observacao:       observacao       || null,
        origem_registro:  'app',
      })
      .select()
      .single()

    if (error) throw error

    const cofresAtualizados = await aplicarMovimentacao(lancamento)

    // Monta mensagem de confirmação
    const valor_fmt = new Intl.NumberFormat('pt-BR', {
      style: 'currency', currency: 'BRL'
    }).format(lancamento.valor)

    let mensagem = `✅ ${descricao} — ${valor_fmt} registrado!`

    return res.status(201).json({
      lancamento,
      cofres_atualizados: cofresAtualizados,
      mensagem,
    })
  } catch (err) {
    console.error('Erro ao confirmar lançamento:', err)
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao salvar lançamento' })
  }
})

module.exports = router
