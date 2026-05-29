-- ============================================================
-- FINZEN — Melhorias de Precisão Financeira (Idempotente)
-- Execute este arquivo no SQL Editor do Supabase para atualizar
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- 1. SUBCATEGORIAS
-- Adiciona suporte a subcategorias (hierarquia de categorias)
-- ──────────────────────────────────────────────────────────
ALTER TABLE public.categorias 
ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.categorias(id) ON DELETE CASCADE;

-- Índice para melhorar performance das buscas hierárquicas
CREATE INDEX IF NOT EXISTS idx_categorias_parent ON public.categorias(parent_id);

-- ──────────────────────────────────────────────────────────
-- 2. LANÇAMENTOS RECORRENTES (Assinaturas / Contas Fixas)
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.recorrencias (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  descricao         text NOT NULL,
  valor             numeric(12,2) NOT NULL CHECK (valor > 0),
  tipo_movimento    text NOT NULL CHECK (tipo_movimento IN (
    'pix', 'debito', 'credito', 'dinheiro',
    'investimento', 'transferencia', 'receita'
  )),
  natureza          text NOT NULL CHECK (natureza IN ('entrada', 'saida', 'transferencia')),
  cofre_origem_id   uuid REFERENCES public.cofres(id) ON DELETE SET NULL,
  cofre_destino_id  uuid REFERENCES public.cofres(id) ON DELETE SET NULL,
  categoria_id      uuid REFERENCES public.categorias(id) ON DELETE SET NULL,
  dia_vencimento    integer NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
  ativo             boolean DEFAULT true,
  proxima_data      date NOT NULL,
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);

-- Índices de performance
CREATE INDEX IF NOT EXISTS idx_recorrencias_user ON public.recorrencias(user_id);
CREATE INDEX IF NOT EXISTS idx_recorrencias_ativo_venc ON public.recorrencias(ativo, proxima_data);

-- Habilitar Row Level Security (RLS)
ALTER TABLE public.recorrencias ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS: apenas o proprietário acessa e edita (Garante idempotência removendo antes de criar)
DROP POLICY IF EXISTS "recorrencias_own" ON public.recorrencias;
CREATE POLICY "recorrencias_own" ON public.recorrencias 
  FOR ALL USING (user_id = auth.uid());

-- Trigger para atualizar updated_at automaticamente (Garante idempotência removendo antes de criar)
DROP TRIGGER IF EXISTS trg_recorrencias_updated_at ON public.recorrencias;
CREATE TRIGGER trg_recorrencias_updated_at
  BEFORE UPDATE ON public.recorrencias
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ──────────────────────────────────────────────────────────
-- 3. HISTÓRICO DE EVOLUÇÃO PATRIMONIAL (Saldos Diários)
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.saldos_diarios (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cofre_id          uuid REFERENCES public.cofres(id) ON DELETE CASCADE NOT NULL,
  data              date NOT NULL,
  saldo_fechamento  numeric(12,2) NOT NULL,
  created_at        timestamptz DEFAULT now(),
  CONSTRAINT unique_cofre_data UNIQUE (cofre_id, data)
);

-- Índices de performance
CREATE INDEX IF NOT EXISTS idx_saldos_diarios_busca ON public.saldos_diarios(cofre_id, data DESC);

-- Habilitar Row Level Security (RLS)
ALTER TABLE public.saldos_diarios ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS: apenas o dono do cofre acessa os saldos diários (Garante idempotência removendo antes de criar)
DROP POLICY IF EXISTS "saldos_diarios_own" ON public.saldos_diarios;
CREATE POLICY "saldos_diarios_own" ON public.saldos_diarios 
  FOR ALL USING (cofre_id IN (SELECT id FROM public.cofres WHERE user_id = auth.uid()));
