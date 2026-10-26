import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando Seed idempotente do Uniflux...');

  // Validação obrigatória da senha do administrador
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error(
      'A variável de ambiente SEED_ADMIN_PASSWORD é obrigatória para executar o seed do administrador. Configure-a no arquivo .env antes de rodar o seed.'
    );
  }

  // 1. Cursos
  const cursosNomes = [
    'Sistemas de Informação',
    'Engenharia Civil',
    'Direito',
    'Odontologia',
    'Administração',
    'Medicina Veterinária',
  ];

  const cursos = {};
  for (const nome of cursosNomes) {
    const curso = await prisma.curso.upsert({
      where: { nome },
      update: {},
      create: { nome },
    });
    cursos[nome] = curso;
  }
  console.log('✅ Cursos criados/verificados.');

  // Hashes de senha
  const hashAdmin = await bcrypt.hash(adminPassword, 10);
  const hashCalouro = await bcrypt.hash('calouro123', 10);
  const hashPadrao = await bcrypt.hash('senha123', 10);

  // 2. Administrador
  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@uniflux.demo' },
    update: { papel: 'admin' },
    create: {
      nome: 'Administrador UNIFEB',
      email: 'admin@uniflux.demo',
      senha_hash: hashAdmin,
      curso_id: cursos['Sistemas de Informação'].id,
      semestre: 8,
      papel: 'admin',
    },
  });

  // 3. Calouro de Demonstração (SEM grupos nem eventos associados)
  const calouro = await prisma.usuario.upsert({
    where: { email: 'calouro@uniflux.demo' },
    update: {
      semestre: 1,
      curso_id: cursos['Sistemas de Informação'].id,
    },
    create: {
      nome: 'Lucas Calouro de Souza',
      email: 'calouro@uniflux.demo',
      senha_hash: hashCalouro,
      curso_id: cursos['Sistemas de Informação'].id,
      semestre: 1,
      papel: 'aluno',
    },
  });

  // 4. 6 Alunos de Demonstração (em variados cursos e semestres)
  const alunosData = [
    {
      nome: 'Mariana Duarte',
      email: 'mariana.duarte@uniflux.demo',
      curso: 'Sistemas de Informação',
      semestre: 5,
    },
    {
      nome: 'Felipe Rocha',
      email: 'felipe.rocha@uniflux.demo',
      curso: 'Sistemas de Informação',
      semestre: 3,
    },
    {
      nome: 'Beatriz Vasconcelos',
      email: 'beatriz.vasconcelos@uniflux.demo',
      curso: 'Direito',
      semestre: 4,
    },
    {
      nome: 'Gabriel Pires',
      email: 'gabriel.pires@uniflux.demo',
      curso: 'Engenharia Civil',
      semestre: 6,
    },
    {
      nome: 'Camila Fernandes',
      email: 'camila.fernandes@uniflux.demo',
      curso: 'Odontologia',
      semestre: 2,
    },
    {
      nome: 'Rafael Nogueira',
      email: 'rafael.nogueira@uniflux.demo',
      curso: 'Administração',
      semestre: 8,
    },
  ];

  const alunos = [];
  for (const a of alunosData) {
    const aluno = await prisma.usuario.upsert({
      where: { email: a.email },
      update: {
        nome: a.nome,
        curso_id: cursos[a.curso].id,
        semestre: a.semestre,
      },
      create: {
        nome: a.nome,
        email: a.email,
        senha_hash: hashPadrao,
        curso_id: cursos[a.curso].id,
        semestre: a.semestre,
        papel: 'aluno',
      },
    });
    alunos.push(aluno);
  }
  console.log('✅ Usuários de demonstração prontos (admin, calouro e 6 veteranos).');

  // 5. Grupos de Estudo (12 grupos)
  const gruposData = [
    {
      nome: 'Algoritmos e Estrutura de Dados I',
      descricao: 'Grupo de apoio para calouros resolverem listas de exercícios e tirarem dúvidas de lógica em C e Python.',
      disciplina: 'Algoritmos I',
      curso: 'Sistemas de Informação',
      semestre: 1,
      criador: alunos[1], // Felipe Rocha
      membros: [alunos[0], alunos[1]],
    },
    {
      nome: 'Introdução à Programação Web',
      descricao: 'Encontros semanais para praticar HTML semântico, CSS moderno e fundamentos de JavaScript.',
      disciplina: 'Programação Web I',
      curso: 'Sistemas de Informação',
      semestre: 1,
      criador: alunos[0], // Mariana Duarte
      membros: [alunos[0]],
    },
    {
      nome: 'Lógica Computacional e Matemática Discreta',
      descricao: 'Grupo focado na preparação para provas de álgebra booleana e teoria dos conjuntos.',
      disciplina: 'Matemática Discreta',
      curso: 'Sistemas de Informação',
      semestre: 1,
      criador: alunos[1],
      membros: [alunos[1]],
    },
    {
      nome: 'Banco de Dados & Modelagem Relacional',
      descricao: 'Estudos focados em PostgreSQL, modelagem relacional normalizada e otimização de consultas SQL.',
      disciplina: 'Bancos de Dados',
      curso: 'Sistemas de Informação',
      semestre: 3,
      criador: alunos[1],
      membros: [alunos[0], alunos[1]],
    },
    {
      nome: 'Engenharia de Software & Arquitetura',
      descricao: 'Discussões sobre boas práticas de design de software, padrões Clean Code e microsserviços.',
      disciplina: 'Engenharia de Software',
      curso: 'Sistemas de Informação',
      semestre: 5,
      criador: alunos[0],
      membros: [alunos[0]],
    },
    {
      nome: 'Comunidade Hacker & Maratona de Programação',
      descricao: 'Treinos intensivos de programação competitiva para representar o UNIFEB na Maratona SBC.',
      disciplina: 'Atividades Práticas',
      curso: 'Sistemas de Informação',
      semestre: null, // Sem semestre definido
      criador: alunos[0],
      membros: [alunos[0], alunos[1]],
    },
    {
      nome: 'Cálculo Diferencial e Integral I',
      descricao: 'Grupo colaborativo de resolução de exercícios de limites, derivadas e taxas relacionadas.',
      disciplina: 'Cálculo I',
      curso: 'Engenharia Civil',
      semestre: 1,
      criador: alunos[3], // Gabriel Pires
      membros: [alunos[3]],
    },
    {
      nome: 'Resistência dos Materiais & Estruturas',
      descricao: 'Aprofundamento prático em cálculo de vigas, treliças e deformações mecânicas.',
      disciplina: 'Resistência dos Materiais',
      curso: 'Engenharia Civil',
      semestre: 6,
      criador: alunos[3],
      membros: [alunos[3]],
    },
    {
      nome: 'Direito Constitucional & Jurisprudência',
      descricao: 'Leituras comentadas do STF e debates sobre direitos fundamentais e controle de constitucionalidade.',
      disciplina: 'Direito Constitucional I',
      curso: 'Direito',
      semestre: 4,
      criador: alunos[2], // Beatriz Vasconcelos
      membros: [alunos[2]],
    },
    {
      nome: 'Simulados OAB & Prática Jurídica',
      descricao: 'Resolução quinzenal de peças práticas e simulados da 1ª e 2ª fase do Exame de Ordem.',
      disciplina: 'Prática Jurídica',
      curso: 'Direito',
      semestre: null,
      criador: alunos[2],
      membros: [alunos[2]],
    },
    {
      nome: 'Anatomia e Escultura Dental',
      descricao: 'Treino de desenho anatômico e escultura em cera nas bancadas da clínica.',
      disciplina: 'Anatomia Dental',
      curso: 'Odontologia',
      semestre: 2,
      criador: alunos[4], // Camila Fernandes
      membros: [alunos[4]],
    },
    {
      nome: 'Gestão Financeira & Mercado de Ações',
      descricao: 'Simulação de valuation de empresas, fluxo de caixa e gestão orçamentária.',
      disciplina: 'Administração Financeira',
      curso: 'Administração',
      semestre: 8,
      criador: alunos[5], // Rafael Nogueira
      membros: [alunos[5]],
    },
  ];

  const gruposCriados = [];
  for (const g of gruposData) {
    let grupo = await prisma.grupo.findFirst({
      where: { nome: g.nome, curso_id: cursos[g.curso].id },
    });

    if (!grupo) {
      grupo = await prisma.grupo.create({
        data: {
          nome: g.nome,
          descricao: g.descricao,
          disciplina: g.disciplina,
          curso_id: cursos[g.curso].id,
          semestre: g.semestre,
          criador_id: g.criador.id,
        },
      });
    }

    // Criador e membros adicionados ao grupo_membros
    const todosMembros = Array.from(new Set([g.criador, ...g.membros]));
    for (const m of todosMembros) {
      await prisma.grupoMembro.upsert({
        where: {
          grupo_id_usuario_id: {
            grupo_id: grupo.id,
            usuario_id: m.id,
          },
        },
        update: {},
        create: {
          grupo_id: grupo.id,
          usuario_id: m.id,
        },
      });
    }
    gruposCriados.push(grupo);
  }
  console.log('✅ 12 Grupos e membros inseridos.');

  // 6. Eventos Futuros (10 eventos com datas nos próximos dias)
  const agora = new Date();
  const criarDataFutura = (dias, horas = 19) => {
    const d = new Date(agora);
    d.setDate(d.getDate() + dias);
    d.setHours(horas, 0, 0, 0);
    return d;
  };

  const eventosData = [
    {
      titulo: 'Acolhimento aos Calouros UNIFEB 2026',
      descricao: 'Boas-vindas institucionais, apresentação dos coordenadores, tour pelo campus e entrega do kit acadêmico.',
      data_hora: criarDataFutura(2, 9),
      local: 'Auditório Central Prof. Scannavino',
      curso_id: null, // Geral para todos os cursos
      criador_id: admin.id,
      presencas: [alunos[0], alunos[1], alunos[2]],
    },
    {
      titulo: 'Hackathon UNIFEB: Inovação e Campus Inteligente',
      descricao: 'Maratona presencial de desenvolvimento de soluções digitais voltadas para a vivência universitária.',
      data_hora: criarDataFutura(5, 8),
      local: 'Laboratórios de Informática 1 e 2 - Bloco B',
      curso_id: cursos['Sistemas de Informação'].id,
      criador_id: alunos[0].id,
      presencas: [alunos[0], alunos[1]],
    },
    {
      titulo: 'Minicurso Prático: Git e GitHub para Iniciantes',
      descricao: 'Aprenda a versionar seus primeiros projetos de faculdade, criar repositórios e trabalhar em equipe.',
      data_hora: criarDataFutura(3, 17),
      local: 'Laboratório 3 - Bloco B',
      curso_id: cursos['Sistemas de Informação'].id,
      criador_id: alunos[1].id,
      presencas: [alunos[1]],
    },
    {
      titulo: 'Palestra: Inteligência Artificial no Mercado de Trabalho',
      descricao: 'Painel com especialistas da indústria sobre como a IA está transformando as contratações e o dia a dia dev.',
      data_hora: criarDataFutura(7, 19),
      local: 'Auditório do Bloco A',
      curso_id: cursos['Sistemas de Informação'].id,
      criador_id: alunos[0].id,
      presencas: [alunos[0]],
    },
    {
      titulo: 'Mesa Redonda: Tendências do Direito Digital e LGPD',
      descricao: 'Debate multidisciplinar sobre proteção de dados, responsabilidade em redes sociais e cibercrimes.',
      data_hora: criarDataFutura(4, 19),
      local: 'Salão Nobre do Bloco Jurídico',
      curso_id: cursos['Direito'].id,
      criador_id: alunos[2].id,
      presencas: [alunos[2]],
    },
    {
      titulo: 'Seminário de Tecnologias Sustentáveis na Construção',
      descricao: 'Apresentação de projetos sustentáveis desenvolvidos pelos alunos do último ano de Engenharia.',
      data_hora: criarDataFutura(8, 14),
      local: 'Anfiteatro de Engenharia - Bloco D',
      curso_id: cursos['Engenharia Civil'].id,
      criador_id: alunos[3].id,
      presencas: [alunos[3]],
    },
    {
      titulo: 'Mutirão Universitário de Triagem Odontológica',
      descricao: 'Atendimento e triagem gratuita aberta à comunidade de Barretos e região na clínica escola.',
      data_hora: criarDataFutura(10, 8),
      local: 'Clínica Odontológica Integrada - Bloco C',
      curso_id: cursos['Odontologia'].id,
      criador_id: alunos[4].id,
      presencas: [alunos[4]],
    },
    {
      titulo: 'Feira de Empregabilidade e Estágios UNIFEB',
      descricao: 'Mais de 25 empresas parceiras com estandes montados para captação de currículos e entrevistas rápidas.',
      data_hora: criarDataFutura(12, 10),
      local: 'Centro de Convivência e Praça Central',
      curso_id: null,
      criador_id: admin.id,
      presencas: [alunos[5], alunos[0]],
    },
    {
      titulo: 'Oficina de Redação de Artigos Científicos e ABNT',
      descricao: 'Guia definitivo e prático para formatar trabalhos acadêmicos sem desespero.',
      data_hora: criarDataFutura(6, 15),
      local: 'Biblioteca Central - Sala de Treinamentos',
      curso_id: null,
      criador_id: admin.id,
      presencas: [alunos[2]],
    },
    {
      titulo: 'Workshop de Deploy na Nuvem com Docker',
      descricao: 'Subindo seu primeiro container e configurando deploy contínuo em servidores gratuitos.',
      data_hora: criarDataFutura(9, 18),
      local: 'Laboratório de Informática 1 - Bloco B',
      curso_id: cursos['Sistemas de Informação'].id,
      criador_id: alunos[0].id,
      presencas: [alunos[0]],
    },
  ];

  for (const ev of eventosData) {
    let evento = await prisma.evento.findFirst({
      where: { titulo: ev.titulo },
    });

    if (!evento) {
      evento = await prisma.evento.create({
        data: {
          titulo: ev.titulo,
          descricao: ev.descricao,
          data_hora: ev.data_hora,
          local: ev.local,
          curso_id: ev.curso_id,
          criador_id: ev.criador_id,
        },
      });
    }

    for (const p of ev.presencas) {
      await prisma.eventoPresenca.upsert({
        where: {
          evento_id_usuario_id: {
            evento_id: evento.id,
            usuario_id: p.id,
          },
        },
        update: {},
        create: {
          evento_id: evento.id,
          usuario_id: p.id,
        },
      });
    }
  }
  console.log('✅ 10 Eventos futuros e presenças inseridos.');

  // 7. Avisos no Mural (6 avisos)
  const avisosData = [
    {
      titulo: 'Boas-vindas aos calouros de Sistemas de Informação!',
      texto: 'A coordenação de SI deseja um excelente início de jornada universitária a todos os ingressantes. Não esqueçam de retirar seus crachás na secretaria.',
      curso_id: cursos['Sistemas de Informação'].id,
      semestre: 1,
      autor_id: admin.id,
    },
    {
      titulo: 'Inscrições abertas para monitoria voluntária de Algoritmos',
      texto: 'Alunos a partir do 3º semestre com nota superior a 8,0 na disciplina podem se candidatar junto à coordenação até sexta-feira.',
      curso_id: cursos['Sistemas de Informação'].id,
      semestre: null,
      autor_id: alunos[0].id,
    },
    {
      titulo: 'Acesso liberado à rede Wi-Fi Acadêmica "UNIFEB_ALUNOS"',
      texto: 'Para conectar, use sua matrícula como usuário e o CPF (apenas números) como senha inicial. Em caso de dúvidas, procure o suporte de TI no Bloco B.',
      curso_id: cursos['Sistemas de Informação'].id,
      semestre: null,
      autor_id: admin.id,
    },
    {
      titulo: 'Horário de funcionamento estendido da Biblioteca para as provas',
      texto: 'A partir da próxima semana, a Biblioteca Central funcionará de segunda a sexta até as 22h30 para viabilizar grupos de estudos noturnos.',
      curso_id: cursos['Direito'].id,
      semestre: null,
      autor_id: admin.id,
    },
    {
      titulo: 'Entrega dos comprovantes de Atividades Complementares',
      texto: 'Alunos do último ano devem protocolar os certificados de cursos e palestras no portal acadêmico até o final deste mês.',
      curso_id: cursos['Administração'].id,
      semestre: 8,
      autor_id: admin.id,
    },
    {
      titulo: 'Instalação das novas bancadas no Laboratório de Hidráulica',
      texto: 'Informamos que o laboratório estará fechado nesta quinta para manutenção e instalação dos novos equipamentos de ensaio.',
      curso_id: cursos['Engenharia Civil'].id,
      semestre: null,
      autor_id: admin.id,
    },
  ];

  for (const av of avisosData) {
    const existe = await prisma.aviso.findFirst({
      where: { titulo: av.titulo },
    });
    if (!existe) {
      await prisma.aviso.create({ data: av });
    }
  }
  console.log('✅ 6 Avisos do mural inseridos.');

  // 8. FAQ do Guia do Calouro (12 perguntas e respostas)
  const faqData = [
    {
      categoria: 'Primeiros Passos',
      pergunta: 'Como obter minha carteirinha estudantil física e digital?',
      resposta: 'Você pode solicitar a carteirinha digital diretamente pelo aplicativo UNIFEB Aluno ou retirar a via física na Secretaria Geral (Bloco A) levando um documento com foto.',
      ordem: 1,
    },
    {
      categoria: 'Primeiros Passos',
      pergunta: 'Como funciona a rede Wi-Fi dentro do campus?',
      resposta: 'Conecte-se à rede "UNIFEB_ALUNOS". Insira seu número de RA no campo de usuário e o seu CPF (somente dígitos) como senha.',
      ordem: 2,
    },
    {
      categoria: 'Primeiros Passos',
      pergunta: 'Onde encontro o calendário acadêmico oficial com datas de provas e feriados?',
      resposta: 'O calendário completo fica fixado no mural da Secretaria Geral e está disponível em PDF para download no portal acadêmico.',
      ordem: 3,
    },
    {
      categoria: 'Biblioteca',
      pergunta: 'Quantos livros posso retirar por vez na Biblioteca Central?',
      resposta: 'Alunos de graduação podem retirar até 4 títulos simultâneos pelo prazo de 7 dias corridos, renováveis pelo sistema online caso não haja reservas.',
      ordem: 4,
    },
    {
      categoria: 'Biblioteca',
      pergunta: 'Como faço para reservar salas de estudo em grupo na biblioteca?',
      resposta: 'Basta comparecer ao balcão de atendimento da Biblioteca Central com a carteirinha estudantil de ao menos dois membros do grupo.',
      ordem: 5,
    },
    {
      categoria: 'Biblioteca',
      pergunta: 'O UNIFEB tem acesso a bibliotecas virtuais e bases de artigos?',
      resposta: 'Sim! Os alunos têm acesso gratuito à Minha Biblioteca e à Pearson com milhares de títulos atualizados através do Portal do Aluno.',
      ordem: 6,
    },
    {
      categoria: 'Vida Universitária',
      pergunta: 'O que são as Horas Complementares (AACC) e como comprová-las?',
      resposta: 'São atividades extracurriculares (cursos, eventos, voluntariado, palestras) exigidas para colação de grau. Guarde os certificados para protocolar no portal.',
      ordem: 7,
    },
    {
      categoria: 'Vida Universitária',
      pergunta: 'Como me inscrever em monitorias acadêmicas?',
      resposta: 'Os editais de monitoria são abertos todo início de semestre no mural de cada curso. Os monitores recebem certificado de horas complementares.',
      ordem: 8,
    },
    {
      categoria: 'Vida Universitária',
      pergunta: 'Onde posso esquentar minha refeição ou almoçar no campus?',
      resposta: 'No Centro de Convivência há fornos micro-ondas de livre acesso para alunos, mesas com tomadas e a Praça de Alimentação com cantinas conveniadas.',
      ordem: 9,
    },
    {
      categoria: 'Secretaria e Financeiro',
      pergunta: 'Como emitir um atestado de matrícula ou histórico escolar?',
      resposta: 'A emissão de atestados digitais com código de autenticação é gratuita e imediata através do Portal do Aluno, na aba Documentos.',
      ordem: 10,
    },
    {
      categoria: 'Secretaria e Financeiro',
      pergunta: 'O que fazer se eu perder uma prova importante por motivo de saúde?',
      resposta: 'Você deve abrir um requerimento de Segunda Chamada na Secretaria Geral em até 48 horas úteis após a avaliação, anexando atestado médico oficial.',
      ordem: 11,
    },
    {
      categoria: 'Secretaria e Financeiro',
      pergunta: 'Como funciona o processo de dispensa ou aproveitamento de disciplinas?',
      resposta: 'O pedido de aproveitamento de estudos deve ser protocolado na Secretaria no primeiro mês letivo, acompanhado do histórico e ementas da faculdade de origem.',
      ordem: 12,
    },
  ];

  for (const f of faqData) {
    const existe = await prisma.faq.findFirst({
      where: { pergunta: f.pergunta },
    });
    if (!existe) {
      await prisma.faq.create({ data: f });
    }
  }
  console.log('✅ 12 Perguntas de FAQ inseridas.');

  // 9. Serviços do Campus (8 serviços essenciais)
  const servicosData = [
    {
      nome: 'Secretaria Geral e Atendimento Acadêmico',
      descricao: 'Matrículas, trancamentos, requerimentos de segunda chamada, emissão de diplomas e certidões.',
      bloco: 'Bloco A',
      sala: 'Sala 101 (Térreo)',
      horario: 'Segunda a Sexta, das 08h às 21h',
    },
    {
      nome: 'Biblioteca Central Prof. Martins',
      descricao: 'Acervo físico de livros, computadores de pesquisa, salas de estudo em grupo e bancadas silenciosas.',
      bloco: 'Bloco Central',
      sala: 'Prédio da Biblioteca (Térreo e 1º Piso)',
      horario: 'Segunda a Sexta, das 07h30 às 22h | Sábados, das 08h às 12h',
    },
    {
      nome: 'Coordenação de Sistemas de Informação',
      descricao: 'Orientação de grade curricular, estágio supervisionado e atendimento aos estudantes de TI.',
      bloco: 'Bloco B',
      sala: 'Sala 105 (1º Andar)',
      horario: 'Segunda a Sexta, das 14h às 20h30',
    },
    {
      nome: 'Laboratório de Informática 1 e Suporte Técnico',
      descricao: 'Equipamentos modernos para aulas práticas, desenvolvimento de software e suporte à rede acadêmica.',
      bloco: 'Bloco B',
      sala: 'Sala 204',
      horario: 'Segunda a Sexta, das 08h às 22h',
    },
    {
      nome: 'Central de Estágios e Empregabilidade',
      descricao: 'Assinatura de convênios de estágio, termos de compromisso e encaminhamento para vagas de empresas.',
      bloco: 'Bloco A',
      sala: 'Sala 108',
      horario: 'Segunda a Sexta, das 09h às 18h',
    },
    {
      nome: 'Clínica Odontológica Universitária',
      descricao: 'Atendimento odontológico prático realizado pelos alunos e professores supervisores.',
      bloco: 'Bloco C',
      sala: 'Recepção da Clínica Integrada',
      horario: 'Segunda a Sexta, das 08h às 18h',
    },
    {
      nome: 'Hospital Veterinário UNIFEB',
      descricao: 'Clínica de pequenos e grandes animais com centros cirúrgicos e laboratórios de diagnóstico.',
      bloco: 'Complexo Veterinário',
      sala: 'Recepção Principal',
      horario: 'Segunda a Sexta, das 08h às 18h (Plantão 24h para emergências)',
    },
    {
      nome: 'Praça de Alimentação e Centro de Convivência',
      descricao: 'Espaço com cantinas, área de descanso com tomadas, mesas para convivência e micro-ondas comunitários.',
      bloco: 'Centro de Convivência',
      sala: 'Térreo Integrado',
      horario: 'Segunda a Sexta, das 07h às 22h30',
    },
  ];

  for (const s of servicosData) {
    const existe = await prisma.servico.findFirst({
      where: { nome: s.nome },
    });
    if (!existe) {
      await prisma.servico.create({ data: s });
    }
  }
  console.log('✅ 8 Serviços do campus inseridos.');

  console.log('🎉 Seed idempotente concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error('❌ Erro durante a execução do seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
