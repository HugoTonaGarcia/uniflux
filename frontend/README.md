# Uniflux - Front-end Web

Interface web moderna, acessível e responsiva construída para a comunidade acadêmica do **UNIFEB**.

---

## 🛠️ Tecnologias e Bibliotecas
- **Framework:** React + Vite (ESM nativo)
- **Roteamento:** React Router DOM (v6)
- **Estilização:** Tailwind CSS (tokens exclusivos da identidade institucional da UNIFEB)
- **Ícones:** Lucide React
- **Tipografia:** Public Sans autohospedada via `@fontsource/public-sans` (sem conexões CDN externas)
- **Hospedagem:** Vercel (com reescrita de rotas SPA via `vercel.json`)

---

## 🎨 Identidade Visual e Acessibilidade
- **Paleta de cores:** Azul-marinho `#1B2A5E`, Azul-ciano `#1E9FD0`, Dourado `#C9A13B`, Fundos `#FFFFFF` e `#F3F6FA`, Modo Escuro `#0F1730` e `#1A2547`.
- **Contraste mínimo:** WCAG AA (4,5:1).
- **Acessibilidade ativa:**
  - Link oculto "Pular para o conteúdo principal" ativado por foco de teclado (`Tab`).
  - Botões no cabeçalho para ajuste dinâmico da escala de fonte (A- e A+), salvos em `localStorage`.
  - Alternância de tema escuro e claro com persistência e detecção automática do sistema.
  - Alerta amigável e automático de "cold-start" em caso de servidores gratuitos em repouso.
  - Áreas de toque de pelo menos 44px e foco visível.

---

## ⚙️ Variáveis de Ambiente

Crie o arquivo `.env` na pasta `frontend` a partir do `.env.example`:

```bash
cp .env.example .env
```

| Variável | Descrição | Padrão Local |
| :--- | :--- | :--- |
| `VITE_API_URL` | URL base do backend REST API | `http://localhost:3001` |

---

## 🚀 Como Rodar Localmente

1. **Instale as dependências:**
   ```bash
   npm install
   ```

2. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
   Acesse a aplicação no navegador em `http://localhost:5173`.

3. **Para gerar a build de produção:**
   ```bash
   npm run build
   ```

---

## 🌐 Deploy no Vercel

1. Vincule o repositório no [Vercel](https://vercel.com).
2. Configure o **Root Directory** como `frontend`.
3. Defina a variável de ambiente `VITE_API_URL` com a URL pública do seu backend (ex: `https://uniflux-api.onrender.com`).
4. O arquivo `vercel.json` já configurado garante que rotas como `/login`, `/cadastro` e `/grupos` sejam redirecionadas corretamente para o `index.html`.

---

## 🧪 Checklist Manual de Testes (Etapa 1)

1. **Acessibilidade:**
   - Pressione `Tab` no primeiro carregamento e verifique o botão "Pular para o conteúdo principal".
   - Clique em `A+` e `A-` no cabeçalho e confirme que a fonte de toda a interface é redimensionada.
   - Recarregue a página e verifique se o tamanho escolhido permaneceu salvo.
   - Clique no ícone de Sol/Lua e teste a alternância do Modo Escuro.
2. **Navegação Responsiva:**
   - Reduza a largura da janela para < 768px (modo celular) e confira a barra inferior fixa com 5 botões.
   - Em telas maiores, confira a barra lateral estreita à esquerda e o conteúdo centralizado.
3. **Cadastro com Dados de Demonstração:**
   - Acesse `/cadastro`.
   - Verifique a mensagem: *"Versão de demonstração: use dados fictícios."*
   - Observe a prévia do avatar com as iniciais do nome sendo atualizada em tempo real.
   - Selecione o curso e semestre e envie o formulário. O login automático deve redirecionar para a Home.
4. **Login e Demonstração Rápida:**
   - Acesse `/login`.
   - Clique no botão "Calouro SI" para autopreencher as credenciais de teste do seed.
   - Clique em "Entrar no Uniflux" e confirme que o cabeçalho exibe o avatar do aluno e curso.
