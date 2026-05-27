-- ============================================================
-- FINZEN — Migration 003: Parcelamentos, Recorrências e Fatura
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- FIX: Trigger de parcelamentos já existia na 001, mas sem
-- lógica de geração automática. Adicionamos coluna
-- proxima_recorrencia nas recorrências.
-- ──────────────────────────────────────────────────────────

-- Tabela de recorrências (lançamentos fixos mensais)
CREATE TABLE IF NOT EXISTS public.recorrencias (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  descricao         text NOT NULL,
  valor             numeric(12,2) NOT NULL CHECK (valor > 0),
  tipo_movimento    text NOT NULL CHECK (tipo_movimento IN ('pix','debito','credito','dinheiro','receita','investimento','transferencia')),
  natureza          text NOT NULL CHECK (natureza IN ('entrada','saida','transferencia')),
  cofre_origem_id   uuid REFERENCES public.cofres(id),
  cofre_destino_id  uuid REFERENCES public.cofres(id),
  categoria_id      uuid REFERENCES public.categorias(id),
  dia_vencimento    integer NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
  ativo             boolean DEFAULT true,
  proxima_data      date NOT NULL,
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);

ALTER TABLE public.recorrencias ENABLE ROW LEVEL SECURITY;
CREATE POLICY "recorrencias_own" ON public.recorrencias FOR ALL
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_recorrencias_user ON public.recorrencias(user_id, ativo);

CREATE TRIGGER trg_recorrencias_updated_at
  BEFORE UPDATE ON public.recorrencias
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ──────────────────────────────────────────────────────────
-- Adiciona parcela_atual e cofre_id na tabela parcelamentos
-- (caso não exista ainda)
-- ──────────────────────────────────────────────────────────
ALTER TABLE public.parcelamentos
  ADD COLUMN IF NOT EXISTS origem_registro text DEFAULT 'app';

-- RLS para parcelamentos (policy pode já existir)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'parcelamentos' AND policyname = 'parcelamentos_own_check'
  ) THEN
    DROP POLICY IF EXISTS "parcelamentos_own" ON public.parcelamentos;
    CREATE POLICY "parcelamentos_own" ON public.parcelamentos FOR ALL
      USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
  END IF;
END $$;

-- ──────────────────────────────────────────────────────────
-- View para fatura atual do cartão
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW public.fatura_atual AS
SELECT
  c.id AS cofre_id,
  c.user_id,
  c.nome AS cofre_nome,
  cd.limite_total,
  cd.dia_vencimento,
  cd.dia_fechamento,
  cd.bandeira,
  COALESCE(SUM(l.valor) FILTER (
    WHERE l.natureza = 'saida'
      AND l.cofre_origem_id = c.id
      AND l.tipo_movimento = 'credito'
  ), 0) AS total_fatura_atual,
  cd.limite_total - COALESCE(SUM(l.valor) FILTER (
    WHERE l.natureza = 'saida'
      AND l.cofre_origem_id = c.id
      AND l.tipo_movimento = 'credito'
  ), 0) AS limite_disponivel
FROM public.cofres c
JOIN public.cartoes_detalhe cd ON cd.cofre_id = c.id
LEFT JOIN public.lancamentos l ON l.cofre_origem_id = c.id
WHERE c.tipo = 'cartao'
  AND c.ativo = true
GROUP BY c.id, c.user_id, c.nome, cd.limite_total, cd.dia_vencimento, cd.dia_fechamento, cd.bandeira;
