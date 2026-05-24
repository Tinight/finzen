const { supabaseAdmin } = require('../lib/supabase')

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        erro: 'token_ausente',
        mensagem: 'Token de autenticação obrigatório'
      })
    }

    const token = authHeader.replace('Bearer ', '')

    // Valida o token com o Supabase
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)

    if (error || !user) {
      return res.status(401).json({
        erro: 'token_invalido',
        mensagem: 'Token inválido ou expirado'
      })
    }

    // Anexa o usuário e o token na requisição
    req.user    = user
    req.token   = token
    req.userId  = user.id

    next()
  } catch (err) {
    console.error('Erro no middleware de auth:', err)
    return res.status(500).json({
      erro: 'erro_interno',
      mensagem: 'Erro ao validar autenticação'
    })
  }
}

module.exports = authMiddleware
