-- ============================================================
-- FINZEN — Suporte a Usuários Anônimos (Modo Demo)
-- Execute este arquivo no SQL Editor do Supabase.
-- Ele atualiza a função de novos usuários para detectar cadastros
-- anônimos e pré-preencher com dados fictícios de demonstração.
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  nuconta_id uuid;
  cartao_id uuid;
  dinheiro_id uuid;
  cat_salario_id uuid;
  cat_alimentacao_id uuid;
  cat_lazer_id uuid;
  is_anon boolean;
BEGIN
  -- Detecta se o usuário é anônimo (Modo Demo)
  is_anon := COALESCE(NEW.is_anonymous, false) OR (NEW.raw_app_meta_data->>'provider' = 'anonymous');

  -- 1. Insere o registro na tabela pública de usuários
  INSERT INTO public.users (id, email, nome, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, 'demo-' || substr(NEW.id::text, 1, 8) || '@finzen.com'),
    COALESCE(
      NEW.raw_user_meta_data->>'nome', 
      NEW.raw_user_meta_data->>'name', 
      CASE WHEN is_anon THEN 'Visitante Demo' ELSE split_part(NEW.email, '@', 1) END,
      'Usuário Finzen'
    ),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    nome = EXCLUDED.nome,
    avatar_url = EXCLUDED.avatar_url,
    updated_at = now();

  -- 2. Se for Modo Demo (Anônimo), gera dados fictícios para demonstração
  IF is_anon THEN
    nuconta_id := gen_random_uuid();
    cartao_id := gen_random_uuid();
    dinheiro_id := gen_random_uuid();

    -- Busca IDs das categorias padrão do sistema
    SELECT id INTO cat_salario_id FROM public.categorias WHERE nome = 'Salário' AND user_id IS NULL LIMIT 1;
    SELECT id INTO cat_alimentacao_id FROM public.categorias WHERE nome = 'Alimentação' AND user_id IS NULL LIMIT 1;
    SELECT id INTO cat_lazer_id FROM public.categorias WHERE nome = 'Lazer' AND user_id IS NULL LIMIT 1;

    -- Insere cofres de demonstração com saldos iniciais
    INSERT INTO public.cofres (id, user_id, nome, tipo, saldo_atual, saldo_inicial, cor, icone, ordem)
    VALUES 
      (nuconta_id, NEW.id, 'NuConta (Principal)', 'banco', 11300.20, 11300.20, '#8B5CF6', '🏦', 0),
      (cartao_id, NEW.id, 'Cartão Nubank', 'cartao', 0.00, 0.00, '#8B5CF6', '💳', 1),
      (dinheiro_id, NEW.id, 'Dinheiro em Mão', 'dinheiro', 250.00, 250.00, '#10B981', '💵', 2);

    -- Detalhes do cartão de crédito
    INSERT INTO public.cartoes_detalhe (cofre_id, limite_total, dia_vencimento, dia_fechamento, bandeira)
    VALUES (cartao_id, 5000.00, 10, 3, 'Mastercard');

    -- Lançamentos de demonstração (o trigger trg_lancamento_saldo atualizará os saldos dos cofres)
    INSERT INTO public.lancamentos (user_id, descricao, valor, natureza, tipo_movimento, cofre_destino_id, categoria_id, data_lancamento)
    VALUES (NEW.id, 'Salário Mensal', 4500.00, 'entrada', 'receita', nuconta_id, cat_salario_id, CURRENT_DATE - INTERVAL '5 days');

    INSERT INTO public.lancamentos (user_id, descricao, valor, natureza, tipo_movimento, cofre_origem_id, categoria_id, data_lancamento)
    VALUES 
      (NEW.id, 'Supermercado Mensal', 350.20, 'saida', 'debito', nuconta_id, cat_alimentacao_id, CURRENT_DATE - INTERVAL '3 days'),
      (NEW.id, 'Jantar de Fim de Semana', 120.30, 'saida', 'credito', cartao_id, cat_lazer_id, CURRENT_DATE - INTERVAL '1 day'),
      (NEW.id, 'Cinema e Pipoca', 50.00, 'saida', 'dinheiro', dinheiro_id, cat_lazer_id, CURRENT_DATE);
  END IF;

  RETURN NEW;
EXCEPTION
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
    RETURN NEW;
  WHEN OTHERS THEN
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
