-- ============================================================
-- FINZEN — Sincronização Automática de Usuários
-- Execute este arquivo no SQL Editor do Supabase para criar o
-- trigger que sincroniza o auth.users com public.users automaticamente.
-- ============================================================

-- Cria ou substitui a função que insere no perfil público
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, nome, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'nome', 
      NEW.raw_user_meta_data->>'name', 
      split_part(NEW.email, '@', 1)
    ),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Remove o trigger se já existir para evitar conflitos e cria o novo
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ──────────────────────────────────────────────────────────
-- SCRIPT DE BACKFILL (OPCIONAL/ÚTIL)
-- Caso já existam usuários criados que não foram inseridos em public.users
-- ──────────────────────────────────────────────────────────
-- INSERT INTO public.users (id, email, nome, avatar_url)
-- SELECT 
--   id, 
--   email, 
--   COALESCE(raw_user_meta_data->>'nome', raw_user_meta_data->>'name', split_part(email, '@', 1)) as nome,
--   raw_user_meta_data->>'avatar_url' as avatar_url
-- FROM auth.users
-- ON CONFLICT (id) DO NOTHING;
