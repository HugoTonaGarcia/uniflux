# Uniflux - MVP Web para Hackathon Universitário (UNIFEB)
**Tema:** Campus Inteligente & Vida Universitária
**Objetivo:** Reduzir fricções na vida do aluno da UNIFEB, integrando calouros, conectando grupos de estudo, compartilhando recursos, divulgando eventos e centralizando avisos.

---

## COMO TRABALHAR (economia de tokens)
- Crie na raiz do repositório um arquivo CONTEXTO.md com este documento inteiro e leia-o no início de cada etapa.
- Faça UMA etapa por vez e pare para eu revisar. Antes de codar, liste o plano em poucas linhas e suas suposições. Se algo for ambíguo e não bloqueante, assuma e registre a suposição; só pergunte se for bloqueante.
- Antes de entregar cada etapa, rode build e lint e corrija os erros. Não deixe TODOs, código morto, dependências sem uso nem texto lorem ipsum.
- No chat, não repita arquivos inteiros: resuma o que mudou, liste os arquivos alterados e diga como testar.
- Idioma: toda a interface, mensagens de erro e README em português do Brasil. Datas no formato dd/mm/aaaa e fuso America/Sao_Paulo. Código e nomes de variáveis em inglês ou português, mas de forma consistente.

---

## STACK
- **Front-end:** React + Vite, React Router, Tailwind CSS, lucide-react para ícones. Hospedagem: Vercel.
- **Back-end:** Node.js + Express (API REST em /api), validação com zod, bcryptjs, jsonwebtoken, helmet, cors, express-rate-limit, multer (memoryStorage).
- **Banco:** PostgreSQL com Prisma ORM (migrations e seed). Hospedagem: Render ou Railway.
- **Estrutura:** monorepo com /frontend e /backend, cada um com README e package.json.
- **Autenticação:** e-mail + senha, JWT (validade 7 dias) enviado no cabeçalho Authorization.
- **Fontes autohospedadas:** via @fontsource (nada de links externos).

---

## REQUISITOS GERAIS
- **Mobile-first e responsivo:** no celular, barra de navegação inferior fixa (Início, Grupos, Eventos, Mural, Guia) e topo com acesso ao perfil; no desktop, navegação lateral estreita e conteúdo centralizado com largura máxima.
- Todos os dados vêm do banco; nada só em memória do navegador. Dados de demonstração 100% fictícios.
- Todas as telas têm estados de carregando, vazio e erro. Listas com limite/paginação simples.
- **Segurança:** senhas só com bcrypt; validação de entrada no back-end com zod; rate limit nas rotas de login/cadastro; helmet; CORS restrito à origem configurada; links de recursos aceitos só se começarem com http:// ou https://; todo texto vindo do usuário é renderizado como texto (sem HTML); rotas de admin protegidas por middleware.
- Na tela de cadastro, avisar em uma linha: "Versão de demonstração: use dados fictícios." Coletar apenas nome, e-mail, curso, termo e foto opcional.

---

## DIRETRIZES PERMANENTES DO PROJETO (REGRAS FIXAS)
1. **Nenhuma citação a etapas ou tecnologias em telas:** Nenhuma tela pode citar etapas, tecnologias ou o processo de construção (sem painel de "Status de Implementação"). Nas páginas ainda não construídas, nunca use a palavra "Etapa"; use apenas o título da página e o texto "Em construção".
2. **Acesso restrito (Login obrigatório):** Todas as páginas, exceto `/login` e `/cadastro`, exigem login; qualquer visitante não autenticado é redirecionado para `/login` (inclusive na rota "/"). No back-end, todas as rotas exigem autenticação obrigatória via JWT, exceto `GET /api/cursos`, `GET /api/health`, `POST /api/auth/cadastro` e `POST /api/auth/login`. Sem uso de `optionalAuth`.
3. **Tipografia e Contraste:** Base de 16 px (`text-base`); nenhum texto funcional abaixo de 14 px (`text-sm` para descrições, listas, formulários, botões); apenas tags curtas/badges podem ter 12 px (`text-xs`). Contraste WCAG AA garantido nos modos claro e escuro.
4. **Redação e Caixa de Frase:** Uso de caixa de frase em português (só a primeira letra maiúscula: "Grupos de estudo", "Minha conta", "Eventos e palestras", "Mural de avisos", "Guia do calouro"). Proibido o uso do caractere "&", devendo ser substituído por "e" em toda a interface e nos dados do seed. Sem rótulos pequenos em caixa alta acima de títulos. Cabeçalho de página: apenas o título e, no máximo, uma linha de apoio.
5. **Terminologia e Ordinais (Regra Permanente):** Na interface, usar sempre 'termo'; nunca 'semestre' (ex.: "1º termo", "Todos os termos", "Grupos para o seu curso e termo", "Termo" no cadastro, "Sistemas de Informação • 1º termo"). Em toda a interface e no seed, usar ordinais º e ª (1º termo, 5º termo), nunca o símbolo de grau (°). Os nomes internos do código e das colunas do banco de dados permanecem inalterados como 'semestre'.

---

## MODELO DE DADOS (Prisma/PostgreSQL)
- `cursos`(id, nome único)
- `usuarios`(id, nome, email único, senha_hash, curso_id, semestre 1 a 10, papel [aluno|admin], foto bytea opcional, foto_tipo opcional, foto_oculta boolean default false, foto_atualizada_em, criado_em)
- `grupos`(id, nome, descricao, disciplina, curso_id, semestre opcional, criador_id, oculto default false, criado_em)
- `grupo_membros`(grupo_id, usuario_id, entrou_em) com chave composta
- `recursos`(id, grupo_id, autor_id, titulo, url, descricao, oculto, criado_em)
- `eventos`(id, titulo, descricao, data_hora, local, curso_id opcional, grupo_id opcional, criador_id, oculto, criado_em)
- `evento_presencas`(evento_id, usuario_id) com chave composta
- `avisos`(id, autor_id, titulo, texto, curso_id, semestre opcional, oculto, criado_em)
- `comentarios`(id, autor_id, texto, grupo_id opcional, evento_id opcional, comentario_pai_id opcional com auto-relação e onDelete cascade, oculto, criado_em), com regra de pertencer a um grupo OU a um evento
- `faq`(id, pergunta, resposta, categoria, ordem)
- `servicos`(id, nome, descricao, bloco, sala, horario)
- Índices em curso_id/semestre dos grupos, eventos e avisos; índice em comentario_pai_id; onDelete em cascata onde fizer sentido.

---

## REGRAS DE NEGÓCIO
- No cadastro o aluno escolhe curso e termo. O primeiro usuário admin vem do seed.
- Quem cria um grupo entra nele automaticamente como membro. Entrar e sair são ações idempotentes. Confirmar presença em evento funciona como alternar (confirmar/cancelar).
- **Sugestões (tela Início):** grupos e eventos futuros do mesmo curso do aluno, com termo igual ao dele ou em branco, que ele ainda não tenha entrado/confirmado, ordenados por data ou número de membros. Sem tabela própria: é uma consulta.
- **Mural:** o aluno vê avisos do seu curso e termo (ou sem termo definido). Qualquer aluno cria aviso para o seu próprio curso.
- **Comentários e Respostas (nível único):** qualquer usuário logado comenta em grupos e eventos visíveis e responde a comentários existentes. Respostas são recuadas e ordenadas cronologicamente (mais antigas primeiro); comentários principais ficam com os mais recentes primeiro. Resposta a resposta vincula-se ao comentário principal da conversa. Quem apaga o comentário principal apaga também as respostas; autor ou admin podem apagar suas próprias respostas. O contador "Comentários (N)" soma comentários e respostas.
- **Moderação:** apenas o admin oculta/reexibe itens (campo oculto), oculta foto de perfil (foto_oculta) e faz CRUD de FAQ e serviços. Itens ocultos não aparecem para alunos.

---

## FOTO DE PERFIL (opcional)
- Sem foto, exibir avatar com as iniciais do nome, gerado no front-end, com cor de fundo derivada do nome usando só tons da paleta.
- No navegador, redimensionar para no máximo 256x256 e comprimir antes de enviar. No back-end, aceitar só JPG, PNG ou WebP e limitar a 200 KB.
- Endpoints para enviar/remover a própria foto e para servir a foto de um usuário (exigem login; o front busca com o token e usa URL de objeto, com cache em memória e invalidação por foto_atualizada_em). Se foto_oculta for verdadeiro, servir como se não houvesse foto.
- Mostrar a foto no perfil, na lista de membros, nos comentários e nos eventos.

---

## TELAS
- Cadastro/login;
- Início (sugestões + últimos avisos);
- Grupos (lista com busca e filtros, criar, detalhe com membros, recursos, encontros e comentários, entrar/sair);
- Eventos (lista por data, criar, detalhe com confirmar presença e comentários);
- Mural de avisos (filtrado por curso/turma, criar aviso);
- Guia do calouro (FAQ com busca + lista de serviços com bloco, sala e horário);
- Perfil (dados, foto, meus grupos e eventos, acessibilidade);
- Painel admin (moderação, FAQ, serviços).

---

## FORA DO ESCOPO (não implementar)
- Mapa interativo;
- Chat em tempo real;
- Checklist do calouro;
- Padrinhos;
- Página dedicada de acessibilidade;
- Notificações push.

---

## IDENTIDADE VISUAL (sem cara de interface gerada por IA)
- **Referência:** portal institucional da UNIFEB, sóbrio, claro e funcional. Predominância de branco e azul.
- **Paleta como tokens (variáveis CSS e tema do Tailwind; não usar as cores padrão do Tailwind):**
  - Primária azul-marinho: `#1B2A5E`
  - Secundária azul-ciano: `#1E9FD0`
  - Fundos: `#FFFFFF` e `#F3F6FA`
  - Texto: `#1A1F36`
  - Destaque dourado: `#C9A13B` (só em detalhes pontuais)
  - Modo escuro: fundo `#0F1730`, cartões `#1A2547`, texto claro.
- **Contraste mínimo:** WCAG AA (4,5:1). Texto e botões usam o azul-marinho (ou branco sobre ele); o azul-ciano só em ícones, bordas e elementos grandes.
- **Tipografia:** uma única família, Public Sans, com pesos 400/600/700, escala de tamanhos definida e títulos de tamanho moderado. Alinhamento à esquerda.
- **Espaçamento:** escala de 4/8 px. Raio de borda pequeno (6 a 8 px). Bordas finas de 1px em vez de sombras pesadas; sombra só em elementos flutuantes.
- **PROIBIDO:** gradientes, efeito vidro/blur, texto com gradiente, cartões todos idênticos com sombra grande, ícones dentro de círculos coloridos em todo lugar, emojis como ícones, seção hero centralizada com slogan, ilustrações genéricas, animações chamativas, e as cores roxo/índigo.
- **Ícones:** somente lucide-react, com traço e tamanho consistentes. Transições discretas de até 150 ms, respeitando prefers-reduced-motion.
- **Texto da interface:** escrito como um aluno falaria, curto e específico (ex.: "Você ainda não entrou em nenhum grupo. Veja os sugeridos para o seu curso."). Nada de frases de marketing, nem "Bem-vindo ao futuro". Estados vazios com orientação objetiva, sem ilustração.
- **Componentes:** densos e legíveis: listas com divisórias finas, cabeçalho de página simples com título e ação principal à direita, formulários com rótulo acima do campo e mensagens de erro claras.

---

## ACESSIBILIDADE (todas as telas)
- HTML semântico, link "pular para o conteúdo", foco visível, navegação completa por teclado, rótulos e aria-label em controles, texto alternativo em imagens, áreas de toque de pelo menos 44 px.
- No topo: botões para aumentar/diminuir a fonte (escala salva) e alternar modo escuro/contraste; respeitar prefers-color-scheme na primeira visita; salvar a preferência.

---

## DEPLOY (já preparar na Etapa 1)
- **Back-end:** ler `PORT` do ambiente; rota `GET /api/health`; comando de build `"npm install && npx prisma generate && npx prisma migrate deploy"`; comando de start; script de seed idempotente (`npm run seed`).
- **Front-end:** variável `VITE_API_URL`; `vercel.json` com rewrite de todas as rotas para `index.html` (React Router).
- **Variáveis de ambiente:** `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `VITE_API_URL`, `SEED_ADMIN_PASSWORD` (senha do admin no seed, sem valor fixo no código/docs) e `VITE_SHOW_DEMO_LOGIN` (exibir botões de login de teste só se true, desligados em produção), todas documentadas em `.env.example`. Nunca versionar `.env`.
- **Prevenção de Cold-Start:** como a hospedagem gratuita pode "dormir", o front deve mostrar uma mensagem amigável ("Acordando o servidor, aguarde alguns segundos...") quando a primeira requisição demorar.
- **README:** como rodar localmente, como fazer deploy, contas de demonstração (e-mails fictícios com domínio `@uniflux.demo`) e checklist manual de testes da etapa.

---

## SEED (pensado para a demo)
- 6 cursos de exemplo (incluindo Sistemas de Informação);
- 12 grupos com nomes e disciplinas realistas e distribuídos em cursos e termos (incluir vários para Sistemas de Informação 1º termo e alguns sem termo definido);
- 10 eventos futuros (datas relativas a hoje, nos próximos dias);
- 6 avisos;
- 12 perguntas de FAQ;
- 8 serviços (secretaria, biblioteca, laboratórios, etc.);
- 1 admin e 6 alunos de exemplo com avatar/foto fictícia e domínio `@uniflux.demo`. A senha do admin é configurada via `SEED_ADMIN_PASSWORD`.
- **Importante:** Nenhum aluno de demonstração de Sistemas de Informação 1º termo deve estar em grupos ainda, para que a demo mostre o fluxo do calouro do zero.

---

## ENTREGA EM ETAPAS (uma por vez, parando para revisão)
- **Etapa 1:** estrutura do monorepo, CONTEXTO.md, tokens de design e layout base (barra superior e navegação), schema do Prisma, migrations, seed, API de cadastro/login, telas de cadastro/login com curso e termo, rota de saúde, configuração de deploy e README.
- **Etapa 2:** grupos (listar, criar, entrar/sair, detalhe) e tela Início com sugestões automáticas.
- **Etapa 3:** recursos e comentários com respostas (nível único) nos grupos; eventos com confirmação de presença e comentários com respostas.
- **Etapa 4:** mural de avisos, Guia do calouro, perfil com acessibilidade e foto de perfil.
- **Etapa 5:** painel admin e ajustes finais de responsividade, acessibilidade e estados de tela.
