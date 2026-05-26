# 🚀 Finzen — Instruções de Atualização

## O que mudou nesta versão

### 🐛 Bugs corrigidos
1. **Trigger de usuário** — criação automática em `public.users` ao cadastrar
2. **Filtro de mês no Dashboard** — KPIs agora calculam só o mês atual
3. **Saldo local correto** — receitas creditam o cofre destino corretamente
4. **Trigger de saldo com UPDATE** — editar lançamento reverte e reaplica saldo
5. **Filtro por user_id** — lançamentos/cofres sempre filtram por usuário logado

### ✨ Novo
- **Editar e excluir cofres** — botões ✏️ e 🗑️ em cada card
- **Excluir lançamentos** — botão 🗑️ na listagem, saldo revertido automaticamente
- **Sidebar com nome do usuário** — avatar com iniciais + nome no rodapé
- **Página Relatórios** — fluxo mensal (barras), saldo (linha), gastos por categoria (pizza), por tipo de pagamento, por cofre
- **Página Metas** — CRUD completo com barra de progresso em tempo real
- **Página Investimentos** — carteira com gráfico de alocação, aportes, rentabilidade
- **APIs completas** — PUT/DELETE em lançamentos, cofres, metas e investimentos

---

## 📋 Passo a passo para aplicar

### 1. Execute o SQL no Supabase

Acesse: https://supabase.com/dashboard/project/tdmmbtqdkrujuuzmmcdy/sql/new

Cole e execute o conteúdo de:
```
supabase/migrations/002_correcoes_e_melhorias.sql
```

> Isso cria o trigger de usuário, corrige o trigger de saldo e ajusta as policies.

---

### 2. Copie os arquivos para o projeto

Substitua os arquivos abaixo no seu projeto local em `D:\APPsDev\finzen`:

```
src/
  app/
    (app)/
      layout.tsx                          ← Sidebar com usuário
      dashboard/page.tsx                  ← Filtro de mês correto
      lancamentos/page.tsx                ← Filtro por user_id
      relatorios/page.tsx                 ← NOVO
      metas/page.tsx                      ← NOVO
      investimentos/page.tsx              ← NOVO
    api/v1/
      lancamentos/route.ts                ← PUT + DELETE
      cofres/route.ts                     ← PUT + DELETE
      metas/route.ts                      ← NOVO
      investimentos/route.ts              ← NOVO
  components/
    layout/Sidebar.tsx                    ← Com usuário
    dashboard/DashboardClient.tsx         ← KPIs corrigidos
    lancamentos/LancamentosClient.tsx     ← Com excluir
    cofres/CofresClient.tsx               ← Com editar/excluir
    relatorios/RelatoriosClient.tsx       ← NOVO
    metas/MetasClient.tsx                 ← NOVO
    investimentos/InvestimentosClient.tsx ← NOVO
  lib/
    api.ts                                ← Todas as funções
  types/
    index.ts                              ← Tipos completos
supabase/migrations/
  002_correcoes_e_melhorias.sql           ← Execute no Supabase
```

---

### 3. Commit e push

```bash
cd D:\APPsDev\finzen
git add -A
git commit -m "feat: relatórios, metas, investimentos + correções de bugs"
git push
```

O Vercel fará o deploy automaticamente.

---

## ⚠️ Importante

- Execute o SQL **antes** de fazer deploy — o trigger de usuário é crítico
- Se o Breitner ou Leticia já têm conta mas não aparecem em `public.users`, o SQL migration já faz o INSERT retroativo
- O saldo dos cofres é sempre recalculado pelo trigger no banco — o frontend apenas reflete localmente até recarregar
