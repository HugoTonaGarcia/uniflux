# Uniflux - Campus Inteligente & Vida Universitária UNIFEB

> MVP Web desenvolvido para o Hackathon Universitário UNIFEB 2026.
> **Objetivo:** Reduzir fricções na vida do estudante, integrando calouros, conectando grupos de estudo, compartilhando recursos acadêmicos, divulgando eventos e centralizando avisos do campus.

---

## 🏛️ Estrutura do Monorepo

```text
Uniflux/
├── CONTEXTO.md            # Especificação integral do projeto e diretrizes de desenvolvimento
├── README.md              # Guia geral de execução, deploy e credenciais de teste
├── .gitignore             # Regras de exclusão globais do Git
├── backend/               # API REST em Node.js (Express + Prisma ORM + PostgreSQL)
│   ├── prisma/            # Schema do banco de dados e script de Seed idempotente
│   ├── src/               # Rotas, controladores e middlewares de segurança
│   ├── .env.example       # Modelo de variáveis de ambiente
│   ├── package.json
│   └── README.md
└── frontend/              # Single Page Application (React + Vite + Tailwind CSS)
    ├── public/            # Favicon e ativos estáticos
    ├── src/               # Componentes, contextos (tema/auth), páginas e serviços
    ├── vercel.json        # Configuração de reescrita SPA para Vercel
    ├── .env.example       # Modelo de variáveis de ambiente
    ├── package.json
    └── README.md
```

---

## 🚀 Como Rodar o Projeto Localmente

### 1. Pré-requisitos
- **Node.js** v20 ou superior instalado.
- Uma instância de banco de dados **PostgreSQL** (local ou remota na nuvem).

---

### 🐘 2. Configurando o PostgreSQL (Local ou Remoto)

No diretório `backend/`, crie o arquivo `.env` a partir do `.env.example`:

```bash
cd backend
cp .env.example .env
```

Escolha uma das opções para a variável `DATABASE_URL`:

#### Opção A: PostgreSQL Remoto na Nuvem (Mais Rápido / Recomendado para Demo)
Você pode criar um banco PostgreSQL gratuito em segundos em serviços como **Neon** (https://neon.tech), **Supabase** (https://supabase.com) ou **Railway** (https://railway.app):
```env
DATABASE_URL="postgresql://usuario:senha@ep-exemplo.us-east-2.aws.neon.tech/uniflux?sslmode=require"
```

#### Opção B: PostgreSQL Local
Se possuir o PostgreSQL instalado em sua máquina local:
```env
DATABASE_URL="postgresql://postgres:sua_senha@localhost:5432/uniflux?schema=public"
```

---

### 3. Configurando e Iniciando o Back-end

No terminal, acesse a pasta `backend/`:

```bash
cd backend
npm install

# Gerar o cliente Prisma e aplicar as tabelas no banco:
npx prisma generate
npx prisma migrate dev --name init

# Executar o seed idempotente com dados da demonstração:
npm run seed

# Iniciar a API em modo de desenvolvimento:
npm run dev
```

A API estará operando em `http://localhost:3001` (com rota de saúde em `http://localhost:3001/api/health`).

---

### 4. Configurando e Iniciando o Front-end

Em outro terminal, acesse a pasta `frontend/`:

```bash
cd frontend
cp .env.example .env
npm install

# Iniciar o servidor de desenvolvimento:
npm run dev
```

Abra seu navegador em `http://localhost:5173`.

---

## 👥 Contas de Demonstração (Seed)

Para facilitar a avaliação da banca, foram criadas contas de teste pré-configuradas:

| Papel | Nome | E-mail | Senha | Perfil no Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **Calouro SI** | Lucas Calouro de Souza | `calouro@unifeb.edu.br` | `calouro123` | Sistemas de Informação (1º semestre), sem grupos ou eventos cadastrados |
| **Veterana SI** | Mariana Duarte | `mariana.duarte@unifeb.edu.br` | `senha123` | Sistemas de Informação (5º semestre), criadora de grupos e eventos |
| **Veterano SI** | Felipe Rocha | `felipe.rocha@unifeb.edu.br` | `senha123` | Sistemas de Informação (3º semestre), monitor |
| **Veterana Direito**| Beatriz Vasconcelos | `beatriz.vasconcelos@unifeb.edu.br` | `senha123` | Direito (4º semestre) |
| **Administrador** | Administrador UNIFEB | `admin@unifeb.edu.br` | `admin123` | Gestor institucional com acesso total de moderação |

> 💡 **Dica na tela de Login:** Na página de login há botões de 1 clique para autopreencher as credenciais de Calouro, Veterana ou Administrador.

---

## 🌐 Instruções de Deploy

### Back-end (Render / Railway)
- **Root Directory:** `backend`
- **Comando de Build:** `npm install && npx prisma generate && npx prisma migrate deploy`
- **Comando de Start:** `npm run start`
- **Variáveis de Ambiente:** `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (URL do Vercel) e `PORT`.

### Front-end (Vercel)
- **Root Directory:** `frontend`
- **Framework Preset:** Vite
- **Variável de Ambiente:** `VITE_API_URL` (apontando para a URL do backend no Render/Railway).
- O arquivo `vercel.json` garante o roteamento SPA de todas as páginas para o `index.html`.

---

## 🧪 Checklist Manual de Testes (Etapa 1)

- [ ] **Rota de Saúde:** Acessar `http://localhost:3001/api/health` e receber status 200 `{ status: "ok" }`.
- [ ] **Acessibilidade:** Testar navegação por `Tab`, conferir o link "Pular para o conteúdo" e alternar fontes (A- / A+) e Modo Escuro.
- [ ] **Design UNIFEB:** Verificar ausência de gradientes ou roxo, foco em tons de azul-marinho (`#1B2A5E`), azul-ciano (`#1E9FD0`) e tipografia Public Sans.
- [ ] **Responsividade:** Alternar entre visualização desktop (barra lateral) e mobile (barra inferior fixa).
- [ ] **Login:** Acessar com a conta do calouro (`calouro@unifeb.edu.br`) e verificar o avatar gerado dinamicamente com as iniciais "LS".
- [ ] **Cadastro:** Criar uma nova conta escolhendo curso e semestre, observando o aviso de dados fictícios e o redirecionamento automático.
