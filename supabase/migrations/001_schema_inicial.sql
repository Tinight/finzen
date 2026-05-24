-- ============================================================
-- FINZEN — Schema inicial do banco de dados
-- Execute este arquivo no SQL Editor do Supabase
-- ============================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ──────────────────────────────────────────────────────────
-- TABELA: users (perfil público vinculado ao auth.users)
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.users (
  id                uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email             text UNIQUE NOT NULL,
  nome              text NOT NULL,
  avatar_url        text,
  telegram_chat_id  bigint UNIQUE,
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);

-- ──────────────────────────────────────────────────────────
-- TABELA: cofres
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.cofres (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  nome            text NOT NULL,
  tipo            text NOT NULL CHECK (tipo IN ('banco', 'cartao', 'corretora', 'dinheiro')),
  saldo_atual     numeric(12,2) DEFAULT 0,
  saldo_inicial   numeric(12,2) DEFAULT 0,
  cor             text DEFAULT '#38BDF8',
  icone           text DEFAULT '🏦',
  ativo           boolean DEFAULT true,
  ordem           integer DEFAULT 0,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

-- ──────────────────────────────────────────────────────────
-- TABELA: cartoes_detalhe (complementa cofres tipo cartao)
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.cartoes_detalhe (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cofre_id         uuid REFERENCES public.cofres(id) ON DELETE CASCADE UNIQUE NOT NULL,
  limite_total     numeric(12,2) NOT NULL,
  dia_vencimento   integer NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
  dia_fechamento   integer NOT NULL CHECK (dia_fechamento BETWEEN 1 AND 31),
  bandeira         text,
  created_at       timestamptz DEFAULT now()
);

-- ──────────────────────────────────────────────────────────
-- TABELA: categorias
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.categorias (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES public.users(id) ON DELETE CASCADE,
  nome        text NOT NULL,
  icone       text DEFAULT '📦',
  cor         text DEFAULT '#64748B',
  tipo        text NOT NULL CHECK (tipo IN ('gasto', 'receita', 'investimento', 'transferencia')),
  ativo       boolean DEFAULT true,
  created_at  timestamptz DEFAULT now()
);

-- ──────────────────────────────────────────────────────────
-- TABELA: parcelamentos
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.parcelamentos (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  cofre_id        uuid REFERENCES public.cofres(id) NOT NULL,
  descricao       text NOT NULL,
  valor_total     numeric(12,2) NOT NULL,
  valor_parcela   numeric(12,2) NOT NULL,
  num_parcelas    integer NOT NULL,
  parcelas_pagas  integer DEFAULT 0,
  data_primeira   date NOT NULL,
  categoria_id    uuid REFERENCES public.categorias(id),
  ativo           boolean DEFAULT true,
  created_at      timestamptz DEFAULT now()
);

-- ──────────────────────────────────────────────────────────
-- TABELA: lancamentos
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.lancamentos (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  descricao         text NOT NULL,
  valor             numeric(12,2) NOT NULL CHECK (valor > 0),
  tipo_movimento    text NOT NULL CHECK (tipo_movimento IN (
    'pix', 'debito', 'credito', 'dinheiro',
    'investimento', 'transferencia', 'receita'
  )),
  natureza          text NOT NULL CHECK (natureza IN ('entrada', 'saida', 'transferencia')),
  cofre_origem_id   uuid REFERENCES public.cofres(id),
  cofre_destino_id  uuid REFERENCES public.cofres(id),
  categoria_id      uuid REFERENCES public.categorias(id),
  data_lancamento   date NOT NULL,
  data_registro     timestamptz DEFAULT now(),
  parcelamento_id   uuid REFERENCES public.parcelamentos(id),
  parcela_numero    integer,
  observacao        text,
  origem_registro   text DEFAULT 'app',
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);

-- ──────────────────────────────────────────────────────────
-- TABELA: financiamentos
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.financiamentos (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  cofre_id              uuid REFERENCES public.cofres(id) NOT NULL,
  descricao             text NOT NULL,
  valor_total           numeric(12,2) NOT NULL,
  saldo_devedor         numeric(12,2) NOT NULL,
  valor_parcela         numeric(12,2) NOT NULL,
  num_parcelas_total    integer NOT NULL,
  num_parcelas_pagas    integer DEFAULT 0,
  dia_vencimento        integer NOT NULL,
  taxa_juros            numeric(8,4),
  ativo                 boolean DEFAULT true,
  created_at            timestamptz DEFAULT now(),
  updated_at            timestamptz DEFAULT now()
);

-- ──────────────────────────────────────────────────────────
-- TABELA: investimentos
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.investimentos (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  cofre_id        uuid REFERENCES public.cofres(id) NOT NULL,
  nome            text NOT NULL,
  ticker          text,
  tipo            text NOT NULL CHECK (tipo IN (
    'renda_fixa', 'acoes', 'fii', 'tesouro', 'cripto', 'outro'
  )),
  quantidade      numeric(18,8) DEFAULT 0,
  preco_medio     numeric(12,4),
  saldo_atual     numeric(12,2) NOT NULL DEFAULT 0,
  saldo_aportado  numeric(12,2) DEFAULT 0,
  ativo           boolean DEFAULT true,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

-- ──────────────────────────────────────────────────────────
-- TABELA: aportes
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.aportes (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  investimento_id   uuid REFERENCES public.investimentos(id) NOT NULL,
  lancamento_id     uuid REFERENCES public.lancamentos(id),
  cofre_origem_id   uuid REFERENCES public.cofres(id) NOT NULL,
  valor             numeric(12,2) NOT NULL,
  quantidade        numeric(18,8),
  preco_unitario    numeric(12,4),
  data_aporte       date NOT NULL,
  created_at        timestamptz DEFAULT now()
);

-- ──────────────────────────────────────────────────────────
-- TABELA: metas
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.metas (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  tipo          text NOT NULL CHECK (tipo IN ('gasto', 'investimento', 'patrimonio', 'poupanca')),
  categoria_id  uuid REFERENCES public.categorias(id),
  descricao     text NOT NULL,
  valor_meta    numeric(12,2) NOT NULL,
  periodo       text NOT NULL CHECK (periodo IN ('mensal', 'anual', 'unico')),
  data_inicio   date NOT NULL,
  data_fim      date,
  ativo         boolean DEFAULT true,
  created_at    timestamptz DEFAULT now()
);

-- ──────────────────────────────────────────────────────────
-- ÍNDICES para performance
-- ──────────────────────────────────────────────────────────
CREATE INDEX idx_lancamentos_user_data     ON public.lancamentos(user_id, data_lancamento DESC);
CREATE INDEX idx_lancamentos_origem        ON public.lancamentos(user_id, cofre_origem_id);
CREATE INDEX idx_lancamentos_categoria     ON public.lancamentos(user_id, categoria_id);
CREATE INDEX idx_lancamentos_parcelamento  ON public.lancamentos(parcelamento_id);
CREATE INDEX idx_cofres_user_tipo          ON public.cofres(user_id, tipo);
CREATE INDEX idx_investimentos_cofre       ON public.investimentos(cofre_id);
CREATE INDEX idx_aportes_investimento      ON public.aportes(user_id, investimento_id);
CREATE INDEX idx_metas_user                ON public.metas(user_id, tipo);

-- ──────────────────────────────────────────────────────────
-- TRIGGER: atualiza updated_at automaticamente
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cofres_updated_at
  BEFORE UPDATE ON public.cofres
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_lancamentos_updated_at
  BEFORE UPDATE ON public.lancamentos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_investimentos_updated_at
  BEFORE UPDATE ON public.investimentos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_financiamentos_updated_at
  BEFORE UPDATE ON public.financiamentos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ──────────────────────────────────────────────────────────
-- TRIGGER: atualiza saldo dos cofres a cada lançamento
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.atualizar_saldo_cofres()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Debita origem
    IF NEW.cofre_origem_id IS NOT NULL THEN
      UPDATE public.cofres
      SET saldo_atual = saldo_atual - NEW.valor
      WHERE id = NEW.cofre_origem_id;
    END IF;
    -- Credita destino (transferências e receitas)
    IF NEW.cofre_destino_id IS NOT NULL THEN
      UPDATE public.cofres
      SET saldo_atual = saldo_atual + NEW.valor
      WHERE id = NEW.cofre_destino_id;
    END IF;

  ELSIF TG_OP = 'DELETE' THEN
    -- Reverte: credita origem de volta
    IF OLD.cofre_origem_id IS NOT NULL THEN
      UPDATE public.cofres
      SET saldo_atual = saldo_atual + OLD.valor
      WHERE id = OLD.cofre_origem_id;
    END IF;
    -- Reverte: debita destino de volta
    IF OLD.cofre_destino_id IS NOT NULL THEN
      UPDATE public.cofres
      SET saldo_atual = saldo_atual - OLD.valor
      WHERE id = OLD.cofre_destino_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_lancamento_saldo
  AFTER INSERT OR DELETE ON public.lancamentos
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_saldo_cofres();

-- ──────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ──────────────────────────────────────────────────────────
ALTER TABLE public.users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cofres         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cartoes_detalhe ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lancamentos    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parcelamentos  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financiamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investimentos  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aportes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metas          ENABLE ROW LEVEL SECURITY;

-- Policies: cada usuário acessa apenas seus dados
CREATE POLICY "users_own" ON public.users FOR ALL USING (id = auth.uid());
CREATE POLICY "cofres_own" ON public.cofres FOR ALL USING (user_id = auth.uid());
CREATE POLICY "cartoes_detalhe_own" ON public.cartoes_detalhe FOR ALL
  USING (cofre_id IN (SELECT id FROM public.cofres WHERE user_id = auth.uid()));
CREATE POLICY "categorias_own" ON public.categorias FOR ALL
  USING (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "lancamentos_own" ON public.lancamentos FOR ALL USING (user_id = auth.uid());
CREATE POLICY "parcelamentos_own" ON public.parcelamentos FOR ALL USING (user_id = auth.uid());
CREATE POLICY "financiamentos_own" ON public.financiamentos FOR ALL USING (user_id = auth.uid());
CREATE POLICY "investimentos_own" ON public.investimentos FOR ALL USING (user_id = auth.uid());
CREATE POLICY "aportes_own" ON public.aportes FOR ALL USING (user_id = auth.uid());
CREATE POLICY "metas_own" ON public.metas FOR ALL USING (user_id = auth.uid());

-- ──────────────────────────────────────────────────────────
-- CATEGORIAS PADRÃO DO SISTEMA (user_id = NULL)
-- ──────────────────────────────────────────────────────────
INSERT INTO public.categorias (nome, icone, cor, tipo, user_id) VALUES
  ('Alimentação',  '🛒', '#00D4FF', 'gasto',          NULL),
  ('Transporte',   '🚗', '#FF9F43', 'gasto',          NULL),
  ('Moradia',      '🏠', '#A78BFA', 'gasto',          NULL),
  ('Saúde',        '💊', '#FFD166', 'gasto',          NULL),
  ('Lazer',        '🎮', '#FF4060', 'gasto',          NULL),
  ('Educação',     '📚', '#00E5A0', 'gasto',          NULL),
  ('Vestuário',    '👗', '#F472B6', 'gasto',          NULL),
  ('Outros',       '🔁', '#64748B', 'gasto',          NULL),
  ('Salário',      '💰', '#00E5A0', 'receita',        NULL),
  ('Freelance',    '💻', '#38BDF8', 'receita',        NULL),
  ('Rendimento',   '📈', '#00E5A0', 'receita',        NULL),
  ('Outras Receitas','💵','#6366F1','receita',         NULL),
  ('Aporte',       '📊', '#00E5A0', 'investimento',   NULL),
  ('Transferência','↔️', '#94A3B8', 'transferencia',  NULL),
  ('Pagamento Fatura','💳','#A78BFA','transferencia',  NULL);
