-- ============================================================
-- FINZEN — Migration 002: Correções e melhorias
-- Execute este arquivo no SQL Editor do Supabase
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- FIX 1: Trigger para criar registro em public.users
-- automaticamente quando um usuário se cadastra no Auth
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, nome)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Retroativo: insere usuários que já existem no auth mas não em public.users
INSERT INTO public.users (id, email, nome)
SELECT
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'nome', split_part(au.email, '@', 1))
FROM auth.users au
WHERE NOT EXISTS (SELECT 1 FROM public.users pu WHERE pu.id = au.id)
ON CONFLICT (id) DO NOTHING;

-- ──────────────────────────────────────────────────────────
-- FIX 2: Trigger de saldo também precisa tratar UPDATE
-- (para quando editar valor/cofre de lançamento)
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.atualizar_saldo_cofres()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.cofre_origem_id IS NOT NULL THEN
      UPDATE public.cofres SET saldo_atual = saldo_atual - NEW.valor WHERE id = NEW.cofre_origem_id;
    END IF;
    IF NEW.cofre_destino_id IS NOT NULL THEN
      UPDATE public.cofres SET saldo_atual = saldo_atual + NEW.valor WHERE id = NEW.cofre_destino_id;
    END IF;

  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.cofre_origem_id IS NOT NULL THEN
      UPDATE public.cofres SET saldo_atual = saldo_atual + OLD.valor WHERE id = OLD.cofre_origem_id;
    END IF;
    IF OLD.cofre_destino_id IS NOT NULL THEN
      UPDATE public.cofres SET saldo_atual = saldo_atual - OLD.valor WHERE id = OLD.cofre_destino_id;
    END IF;

  ELSIF TG_OP = 'UPDATE' THEN
    -- Reverte o lançamento antigo
    IF OLD.cofre_origem_id IS NOT NULL THEN
      UPDATE public.cofres SET saldo_atual = saldo_atual + OLD.valor WHERE id = OLD.cofre_origem_id;
    END IF;
    IF OLD.cofre_destino_id IS NOT NULL THEN
      UPDATE public.cofres SET saldo_atual = saldo_atual - OLD.valor WHERE id = OLD.cofre_destino_id;
    END IF;
    -- Aplica o novo
    IF NEW.cofre_origem_id IS NOT NULL THEN
      UPDATE public.cofres SET saldo_atual = saldo_atual - NEW.valor WHERE id = NEW.cofre_origem_id;
    END IF;
    IF NEW.cofre_destino_id IS NOT NULL THEN
      UPDATE public.cofres SET saldo_atual = saldo_atual + NEW.valor WHERE id = NEW.cofre_destino_id;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Recria trigger incluindo UPDATE
DROP TRIGGER IF EXISTS trg_lancamento_saldo ON public.lancamentos;
CREATE TRIGGER trg_lancamento_saldo
  AFTER INSERT OR UPDATE OR DELETE ON public.lancamentos
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_saldo_cofres();

-- ──────────────────────────────────────────────────────────
-- FIX 3: Policies para metas (INSERT estava faltando)
-- ──────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "metas_own" ON public.metas;
CREATE POLICY "metas_own" ON public.metas FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "investimentos_own" ON public.investimentos;
CREATE POLICY "investimentos_own" ON public.investimentos FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "aportes_own" ON public.aportes;
CREATE POLICY "aportes_own" ON public.aportes FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ──────────────────────────────────────────────────────────
-- FIX 4: Adiciona coluna cor nos cofres se não existir
-- (para cofres criados antes do campo)
-- ──────────────────────────────────────────────────────────
ALTER TABLE public.cofres ALTER COLUMN cor SET DEFAULT '#38BDF8';
ALTER TABLE public.cofres ALTER COLUMN icone SET DEFAULT '🏦';
