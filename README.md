# FINZEN — API Backend

Controle financeiro pessoal com rastreamento completo de origem e destino.

## Estrutura do Projeto

```
finzen/
├── src/
│   ├── server.js              ← Ponto de entrada
│   ├── lib/
│   │   └── supabase.js        ← Conexão com banco
│   ├── middleware/
│   │   └── auth.js            ← Validação JWT
│   ├── routes/
│   │   ├── auth.js            ← Login, cadastro, perfil
│   │   ├── cofres.js          ← Bancos, cartões, corretoras
│   │   ├── lancamentos.js     ← Movimentações financeiras
│   │   ├── ia.js              ← Assistente IA (texto/áudio/foto)
│   │   ├── relatorios.js      ← Relatórios por cartão, banco, mês
│   │   └── dashboard.js       ← Dados do dashboard
│   └── services/
│       ├── ia.js              ← Integração com Claude API
│       └── saldo.js           ← Atualização de saldos dos cofres
├── .env.example               ← Variáveis de ambiente necessárias
├── package.json
└── README.md
```

## Setup (Passo a Passo)

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
```bash
cp .env.example .env
# Edite o .env com suas chaves
```

### 3. Configurar o Supabase
1. Crie um projeto em https://app.supabase.com
2. Vá em SQL Editor e execute o SQL do documento `Finzen-Banco-de-Dados.docx`
3. Copie a URL e as chaves para o `.env`

### 4. Rodar em desenvolvimento
```bash
npm run dev
```

### 5. Verificar se está rodando
```bash
curl http://localhost:3001/health
```

## Rotas Disponíveis

### Autenticação
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | /api/v1/auth/signup | Criar conta |
| POST | /api/v1/auth/login  | Login |
| POST | /api/v1/auth/logout | Logout |
| GET  | /api/v1/auth/me     | Meu perfil |
| PATCH| /api/v1/auth/me     | Atualizar perfil |

### Cofres
| Método | Rota | Descrição |
|--------|------|-----------|
| GET  | /api/v1/cofres           | Listar cofres |
| POST | /api/v1/cofres           | Criar cofre |
| GET  | /api/v1/cofres/:id       | Detalhar cofre |
| PATCH| /api/v1/cofres/:id       | Atualizar cofre |
| GET  | /api/v1/cofres/patrimonio| Patrimônio total |

### Lançamentos
| Método | Rota | Descrição |
|--------|------|-----------|
| GET    | /api/v1/lancamentos     | Listar com filtros |
| POST   | /api/v1/lancamentos     | Criar lançamento |
| GET    | /api/v1/lancamentos/:id | Detalhar |
| PATCH  | /api/v1/lancamentos/:id | Editar |
| DELETE | /api/v1/lancamentos/:id | Excluir + reverter saldo |

### Assistente IA
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | /api/v1/ia/interpretar | Interpreta texto |
| POST | /api/v1/ia/audio       | Transcreve áudio |
| POST | /api/v1/ia/foto        | OCR de comprovante |
| POST | /api/v1/ia/confirmar   | Salva após IA |

### Relatórios
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | /api/v1/relatorios/cartao  | Por cartão + mês |
| GET | /api/v1/relatorios/banco   | Extrato bancário |
| GET | /api/v1/relatorios/mensal  | Resumo do mês |
| GET | /api/v1/relatorios/evolucao| Evolução patrimonial |

### Dashboard
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | /api/v1/dashboard/resumo  | Dados completos do dashboard |
| GET | /api/v1/dashboard/evolucao| Gráfico de evolução |

## Exemplo de Uso — Registrar um Gasto

```bash
# 1. Login
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"seu@email.com","senha":"suasenha"}'

# 2. Usar o token retornado para registrar um gasto
curl -X POST http://localhost:3001/api/v1/lancamentos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN" \
  -d '{
    "descricao": "Mercado Extra",
    "valor": 285.40,
    "tipo_movimento": "debito",
    "natureza": "saida",
    "cofre_origem_id": "uuid-do-bradesco",
    "categoria_id": "uuid-da-alimentacao"
  }'

# 3. Ou use a IA para interpretar texto natural
curl -X POST http://localhost:3001/api/v1/ia/interpretar \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN" \
  -d '{"mensagem": "gastei 285 no mercado debito Bradesco"}'
```

## Deploy

### Vercel (Frontend — Next.js)
```bash
vercel deploy
```

### Railway (Backend — esta API)
1. Conecte o repositório no Railway
2. Configure as variáveis de ambiente
3. Deploy automático

---

**Finzen API v1.0** | Maio 2026
