const { createClient } = require('@supabase/supabase-js')

// Cliente público — usa o token do usuário (respeita RLS)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
)

// Cliente admin — ignora RLS (só usar em operações do servidor)
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

// Cria cliente autenticado com o token JWT do usuário
function supabaseUser(token) {
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
    {
      global: {
        headers: { Authorization: `Bearer ${token}` }
      }
    }
  )
}

module.exports = { supabase, supabaseAdmin, supabaseUser }
