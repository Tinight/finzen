require('dotenv').config()

const express = require('express')
const cors    = require('cors')
const helmet  = require('helmet')

const app = express()

// ── MIDDLEWARES GLOBAIS ───────────────────────────────
app.use(helmet())
app.use(cors({
  origin:  process.env.FRONTEND_URL || '*',
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// ── LOG de requisições em desenvolvimento ─────────────
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`)
    next()
  })
}

// ── ROTAS ─────────────────────────────────────────────
app.use('/api/v1/auth',        require('./routes/auth'))
app.use('/api/v1/cofres',      require('./routes/cofres'))
app.use('/api/v1/lancamentos', require('./routes/lancamentos'))
app.use('/api/v1/ia',          require('./routes/ia'))
app.use('/api/v1/relatorios',  require('./routes/relatorios'))
app.use('/api/v1/dashboard',   require('./routes/dashboard'))

// ── ROTA DE SAÚDE ─────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status:  'ok',
    app:     'Finzen API',
    versao:  '1.0.0',
    hora:    new Date().toISOString(),
  })
})

// ── 404 ───────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    erro:     'rota_nao_encontrada',
    mensagem: `Rota ${req.method} ${req.path} não existe`,
  })
})

// ── ERRO GLOBAL ───────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Erro não tratado:', err)
  res.status(500).json({
    erro:     'erro_interno',
    mensagem: 'Algo deu errado. Tente novamente.',
  })
})

// ── INICIAR ───────────────────────────────────────────
const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║         FINZEN API — v1.0.0          ║
  ║                                      ║
  ║  Rodando em: http://localhost:${PORT}   ║
  ║  Ambiente:   ${process.env.NODE_ENV || 'development'}          ║
  ╚══════════════════════════════════════╝
  `)
})

module.exports = app
