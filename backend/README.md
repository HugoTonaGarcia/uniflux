# Uniflux - Backend REST API

API REST desenvolvida em Node.js com Express e Prisma ORM para o sistema **Uniflux** (UNIFEB).

---

## 🛠️ Tecnologias e Bibliotecas
- **Runtime:** Node.js (v20+ com suporte nativo a ESM)
- **Framework:** Express.js
- **Banco de Dados & ORM:** PostgreSQL com Prisma ORM
- **Segurança:** Helmet, CORS restrito, bcryptjs (hashing), jsonwebtoken (JWT com validade de 7 dias) e express-rate-limit
- **Validação de Dados:** Zod

---

## ⚙️ Variáveis de Ambiente

Crie o arquivo `.env` na pasta `backend` com base no `.env.example`:

```bash
cp .env.example .env
```

| Variável | Descrição | Exemplo |
| :--- | :--- | :--- |
| `PORT` | Porta onde a API irá escutar | `3001` |
| `NODE_ENV` | Ambiente de execução | `development` ou `production` |
| `CORS_ORIGIN` | URL do front-end autorizada | `http://localhost:5173` ou URL do Vercel |
| `JWT_SECRET` | Chave secreta para assinatura dos tokens | String criptográfica segura |
| `DATABASE_URL` | String de conexão com o banco de dados PostgreSQL | Ver opções abaixo |
| `SEED_ADMIN_PASSWORD` | Senha inicial do administrador para o seed | Definida pelo operador no `.env` |

### 🐘 Configuração do PostgreSQL (Local ou Remoto)

Você pode usar tanto uma instância local quanto um banco de dados em nuvem:

#### 1. PostgreSQL Local
Se você possui o PostgreSQL instalado na sua máquina:
```env
DATABASE_URL="postgresql://postgres:sua_senha@localhost:5432/uniflux?schema=public"
```

#### 2. PostgreSQL Remoto na Nuvem (Recomendado para o Hackathon / Demonstração)
Você pode criar gratuitamente um banco em provedores como **Neon**, **Supabase**, **Railway** ou **Render** e colar a URL externa diretamente no `.env`:
- **Neon:** `DATABASE_URL="postgresql://usuario:senha@ep-exemplo.us-east-2.aws.neon.tech/uniflux?sslmode=require"`
- **Supabase:** `DATABASE_URL="postgresql://postgres.[ref]:senha@aws-0-[regiao].pooler.supabase.com:6543/postgres?pgbouncer=true"`
- **Railway / Render:** Use a `DATABASE_URL` fornecida no painel do serviço.

---

## 🚀 Como Rodar Localmente

1. **Instale as dependências:**
   ```bash
   npm install
   ```

2. **Gere o cliente do Prisma e aplique as migrations:**
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

3. **Execute o Seed para popular dados de demonstração:**
   > Certifique-se de configurar a variável `SEED_ADMIN_PASSWORD` no `.env` antes de rodar o comando:
   ```bash
   npm run seed
   ```

4. **Inicie o servidor em modo de desenvolvimento:**
   ```bash
   npm run dev
   ```
   A API estará rodando em `http://localhost:3001`.

---

## 👥 Contas de Demonstração (Seed)

> Todas as contas utilizam o domínio fictício `@uniflux.demo`. A senha do administrador é definida exclusivamente via variável de ambiente `SEED_ADMIN_PASSWORD`.

| Papel | Nome | E-mail | Senha | Detalhes |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | Administrador UNIFEB | `admin@uniflux.demo` | *(Definida via SEED_ADMIN_PASSWORD)* | Permissão total de moderação e gestão |
| **Calouro** | Lucas Calouro de Souza | `calouro@uniflux.demo` | `calouro123` | Sistemas de Informação (1º semestre), sem grupos ou eventos |
| **Veterano** | Mariana Duarte | `mariana.duarte@uniflux.demo` | `senha123` | SI (5º semestre), criadora de grupos |
| **Veterano** | Felipe Rocha | `felipe.rocha@uniflux.demo` | `senha123` | SI (3º semestre), monitor e criador de grupos |
| **Veterana** | Beatriz Vasconcelos | `beatriz.vasconcelos@uniflux.demo` | `senha123` | Direito (4º semestre) |
| **Veterano** | Gabriel Pires | `gabriel.pires@uniflux.demo` | `senha123` | Engenharia Civil (6º semestre) |
| **Veterana** | Camila Fernandes | `camila.fernandes@uniflux.demo` | `senha123` | Odontologia (2º semestre) |
| **Veterano** | Rafael Nogueira | `rafael.nogueira@uniflux.demo` | `senha123` | Administração (8º semestre) |

---

## 🧪 Checklist Manual de Testes (Etapa 1)

1. **Health Check:**
   - Faça uma requisição `GET http://localhost:3001/api/health`.
   - **Resultado esperado:** Retorno HTTP 200 com `{ status: "ok", servico: "Uniflux API", ... }`.
2. **Listagem de Cursos:**
   - Faça uma requisição `GET http://localhost:3001/api/cursos`.
   - **Resultado esperado:** Lista com os 6 cursos cadastrados em ordem alfabética.
3. **Login do Calouro:**
   - Faça um `POST http://localhost:3001/api/auth/login` com `{"email": "calouro@uniflux.demo", "senha": "calouro123"}`.
   - **Resultado esperado:** Retorno HTTP 200 com token JWT e dados do aluno sem o campo de hash de senha.
4. **Cadastro de Novo Aluno:**
   - Faça um `POST http://localhost:3001/api/auth/cadastro` com dados válidos.
   - **Resultado esperado:** Retorno HTTP 201 com token JWT gerado e novo aluno inserido.
5. **Autenticação com Token (`/api/auth/me`):**
   - Envie o header `Authorization: Bearer <token_recebido>` para `GET http://localhost:3001/api/auth/me`.
   - **Resultado esperado:** Dados do usuário autenticado retornados com status 200.

---

## 🌐 Configuração de Deploy (Render / Railway)

- **Comando de Build:** `npm install && npx prisma generate && npx prisma migrate deploy`
- **Comando de Start:** `npm run start`
- **Comando de Seed (opcional no console):** `npm run seed`
- **Variáveis de Ambiente:** Configure `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` e `NODE_ENV=production`.
