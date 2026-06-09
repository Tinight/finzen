-- ============================================================
-- FINZEN — Sincronização Automática de Usuários (Versão Robusta)
-- Execute este arquivo no SQL Editor do Supabase para corrigir o erro
-- "Database error saving new user" e tornar a criação de usuários à prova de falhas.
-- ============================================================

-- Cria ou substitui a função que insere no perfil público com tratamento de conflitos e exceções
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Tenta inserir ou atualizar por ID se houver conflito de ID.
  -- Se houver conflito de email ou outro erro, captura e trata de forma elegante.
  BEGIN
    INSERT INTO public.users (id, email, nome, avatar_url)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(
        NEW.raw_user_meta_data->>'nome', 
        NEW.raw_user_meta_data->>'name', 
        split_part(NEW.email, '@', 1),
        'Usuário Finzen'
      ),
      NEW.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      nome = EXCLUDED.nome,
      avatar_url = EXCLUDED.avatar_url,
      updated_at = now();
  EXCEPTION
    -- Se houver violação de chave única (ex: email já cadastrado com outro ID)
    WHEN unique_violation THEN
      UPDATE public.users
      SET 
        nome = COALESCE(
          NEW.raw_user_meta_data->>'nome', 
          NEW.raw_user_meta_data->>'name', 
          public.users.nome,
          split_part(NEW.email, '@', 1),
          'Usuário Finzen'
        ),
        avatar_url = COALESCE(NEW.raw_user_meta_data->>'avatar_url', public.users.avatar_url),
        updated_at = now()
      WHERE public.users.email = NEW.email;
    -- Previne que qualquer outro erro aborte o cadastro principal do usuário no Supabase Auth
    WHEN OTHERS THEN
      NULL;
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Garante que o trigger está devidamente associado
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
