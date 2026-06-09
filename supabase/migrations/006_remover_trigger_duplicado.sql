-- ============================================================
-- FINZEN — Remoção de Trigger Duplicado
-- Execute este arquivo no SQL Editor do Supabase para remover o trigger
-- legado 'trg_criar_perfil' que estava causando conflitos.
-- ============================================================

DROP TRIGGER IF EXISTS trg_criar_perfil ON auth.users;
