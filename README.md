# Uniflux - Campus Inteligente & Vida Universitária UNIFEB

> Plataforma web institucional desenvolvida para conectar a comunidade acadêmica do Centro Universitário UNIFEB.
> **Objetivo:** Reduzir fricções na jornada universitária, integrando alunos, conectando grupos de estudo, compartilhando recursos acadêmicos, divulgando eventos, centralizando avisos institucionais e fornecendo ferramentas robustas de moderação institucional.

---

## 🏛️ Estrutura do Monorepo

```text
Uniflux/
├── CONTEXTO.md            # Especificação integral do projeto, decisões arquiteturais e histórico
├── README.md              # Guia completo de execução, deploy e credenciais de teste
├── .gitignore             # Regras de exclusão globais do Git
├── backend/               # API REST em Node.js (Express + Prisma ORM + PostgreSQL)
│   ├── prisma/            # Schema relacional, seed idempotente e script seed:check
│   ├── src/               # Rotas, controladores, middlewares e validações Zod
│   ├── .env.example       # Modelo de variáveis de ambiente
│   ├── package.json       # Scripts de build, seed e seed:check
│   └── README.md
└── frontend/              # Single Page Application (React + Vite + Tailwind CSS)
    ├── public/            # Favicon e ativos estáticos
    ├── src/               # Componentes acessíveis, contextos (tema/auth), páginas e serviços
    ├── vercel.json        # Configuração de reescrita SPA para Vercel
    ├── .env.example       # Modelo de variáveis de ambiente
    ├── package.json
    └── README.md
```

---

## 🚀 Como Rodar o Projeto Localmente

### 1. Pré-requisitos
- **Node.js** v20 ou superior instalado.
- Instância do **PostgreSQL** (local ou gerenciado na nuvem, como Neon).

---

### 🐘 2. Configurando o PostgreSQL (Local ou Remoto)

No diretório `backend/`, crie o arquivo `.env` a partir do `.env.example`:

```bash
cd backend
cp .env.example .env
```

Escolha uma das opções para a variável `DATABASE_URL`:

#### Opção A: PostgreSQL Remoto na Nuvem (Recomendado para Produção / Demonstração)
Você pode utilizar o **Neon** (https://neon.tech):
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

# 1. Gerar o cliente Prisma e criar as migrations necessárias:
npx prisma generate
npx prisma migrate dev --name comentarios_removido

# 2. Executar o seed verdadeiramente idempotente:
npm run seed

# 3. Executar a auditoria e verificação de integridade e duplicatas:
npm run seed:check

# 4. Iniciar a API em modo de desenvolvimento:
npm run dev
```

A API estará operando em `http://localhost:3001` (com rota de saúde em `http://localhost:3001/api/health`).

#### Variável Especial: `SEED_RESET=true`
- O comando padrão `npm run seed` limpa e recria em transação apenas os dados vinculados a usuários `@uniflux.demo`.
- As tabelas de **FAQ** e **Serviços** são populadas apenas quando estão vazias, garantindo que o número de registros não aumente a cada execução do seed.
- Caso deseje forçar o reset completo e repovoamento do FAQ e dos Serviços, execute com `SEED_RESET=true`:
  ```bash
  # Windows PowerShell:
  $env:SEED_RESET="true"; npm run seed; Remove-Item Env:\SEED_RESET

  # Linux / macOS / Bash:
  SEED_RESET=true npm run seed
  ```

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

Para facilitar a navegação e avaliação, o sistema conta com dados fictícios sob o domínio `@uniflux.demo`:

| Papel | Nome | E-mail | Senha | Perfil no Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **Calouro SI** | Lucas Souza | `calouro@uniflux.demo` | `calouro123` | Sistemas de Informação (1º termo), sem grupos ou eventos |
| **Veterana SI** | Mariana Duarte | `mariana.duarte@uniflux.demo` | `senha123` | Sistemas de Informação (5º termo), criadora de grupos e encontros |
| **Veterano SI** | Felipe Rocha | `felipe.rocha@uniflux.demo` | `senha123` | Sistemas de Informação (3º termo), monitor |
| **Veterana Direito**| Beatriz Vasconcelos | `beatriz.vasconcelos@uniflux.demo` | `senha123` | Direito (4º termo) |
| **Administrador** | Administrador Uniflux | `admin@uniflux.demo` | *(Definida via SEED_ADMIN_PASSWORD)* | Gestor institucional com acesso exclusivo ao `/admin` |

> 💡 **Atalho na tela de Login:** Quando a variável `VITE_SHOW_DEMO_LOGIN=true` estiver configurada no `.env` do front-end, a página de login exibe botões de 1 clique para preenchimento ágil das credenciais de demonstração. Em produção, os botões permanecem ocultos. A senha do admin é configurada via variável `SEED_ADMIN_PASSWORD` (padrão de desenvolvimento: `admin123`).

---

## 🌐 Prontidão para Produção & Instruções de Deploy

### 1. Banco de Dados Gerenciado (Neon)
- Crie um projeto PostgreSQL no [Neon](https://neon.tech).
- Copie a string de conexão SSL (`postgresql://...sslmode=require`).

### 2. Back-end (Render ou Railway)
- **Root Directory:** `backend`
- **Build Command:** `npx prisma generate && npx prisma migrate deploy`
- **Start Command:** `npm run start`
- **Variáveis de Ambiente:**
  - `DATABASE_URL`: String de conexão do banco Neon.
  - `JWT_SECRET`: Chave secreta de alta entropia para assinatura de tokens.
  - `CORS_ORIGIN`: URL pública do front-end (ex.: `https://uniflux.vercel.app`).
  - `PORT`: Porta atribuída automaticamente pelo provedor (ex.: `3001`).
  - `SEED_ADMIN_PASSWORD`: Senha do Administrador institucional.

### 3. Front-end (Vercel)
- **Root Directory:** `frontend`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Variáveis de Ambiente:**
  - `VITE_API_URL`: URL pública da API no Render/Railway (ex.: `https://uniflux-api.onrender.com`).
  - `VITE_SHOW_DEMO_LOGIN`: `false` em produção (ou `true` se desejar manter atalhos de teste).
- O arquivo `vercel.json` na raiz do front-end garante que todas as rotas da SPA sejam redirecionadas para o `index.html`.

---

## 🧪 Roteiro de Testes e Validação Completo

### A. Geral e Acessibilidade
- [ ] **Rota de Saúde:** Acessar `/api/health` e validar o retorno JSON `{ "status": "ok" }`.
- [ ] **Navegação por Teclado:** Utilizar a tecla `Tab` e validar a visibilidade do anel de foco em todos os botões e links.
- [ ] **Skip Link:** Pressionar `Tab` logo no carregamento e verificar o surgimento de "Pular para o conteúdo principal".
- [ ] **Acessibilidade Visual:** Alternar o controle de tamanho de texto (A- / A+) e o tema Claro/Escuro no cabeçalho.
- [ ] **Responsividade:** Testar nos breakpoints 360 px (mobile vertical), 768 px (tablet) e 1280 px (desktop). No mobile, o menu inferior permanece fixo e no desktop a barra lateral permanece fixa com rolagem própria.
- [ ] **Página 404 e Erro Genérico:** Acessar rota inexistente (ex.: `/rota-inexistente`) e verificar a tela 404 amigável com botão de retorno.

### B. Funcionalidades de Aluno
- [ ] **Mural de Avisos:** Visualizar comunicados com filtro de curso/termo, botão de criação e exclusão de comunicados próprios.
- [ ] **Guia do Aluno:** Consultar perguntas frequentes por categoria com quebra de linha nas pílulas e pesquisar serviços do campus (bloco, sala e horários).
- [ ] **Minha Conta:** Selecionar entre os 12 avatares SVG geométricos, atualizar curso e termo, verificar rótulo "E-mail" protegido e opção "Sair da conta".
- [ ] **Grupos de Estudo e Recursos:** Entrar e sair de grupos; publicar links com validação de URL; postar recursos acadêmicos.
- [ ] **Eventos:** Confirmar presença com um clique e consultar lista de participantes.

### C. Comentários Estilo Reddit (Hierarquia até 8 níveis)
- [ ] **Conversa com 4 Níveis:** Entrar no grupo "Algoritmos I – estudo semanal" e verificar a conversa "Onde vamos nos reunir?" ramificada em 4 níveis encadeados com linha de conversa vertical.
- [ ] **Recolher e Expandir Ramos:** Clicar no botão "Recolher" ou diretamente na linha vertical de conversa para esconder o ramo. Verificar que o botão passa a exibir "Mostrar N respostas" e restaura ao clicar novamente.
- [ ] **Responder:** Clicar em "Responder" em qualquer nó. A caixa abre logo abaixo com contador de 500 caracteres, foco automático no campo, e botões "Publicar" e "Cancelar". Ao publicar, o foco transita para o novo comentário.
- [ ] **Apagar Comentário com Respostas:** Apagar um comentário que possui respostas filhas. A API marca `removido = true` e o front exibe `[comentário removido]` sem autor, preservando intactas todas as respostas filhas.
- [ ] **Apagar Comentário Folha:** Apagar um comentário sem respostas filhas. O nó é removido fisicamente da listagem.
- [ ] **Contador "Comentários (N)":** Verificar que o contador no cabeçalho reflete apenas comentários não removidos e não ocultos.

### D. Painel Administrativo e Tema Escuro (/admin)
- [ ] **Contraste WCAG AA no Tema Escuro:** Alternar para o modo escuro e acessar `/admin`. Confirmar que os cartões não ficam brancos lavados, os nomes de grupos e eventos têm contraste nítido, os botões de abas e "Atualizar" são perfeitamente legíveis.
- [ ] **Sem Rótulos em Caixa Alta:** Confirmar a remoção do rótulo "GESTÃO INSTITUCIONAL" e uso estrito de caixa de frase: "Painel administrativo", "Gestão do FAQ", "Serviços do campus".
- [ ] **Cabeçalho de Admin:** Verificar que para a conta de administrador não é exibido termo nem curso no topo da aplicação.
- [ ] **Categorias do FAQ em Linha:** Verificar que as categorias do FAQ no guia e no admin quebram de linha em vez de rolagem horizontal.
- [ ] **Moderação em Cascata de Comentários:** Ocultar um comentário no `/admin`. Confirmar que o comentário e todas as respostas filhas abaixo dele são ocultadas simultaneamente para as contas de aluno.
- [ ] **Auditoria de Integridade:** Rodar `npm run seed:check` no backend e verificar a saída limpa sem nenhuma duplicata.
