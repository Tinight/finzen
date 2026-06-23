<div align="center">
  <h1>💰 Finzen</h1>
  <p><strong>Controle Financeiro Pessoal com Inteligência Artificial</strong></p>

  ![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
  ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
  ![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green?style=flat-square&logo=supabase)
  ![Gemini](https://img.shields.io/badge/Google-Gemini_AI-orange?style=flat-square&logo=google)
  ![PWA](https://img.shields.io/badge/PWA-Instalável-purple?style=flat-square)
</div>

---

## 📱 Sobre o Projeto

O **Finzen** é um app de controle financeiro pessoal completo, construído como projeto de estudo e portfólio. Combina uma interface moderna com IA generativa para registrar gastos em linguagem natural, gerar análises mensais e responder perguntas sobre suas finanças.

O app é **instalável como PWA** (funciona como app nativo no celular e desktop sem precisar de loja).

> [!TIP]
> **🚀 Modo Demonstração Inteligente (Portfólio):**
> O projeto conta com um **Modo Demo autônomo**! Se o app for acessado ou rodado localmente sem as chaves de banco de dados do Supabase configuradas, ele entra automaticamente em modo de simulação no navegador do usuário. Toda a interatividade (adicionar lançamentos, criar cofres, gráficos e chat de IA simulado) funciona persistindo as alterações no `localStorage`. Isso permite que visitantes e recrutadores testem a aplicação por completo instantaneamente!


---

## ✨ Funcionalidades

### 💳 Gestão Financeira
- **Cofres** — contas bancárias, cartões de crédito, dinheiro físico e corretoras
- **Lançamentos** — registro completo com busca avançada, filtros e importação CSV/OFX
- **Fatura do cartão** — visualização por período de fechamento com detalhamento
- **Parcelamentos** — gera lançamentos mensais automaticamente
- **Recorrências** — gastos fixos mensais com alertas de vencimento
- **Financiamentos** — controle de parcelas com barra de progresso
- **Investimentos** — aportes e acompanhamento de ativos
- **Metas** — limites de gasto com alertas automáticos

### 🤖 Inteligência Artificial (Google Gemini)
- **Registrar por texto** — "gastei 50 no mercado no débito" → lançamento criado
- **Detecta parcelamentos** — "comprei celular 2400 em 12x" → cria parcelamento automaticamente
- **Detecta recorrências** — "todo mês pago 800 de aluguel" → cria recorrência
- **Chat financeiro** — responde perguntas com seus dados reais ("estou no azul?")
- **Análise mensal** — nota 1-10, pontos positivos, atenção e dicas personalizadas
- **Categorização automática** — sugere categoria pela descrição do lançamento

### 📊 Relatórios
- Gráficos de barras, pizza e linha (Recharts)
- Comparativo com mês anterior
- Previsão de fechamento do mês
- Exportar PDF completo
- Compartilhar extrato como imagem (Web Share API)

### 👫 Modo Casal
- Vincular parceiro pelo email
- KPIs comparativos lado a lado
- Gráfico de evolução patrimonial do casal

### 📱 PWA + Mobile
- Instalável como app nativo (Android, iOS, Desktop)
- Layout 100% responsivo
- Bottom navigation no mobile
- Splash screen animada
- Notificações inteligentes na sidebar

---

## 🛠️ Stack Técnica

| Camada | Tecnologia |
|---|---|
| **Frontend** | Next.js 14 (App Router) + TypeScript |
| **Estilização** | Tailwind CSS + CSS-in-JS |
| **Banco de dados** | Supabase (PostgreSQL) |
| **Autenticação** | Supabase Auth (email/senha + Google OAuth) |
| **IA** | Google Gemini 1.5 Flash |
| **Gráficos** | Recharts |
| **PDF** | jsPDF + jsPDF-AutoTable |
| **PWA** | next-pwa (Workbox) |
| **Deploy** | Vercel |

### Arquitetura
```
src/
├── app/
│   ├── (app)/          ← 16 páginas protegidas
│   ├── api/v1/         ← 19 endpoints REST
│   └── auth/           ← Login, cadastro, OAuth callback
├── components/         ← 23 componentes
├── lib/
│   ├── supabase/       ← Client e Server separados
│   ├── api.ts          ← Abstração das chamadas
│   └── utils.ts        ← Formatação e helpers
└── types/              ← Tipos TypeScript globais
```

### Banco de Dados
- **12 tabelas** com relacionamentos e índices
- **RLS (Row Level Security)** em todas as tabelas
- **Triggers** automáticos para saldo dos cofres
- **10 migrations** versionadas

---

## 🚀 Como Rodar Localmente

### ⚡ Modo Rápido (Sem Configurar Banco de Dados)
Se você quer apenas rodar o aplicativo localmente de forma rápida para testar o **Modo Demo**, você não precisa configurar o Supabase. Basta:

1. Clone o repositório:
   ```bash
   git clone https://github.com/Tinight/finzen.git
   cd finzen
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Inicie em desenvolvimento:
   ```bash
   npm run dev
   ```
4. Abra [http://localhost:3000](http://localhost:3000) e aproveite!

---

### 🛠️ Modo Completo (Com Supabase e Integrações)

### Pré-requisitos
- Node.js 18+
- Conta no [Supabase](https://supabase.com) (gratuito)
- Chave da API do [Google AI Studio](https://aistudio.google.com) (gratuito)

### 1. Clone e Instale
```bash
git clone https://github.com/Tinight/finzen.git
cd finzen
npm install
```

### 3. Configure as variáveis de ambiente
```bash
cp .env.example .env.local
```

Edite o `.env.local` com suas chaves:
```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
GEMINI_API_KEY=AIzaSy...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Configure o banco de dados
No Supabase → SQL Editor, execute as migrations em ordem:
```
supabase/migrations/001_schema_inicial.sql
supabase/migrations/002_correcoes_e_melhorias.sql
supabase/migrations/003_parcelamentos_recorrencias_fatura.sql
supabase/migrations/004_modo_casal.sql
supabase/migrations/005_onboarding.sql
```

### 5. Rode em desenvolvimento
```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000)

---

## 📁 Estrutura do Banco

```sql
users          → perfil do usuário
cofres         → contas, cartões, corretoras
cartoes_detalhe → limite e datas do cartão
categorias     → categorias do sistema + personalizadas
lancamentos    → todas as movimentações
parcelamentos  → compras parceladas
recorrencias   → gastos fixos mensais
financiamentos → financiamentos com parcelas
investimentos  → ativos de investimento
aportes        → histórico de aportes
metas          → metas financeiras
vinculos       → modo casal (vínculo entre usuários)
```

---

## 🔒 Segurança

- RLS ativo em todas as tabelas — cada usuário só acessa seus dados
- Chaves de API apenas no servidor (nunca `NEXT_PUBLIC_` nas chaves privadas)
- Middleware de autenticação em todas as rotas protegidas
- Rate limiting nas APIs de IA (15 req/min por usuário)
- `.env.local` no `.gitignore` — nenhuma credencial no repositório

---

## 📸 Screenshots

> *Em breve*

---

## 📄 Licença

MIT — use à vontade para estudos e portfólio.

---

<div align="center">
  Feito com ☕ por <a href="https://github.com/Tinight">Tinight</a>
</div>
