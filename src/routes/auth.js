const express  = require('express')
const router   = express.Router()
const { supabase, supabaseAdmin, supabaseUser } = require('../lib/supabase')
const authMiddleware = require('../middleware/auth')

// ── POST /api/v1/auth/signup ──────────────────────────
// Criar nova conta
router.post('/signup', async (req, res) => {
  try {
    const { email, senha, nome } = req.body

    if (!email || !senha || !nome) {
      return res.status(400).json({
        erro: 'campos_obrigatorios',
        mensagem: 'email, senha e nome são obrigatórios'
      })
    }

    if (senha.length < 8) {
      return res.status(422).json({
        erro: 'senha_fraca',
        mensagem: 'Senha deve ter no mínimo 8 caracteres'
      })
    }

    // Cria o usuário no Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password: senha,
    })

    if (authError) {
      if (authError.message.includes('already registered')) {
        return res.status(409).json({
          erro: 'email_existente',
          mensagem: 'Este email já está cadastrado'
        })
      }
      throw authError
    }

    // Cria o perfil público na tabela users
    const { error: profileError } = await supabaseAdmin
      .from('users')
      .insert({
        id:    authData.user.id,
        email: authData.user.email,
        nome,
      })

    if (profileError) throw profileError

    // Cria a carteira física (cofre padrão) para o usuário
    await supabaseAdmin.from('cofres').insert({
      user_id:       authData.user.id,
      nome:          'Carteira',
      tipo:          'dinheiro',
      saldo_atual:   0,
      saldo_inicial: 0,
      icone:         '💵',
      cor:           '#ffd166',
      ordem:         99,
    })

    // Insere as categorias padrão do sistema para o usuário
    await inserirCategoriasPadrao(authData.user.id)

    return res.status(201).json({
      usuario: {
        id:    authData.user.id,
        email: authData.user.email,
        nome,
      },
      token: authData.session?.access_token || null,
      mensagem: 'Conta criada com sucesso!'
    })

  } catch (err) {
    console.error('Erro no signup:', err)
    return res.status(500).json({
      erro: 'erro_interno',
      mensagem: 'Erro ao criar conta'
    })
  }
})

// ── POST /api/v1/auth/login ───────────────────────────
// Fazer login
router.post('/login', async (req, res) => {
  try {
    const { email, senha } = req.body

    if (!email || !senha) {
      return res.status(400).json({
        erro: 'campos_obrigatorios',
        mensagem: 'email e senha são obrigatórios'
      })
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    })

    if (error) {
      return res.status(401).json({
        erro: 'credenciais_invalidas',
        mensagem: 'Email ou senha incorretos'
      })
    }

    // Busca o perfil do usuário
    const { data: perfil } = await supabaseAdmin
      .from('users')
      .select('id, email, nome, avatar_url, telegram_chat_id')
      .eq('id', data.user.id)
      .single()

    return res.json({
      usuario: perfil,
      token:   data.session.access_token,
      refresh_token: data.session.refresh_token,
    })

  } catch (err) {
    console.error('Erro no login:', err)
    return res.status(500).json({
      erro: 'erro_interno',
      mensagem: 'Erro ao fazer login'
    })
  }
})

// ── POST /api/v1/auth/logout ──────────────────────────
router.post('/logout', authMiddleware, async (req, res) => {
  try {
    await supabaseUser(req.token).auth.signOut()
    return res.json({ sucesso: true })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao fazer logout' })
  }
})

// ── GET /api/v1/auth/me ───────────────────────────────
// Retorna dados do usuário logado
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const { data: perfil, error } = await supabaseAdmin
      .from('users')
      .select('id, email, nome, avatar_url, telegram_chat_id, created_at')
      .eq('id', req.userId)
      .single()

    if (error) throw error

    return res.json({ usuario: perfil })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao buscar perfil' })
  }
})

// ── PATCH /api/v1/auth/me ─────────────────────────────
// Atualizar perfil
router.patch('/me', authMiddleware, async (req, res) => {
  try {
    const { nome, avatar_url, telegram_chat_id } = req.body
    const updates = {}

    if (nome)             updates.nome             = nome
    if (avatar_url)       updates.avatar_url       = avatar_url
    if (telegram_chat_id) updates.telegram_chat_id = telegram_chat_id

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        erro: 'sem_dados',
        mensagem: 'Nenhum campo para atualizar'
      })
    }

    updates.updated_at = new Date().toISOString()

    const { data, error } = await supabaseAdmin
      .from('users')
      .update(updates)
      .eq('id', req.userId)
      .select()
      .single()

    if (error) throw error

    return res.json({ usuario: data })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao atualizar perfil' })
  }
})

// ── HELPER: Categorias padrão ─────────────────────────
async function inserirCategoriasPadrao(userId) {
  const categorias = [
    { nome: 'Alimentação',  icone: '🛒', cor: '#00d4ff', tipo: 'gasto'         },
    { nome: 'Transporte',   icone: '🚗', cor: '#ff9f43', tipo: 'gasto'         },
    { nome: 'Moradia',      icone: '🏠', cor: '#4d9fff', tipo: 'gasto'         },
    { nome: 'Saúde',        icone: '💊', cor: '#ffd166', tipo: 'gasto'         },
    { nome: 'Lazer',        icone: '🎮', cor: '#ff4060', tipo: 'gasto'         },
    { nome: 'Educação',     icone: '📚', cor: '#9b6dff', tipo: 'gasto'         },
    { nome: 'Vestuário',    icone: '👗', cor: '#f43f5e', tipo: 'gasto'         },
    { nome: 'Assinaturas',  icone: '📱', cor: '#6366f1', tipo: 'gasto'         },
    { nome: 'Outros',       icone: '🔁', cor: '#64748b', tipo: 'gasto'         },
    { nome: 'Salário',      icone: '💰', cor: '#00e5a0', tipo: 'receita'       },
    { nome: 'Freelance',    icone: '💻', cor: '#00e5a0', tipo: 'receita'       },
    { nome: 'Investimento', icone: '📈', cor: '#00e5a0', tipo: 'investimento'  },
    { nome: 'Transferência',icone: '↔️', cor: '#8ba4c8', tipo: 'transferencia' },
  ]

  await supabaseAdmin.from('categorias').insert(
    categorias.map(c => ({ ...c, user_id: userId }))
  )
}

module.exports = router
