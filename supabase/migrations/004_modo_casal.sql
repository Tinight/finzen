-- ============================================================
-- FINZEN — Migration 004: Modo Casal / Compartilhado
-- ============================================================

-- Tabela de vínculos entre usuários (casal/família)
CREATE TABLE IF NOT EXISTS public.vinculos (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  parceiro_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  status      text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aceito', 'recusado')),
  created_at  timestamptz DEFAULT now(),
  UNIQUE(user_id, parceiro_id)
);

ALTER TABLE public.vinculos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vinculos_own" ON public.vinculos FOR ALL
  USING (user_id = auth.uid() OR parceiro_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Índices
CREATE INDEX IF NOT EXISTS idx_vinculos_user ON public.vinculos(user_id, status);
CREATE INDEX IF NOT EXISTS idx_vinculos_parceiro ON public.vinculos(parceiro_id, status);
