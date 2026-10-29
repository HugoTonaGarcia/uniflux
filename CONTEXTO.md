# Uniflux - MVP Web para Hackathon Universitário (UNIFEB)
**Tema:** Campus Inteligente & Vida Universitária
**Objetivo:** Reduzir fricções na vida do aluno da UNIFEB, integrando alunos calouros e veteranos, conectando grupos de estudo, compartilhando recursos, divulgando eventos e centralizando avisos.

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
- **Banco:** PostgreSQL com Prisma ORM (migrations e seed). Hospedagem: Render ou Railway (ou Neon).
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
3. **Tipografia e Contraste:** Base de 16 px (`text-base`); nenhum texto funcional abaixo de 14 px (`text-sm` para descrições, listas, formulários, botões); apenas tags curtas/badges podem ter 12 px (`text-xs`). Contraste WCAG AA garantido nos modos claro e escuro. Eliminação de cores fixas (como bg-white sem variante escura) e uso estrito de tokens do tema.
4. **Redação e Caixa de Frase:** Uso de caixa de frase em português (só a primeira letra maiúscula: "Grupos de estudo", "Minha conta", "Eventos e palestras", "Mural de avisos", "Guia do aluno", "Painel administrativo", "Gestão do FAQ", "Serviços do campus"). Proibido o uso do caractere "&", devendo ser substituído por "e" em toda a interface e nos dados do seed. Sem rótulos pequenos em caixa alta acima de títulos. Cabeçalho de página: apenas o título e, no máximo, uma linha de apoio. No cabeçalho global, para administrador não exibir termo nem curso.
5. **Terminologia e Ordinais (Regra Permanente):** Na interface, usar sempre 'termo'; nunca 'semestre' (ex.: "1º termo", "Todos os termos", "Grupos para o seu curso e termo", "Termo" no cadastro, "Sistemas de Informação • 1º termo"). Em toda a interface e no seed, usar ordinais º e ª (1º termo, 5º termo), nunca o símbolo de grau (°). Os nomes internos do código e das colunas do banco de dados permanecem inalterados como 'semestre'.
6. **Não inventar horários nem regras da instituição (Regra Permanente):** Nunca inventar horários de atendimento, números de telefone, prazos oficiais nem regras da instituição que não tenham sido fornecidos. Nos serviços do campus, o campo `horario` permanece vazio por padrão no seed, a interface oculta a linha de horário sempre que estiver vazia, e as descrições dos locais repetem estritamente o que consta na legenda do mapa (ou `"Bloco N no mapa."` quando há apenas o nome), sem verbos, adjetivos, explicações extras ou expansão de siglas.

---

## MODELO DE DADOS (Prisma/PostgreSQL)
- `cursos`(id, nome único)
- `usuarios`(id, nome, email único, senha_hash, curso_id, semestre [1 a 10 representando o termo], papel [aluno|professor|admin], avatar opcional texto [av-01 a av-12, nulo = iniciais], criado_em)
- `grupos`(id, nome, descricao, disciplina, curso_id, semestre opcional [termo do grupo], criador_id, oculto default false, criado_em)
- `grupo_membros`(grupo_id, usuario_id, entrou_em) com chave composta
- `recursos`(id, grupo_id, autor_id, titulo, url, descricao, oculto, criado_em)
- `eventos`(id, titulo, descricao, data_hora, local, curso_id opcional, grupo_id opcional, criador_id, oculto, criado_em)
- `evento_presencas`(evento_id, usuario_id) com chave composta
- `avisos`(id, autor_id, titulo, texto, curso_id, semestre opcional [termo do aviso], oculto, criado_em)
- `duvidas`(id, titulo até 120, texto até 1000, autor_id, curso_id, semestre opcional [termo da dúvida], oculto default false, melhor_resposta_id opcional único referenciando `comentarios`, criada_em)
- `comentarios`(id, autor_id, texto, grupo_id opcional, evento_id opcional, duvida_id opcional, comentario_pai_id opcional com auto-relação e onDelete cascade, oculto, removido default false, criado_em), com regra estrita de pertencer a exatamente UM alvo (grupo, evento ou dúvida) validada no back-end
- `faq`(id, pergunta, resposta, categoria, ordem)
- `servicos`(id, nome, descricao, bloco, sala, horario, bloco_mapa opcional [inteiro de 1 a 24], ordem default 0)
- `votos_uteis`(comentario_id, usuario_id, criado_em) com chave composta e onDelete cascade
- `votos_uteis_duvidas`(duvida_id, usuario_id, criado_em) com chave composta e onDelete cascade
- Índices em curso_id/semestre dos grupos, eventos, avisos e dúvidas; índice em comentario_pai_id; onDelete em cascata onde fizer sentido.

---

## REGRAS DE NEGÓCIO
- No cadastro o usuário entra sempre como `aluno` (ninguém vira `professor` pelo cadastro; só o `admin` altera o papel entre `aluno` e `professor` em `/admin`). O primeiro usuário `admin` e os 2 professores de demonstração vêm do seed.
- **Papel de Professor (`professor`) e Selos:** selo textual `"Professor"` ao lado do nome em comentários, dúvidas, avisos e listas (distinto do selo `"Admin"`). O professor pode publicar avisos oficiais para qualquer curso e termo (com selo) e apagar os próprios; criar, editar, apagar e reordenar FAQ e serviços; responder dúvidas, marcar/desmarcar `"Melhor resposta"` e ocultar comentários dentro das dúvidas. O professor NÃO pode moderar grupos, recursos ou eventos, ocultar dúvidas inteiras ou avisos de terceiros, nem ver ou alterar usuários e papéis.
- Quem cria um grupo entra nele automaticamente como membro. Entrar e sair são ações idempotentes. Confirmar presença em evento funciona como alternar (confirmar/cancelar).
- **Sugestões (tela Início):** grupos e eventos futuros do mesmo curso do aluno, com termo igual ao dele ou em branco, que ele ainda não tenha entrado/confirmado, ordenados por data ou número de membros. Sem tabela própria: é uma consulta.
- **Mural:** o aluno vê avisos do seu curso e termo (ou sem termo definido). Qualquer aluno cria aviso para o seu próprio curso; professores e admin podem publicar avisos para qualquer curso e termo.
- **Dúvidas dos Alunos (3ª aba do Guia do aluno):** lista com busca por texto, filtro de curso (padrão: curso do aluno logado), filtro de estado (`todas`, `sem_resposta`, `resolvidas`) e ordenação (`Mais recentes` ou `Mais úteis`). Cada item exibe título, trecho, autor com avatar e selo, curso e termo, número de respostas, número de `"Útil"` e estado (`"Sem resposta"` ou `"Resolvida"`). No detalhe, pergunta completa com botão `"Útil"` e respostas em árvore reutilizando `Comentarios` (padrão `"Mais úteis"`), com a `"Melhor resposta"` fixada no topo com selo. O autor da dúvida ou um professor marca/desmarca a melhor resposta (marcar deixa a dúvida como `"Resolvida"`). Autor e admin podem apagar a dúvida; admin pode ocultar dúvidas e respostas, e professor pode ocultar comentários dentro das dúvidas.
- **Comentários Estilo Reddit (respostas em múltiplos níveis):** qualquer comentário pode receber resposta até 8 níveis de profundidade (se exceder, aninha no mesmo pai do comentário com menção `@nome`). Listagem com consulta única retornando árvore recursiva. Exclusão física para nós folha sem respostas; exclusão lógica com `removido: true` e exibição de `[comentário removido]` sem autor para nós que possuem respostas filhas. Ocultação cascateia em todos os descendentes. Contador reflete apenas comentários não removidos e não ocultos.
- **Voto Útil nos Comentários e nas Dúvidas:** botão `'Útil'` com alternância (`POST /api/comentarios/:id/util` e `POST /api/duvidas/:id/util`). Exige login, limita a um voto por pessoa, proíbe votação no próprio item e não se aplica a itens ocultos ou removidos. Atualização otimista na interface com reversão imediata em caso de erro.
- **Ordenação de Eventos:** listagem aceita `?ordem=data|recentes|confirmados`, com padrão `'data'` (próximos primeiro), `'recentes'` (recém-criados) e `'confirmados'` (mais confirmados).
- **Moderação e `/admin`:** em `/admin`, o professor vê apenas as abas `Avisos`, `Gestão do FAQ`, `Serviços` e `Dúvidas`; o admin vê todas (incluindo `Moderação` geral) e ganha a aba `Usuários` (busca por nome ou e-mail e seleção do papel: `aluno` ou `professor`). Rotas do back-end protegidas por papel.
- **Guia do Aluno:** possui 3 abas (`"Perguntas oficiais"`, `"Dúvidas dos alunos"` e `"Serviços e mapa"`), atendendo calouros e veteranos com busca, filtros, categorias que quebram de linha, rodapé institucional, mapa interativo do campus (`/mapa-campus.png` com zoom até 3x, arrasto, teclado, pinça, marcadores numerados em `frontend/src/data/mapaBlocos.js` com área de toque de 44 px, destaque em anel e painel de detalhes do bloco) e lista pesquisável de serviços reais com botão `"Ver no mapa"` (ocultando a linha de horário quando vazia).

---

## AVATARES PREDEFINIDOS (substitui upload de foto)
- Foto de perfil por upload fica fora do escopo; usar iniciais ou avatares predefinidos.
- 12 avatares como componentes SVG embutidos no front-end (sem imagens externas), com formas geométricas simples (círculos, meias-luas, listras, quadrantes) usando apenas as cores da paleta institucional. Sem rostos, sem personagens, sem gradientes.
- Padrão quando nulo: avatar com as iniciais do nome, gerado no front-end, com cor de fundo derivada do nome usando tons da paleta.
- Exibição consistente no perfil, cabeçalho, membros de grupos, comentários e eventos.

---

## TELAS
- Cadastro/login;
- Início (sugestões + últimos avisos);
- Grupos (lista com busca e filtros, criar, detalhe com membros, recursos, encontros e comentários, entrar/sair);
- Eventos (lista por data, criar, detalhe com confirmar presença e comentários);
- Mural de avisos (filtrado por curso/termo, criar aviso);
- Guia do aluno (FAQ com busca e quebra de botões de categoria, dúvidas dos alunos e aba "Serviços e mapa" com mapa interativo do campus e lista pesquisável de serviços reais);
- Perfil / Minha conta (dados, avatar, meus grupos e eventos, acessibilidade);
- Painel admin (/admin com moderação em abas, gestão do FAQ e serviços do campus com alto contraste no tema escuro).

---

## FORA DO ESCOPO (não implementar)
- Foto de perfil por upload fica fora do escopo; usar iniciais ou avatares predefinidos;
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
  - Modo escuro: fundo `#0F1730`, cartões/superfície `#1A2547`, borda `#283763`, texto claro `#F3F6FA`.
- **Contraste mínimo:** WCAG AA (4,5:1). Texto e botões usam o azul-marinho (ou branco sobre ele); o azul-ciano só em ícones, bordas e elementos de destaque.
- **Tipografia:** uma única família, Public Sans, com pesos 400/600/700, escala de tamanhos definida e títulos de tamanho moderado. Alinhamento à esquerda.
- **Espaçamento:** escala de 4/8 px. Raio de borda pequeno (6 a 8 px). Bordas finas de 1px em vez de sombras pesadas; sombra só em elementos flutuantes.
- **PROIBIDO:** gradientes, efeito vidro/blur, texto com gradiente, cartões todos idênticos com sombra grande, ícones dentro de círculos coloridos em todo lugar, emojis como ícones, seção hero centralizada com slogan, ilustrações genéricas, animações chamativas, e as cores roxo/índigo.
- **Ícones:** somente lucide-react, com traço e tamanho consistentes. Transições discretas de até 150 ms, respeitando prefers-reduced-motion.
- **Texto da interface:** escrito como um aluno falaria, curto e específico. Nada de frases de marketing, nem "Bem-vindo ao futuro". Estados vazios com orientação objetiva, sem ilustração.
- **Componentes:** densos e legíveis: listas com divisórias finas, cabeçalho de página simples com título e ação principal à direita, formulários com rótulo acima do campo e mensagens de erro claras.

---

## ACESSIBILIDADE (todas as telas)
- HTML semântico, link "pular para o conteúdo", foco visível, navegação completa por teclado, rótulos e aria-label em controles, texto alternativo em imagens, áreas de toque de pelo menos 44 px.
- No topo: botões para aumentar/diminuir a fonte (escala salva) e alternar modo escuro/contraste; respeitar prefers-color-scheme na primeira visita; salvar a preferência.

---

## DEPLOY & IDEMPOTÊNCIA DO SEED
- **Back-end:** ler `PORT` do ambiente; rota `GET /api/health`; comando de build `"npm install && npx prisma generate && npx prisma migrate deploy"`; comando de start; script de seed verdadeiramente idempotente (`npm run seed`) e script de auditoria de duplicatas (`npm run seed:check`).
- **Seed Idempotente:** apaga em transação apenas registros de usuários com e-mail `@uniflux.demo`. Tabelas de FAQ e serviços só são populadas se vazias; com a variável `SEED_RESET=true`, são limpas e repovoadas.
- **Front-end:** variável `VITE_API_URL`; `vercel.json` com rewrite de todas as rotas para `index.html` (React Router).
- **Variáveis de ambiente:** `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `VITE_API_URL`, `SEED_ADMIN_PASSWORD`, `SEED_PROFESSOR_PASSWORD` e `VITE_SHOW_DEMO_LOGIN`, todas documentadas em `.env.example`. Nunca versionar `.env`.
- **Prevenção de Cold-Start:** mensagem amigável ("Acordando o servidor, aguarde alguns segundos...") exibida quando a requisição demorar.
- **README:** como rodar localmente, como fazer deploy, contas de demonstração e checklist de validação.

---

## SEED (dados de demonstração com conversas encadeadas)
- 6 cursos de exemplo (incluindo Sistemas de Informação);
- 14 grupos com nomes e disciplinas realistas e distribuídos em cursos e termos;
- 10 eventos futuros com presenças de exemplo;
- 8 avisos no mural (incluindo avisos publicados por professores com selo);
- 6 dúvidas de alunos (cursos e termos variados, algumas sem resposta, uma resolvida com melhor resposta de professor e respostas aninhadas), com votos "Útil";
- 14 perguntas de FAQ padronizadas em constantes com caixa de frase única e sem duplicatas;
- 26 serviços e blocos reais do campus extraídos da legenda oficial do mapa da UNIFEB (com `bloco_mapa` de 1 a 24, `horario` vazio sem invenção de regras ou horários e `ordem` sequencial);
- Conversas encadeadas de 3 a 4 níveis com votos "Útil" de demonstração;
- 1 admin, 2 professores (senha via `SEED_PROFESSOR_PASSWORD`, sem valor fixo no código) e 21 alunos de exemplo fictícios com domínio `@uniflux.demo`.
- **Importante:** A conta calouro@uniflux.demo continua sem grupos, presenças, comentários, dúvidas ou votos para demonstração do fluxo inicial.

---

## ENTREGA EM ETAPAS (uma por vez, parando para revisão)
- **Etapa 1 (Concluída e Aprovada):** estrutura do monorepo, CONTEXTO.md, tokens de design e layout base, schema do Prisma, migrations, seed, API de cadastro/login, telas de cadastro/login com curso e termo, rota de saúde, configuração de deploy e README.
- **Etapa 2 (Concluída e Aprovada):** grupos (listar, criar, entrar/sair, detalhe) e tela Início com sugestões automáticas.
- **Etapa 3 (Concluída e Aprovada):** recursos e comentários nos grupos; eventos com confirmação de presença e comentários.
- **Etapa 4 (Concluída e Aprovada):** mural de avisos, Guia do aluno, perfil com acessibilidade, avatares geométricos e refinamento de cards e comentários.
- **Etapa 5 (Concluída e Aprovada):** seed verdadeiramente idempotente com exclusão de `@uniflux.demo` em transação, `SEED_RESET=true`, script `seed:check` anti-duplicatas; comentários estilo Reddit com árvore recursiva de até 8 níveis, exclusão lógica/física e cascata de moderação; painel administrativo e todas as telas com alto contraste WCAG AA no tema escuro, caixa de frase estrita, remoção de rótulos em caixa alta e cabeçalho limpo para admin; renomeação integral para "Guia do aluno"; builds e validações executadas.
- **Lote A (Concluído e Aprovado):** categoria 'Sistemas de informação' no FAQ com orientações de horas complementares e estágio obrigatório e rodapé institucional no Guia do aluno; modelo VotoUtil no schema.prisma, rota toggle POST /api/comentarios/:id/util e botão 'Útil' otimista com tratamento de erro e bloqueio de voto próprio; seletor de ordenação de comentários ('Mais recentes' e 'Mais úteis' recursivo em todos os níveis); seletor de ordenação de eventos ('Data', 'Recém-criados', 'Mais confirmados'); votos 'Útil' de exemplo no seed preservando a conta calouro limpa.
- **Lote B (Concluído e Aprovado):** papel `professor` com selo textual `"Professor"` distinto de `"Admin"` em comentários, dúvidas, avisos e listas; permissões granulares no back-end e em `/admin` (professor vê apenas `Avisos`, `Gestão do FAQ`, `Serviços` e `Dúvidas`; admin vê todas e ganha a aba `Usuários` com busca e troca de papel entre `aluno` e `professor`); 2 professores no seed com senha via `SEED_PROFESSOR_PASSWORD`; 3ª aba `"Dúvidas dos alunos"` no Guia do aluno (`"Perguntas oficiais"`, `"Dúvidas dos alunos"` e `"Serviços"`) com modelos `Duvida` e `VotoUtilDuvida`, `duvida_id` em `Comentario` (exatamente 1 alvo), filtros, ordenação, voto `"Útil"`, respostas em árvore com `"Melhor resposta"` fixada no topo, moderação e 6 dúvidas no seed.
- **Lote C (Concluído - Pronto para Revisão):** aba `"Serviços"` renomeada para `"Serviços e mapa"` no Guia do aluno; mapa interativo do campus (`/mapa-campus.png`) com zoom (1x a 3x por botões `+`, `−`, `"Redefinir"`, roda do mouse, pinça no celular e teclado), arrasto para mover (mouse, toque e setas do teclado), legenda de crédito e marcadores numerados posicionados por `(x%, y%)` somente em `frontend/src/data/mapaBlocos.js` com área clicável mínima de 44 px, anel de destaque e painel de detalhes do bloco; substituição dos serviços fictícios pelos 26 serviços e blocos reais da legenda do mapa no seed com `bloco_mapa` (1 a 24 ou nulo), `horario` vazio e ocultação da linha de horário quando vazia; campo `"Bloco no mapa"` (1 a 24 ou vazio) no cadastro e edição de serviços em `/admin` para admin e professor.
