-- ============================================================
-- FINZEN — Ajuste de Permissões das Novas Tabelas
-- Execute este arquivo no SQL Editor do Supabase para corrigir o erro
-- "permission denied for table vinculos" e garantir que todas as novas tabelas
-- tenham permissões corretas para usuários autenticados.
-- ============================================================

-- Garante que a role 'authenticated' e 'service_role' tenham acesso completo às novas tabelas
GRANT ALL ON TABLE public.vinculos TO authenticated, service_role, postgres;
GRANT ALL ON TABLE public.recorrencias TO authenticated, service_role, postgres;
GRANT ALL ON TABLE public.saldos_diarios TO authenticated, service_role, postgres;

-- Garante acesso nas sequências (se houverem)
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role, postgres;
