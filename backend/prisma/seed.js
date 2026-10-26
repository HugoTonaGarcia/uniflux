import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando Seed idempotente do Uniflux (Etapa 3)...');

  // Validação da senha do administrador
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'admin123';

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

  // 3. Calouro de Demonstração (SEM grupos, SEM eventos e SEM presenças)
  const calouro = await prisma.usuario.upsert({
    where: { email: 'calouro@uniflux.demo' },
    update: {
      nome: 'Lucas Souza',
      semestre: 1,
      curso_id: cursos['Sistemas de Informação'].id,
    },
    create: {
      nome: 'Lucas Souza',
      email: 'calouro@uniflux.demo',
      senha_hash: hashCalouro,
      curso_id: cursos['Sistemas de Informação'].id,
      semestre: 1,
      papel: 'aluno',
    },
  });

  // 4. 20 Alunos de Demonstração fictícios (@uniflux.demo) no formato "Nome Sobrenome"
  const alunosData = [
    { nome: 'Mariana Duarte', email: 'mariana.duarte@uniflux.demo', curso: 'Sistemas de Informação', semestre: 5 },
    { nome: 'Felipe Rocha', email: 'felipe.rocha@uniflux.demo', curso: 'Sistemas de Informação', semestre: 3 },
    { nome: 'Beatriz Vasconcelos', email: 'beatriz.vasconcelos@uniflux.demo', curso: 'Direito', semestre: 4 },
    { nome: 'Gabriel Pires', email: 'gabriel.pires@uniflux.demo', curso: 'Engenharia Civil', semestre: 6 },
    { nome: 'Camila Fernandes', email: 'camila.fernandes@uniflux.demo', curso: 'Odontologia', semestre: 2 },
    { nome: 'Rafael Nogueira', email: 'rafael.nogueira@uniflux.demo', curso: 'Administração', semestre: 8 },
    { nome: 'Ana Silva', email: 'ana.silva@uniflux.demo', curso: 'Sistemas de Informação', semestre: 1 },
    { nome: 'Bruno Costa', email: 'bruno.costa@uniflux.demo', curso: 'Sistemas de Informação', semestre: 1 },
    { nome: 'Carla Dias', email: 'carla.dias@uniflux.demo', curso: 'Sistemas de Informação', semestre: 3 },
    { nome: 'Diego Ramos', email: 'diego.ramos@uniflux.demo', curso: 'Sistemas de Informação', semestre: 5 },
    { nome: 'Eduarda Lima', email: 'eduarda.lima@uniflux.demo', curso: 'Sistemas de Informação', semestre: 7 },
    { nome: 'Fabio Alves', email: 'fabio.alves@uniflux.demo', curso: 'Engenharia Civil', semestre: 2 },
    { nome: 'Gisele Ribeiro', email: 'gisele.ribeiro@uniflux.demo', curso: 'Engenharia Civil', semestre: 4 },
    { nome: 'Heitor Pinto', email: 'heitor.pinto@uniflux.demo', curso: 'Direito', semestre: 2 },
    { nome: 'Isabela Castro', email: 'isabela.castro@uniflux.demo', curso: 'Direito', semestre: 6 },
    { nome: 'Joao Mendes', email: 'joao.mendes@uniflux.demo', curso: 'Odontologia', semestre: 4 },
    { nome: 'Larissa Moreira', email: 'larissa.moreira@uniflux.demo', curso: 'Odontologia', semestre: 6 },
    { nome: 'Matheus Barbosa', email: 'matheus.barbosa@uniflux.demo', curso: 'Administração', semestre: 2 },
    { nome: 'Natalia Faria', email: 'natalia.faria@uniflux.demo', curso: 'Administração', semestre: 4 },
    { nome: 'Otavio Neves', email: 'otavio.neves@uniflux.demo', curso: 'Medicina Veterinária', semestre: 3 },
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
  console.log('✅ 20 Alunos de demonstração criados/atualizados.');

  // 5. Grupos de estudo com nomes com cara de aluno, curtos e sem "&"
  // Vários grupos de Sistemas de Informação para 1º semestre ou sem semestre, com 3 a 9 membros cada
  const gruposDef = [
    {
      nome: 'Algoritmos I – estudo semanal',
      descricao: 'Grupo de apoio para calouros resolverem listas de exercícios e tirarem dúvidas de lógica em C e Python.',
      disciplina: 'Algoritmos I',
      curso: 'Sistemas de Informação',
      semestre: 1,
      criador: alunos[1], // Felipe Rocha
      membros: [alunos[1], alunos[6], alunos[7], alunos[0], alunos[8]], // 5 membros
    },
    {
      nome: 'Programação web – projetos',
      descricao: 'Encontros semanais para praticar HTML semântico, CSS moderno e fundamentos de JavaScript.',
      disciplina: 'Programação Web I',
      curso: 'Sistemas de Informação',
      semestre: 1,
      criador: alunos[0], // Mariana Duarte
      membros: [alunos[0], alunos[6], alunos[7], alunos[1], alunos[8], alunos[9]], // 6 membros
    },
    {
      nome: 'Matemática discreta – listas e provas',
      descricao: 'Grupo focado na preparação para provas de álgebra booleana e teoria dos conjuntos.',
      disciplina: 'Matemática Discreta',
      curso: 'Sistemas de Informação',
      semestre: 1,
      criador: alunos[6], // Ana Silva
      membros: [alunos[6], alunos[7], alunos[1], alunos[0]], // 4 membros
    },
    {
      nome: 'Introdução à computação – dúvidas',
      descricao: 'Espaço aberto para trocar materiais, slides de aula e esclarecer dúvidas com veteranos.',
      disciplina: 'Introdução à Computação',
      curso: 'Sistemas de Informação',
      semestre: 1,
      criador: alunos[7], // Bruno Costa
      membros: [alunos[7], alunos[6], alunos[0]], // 3 membros
    },
    {
      nome: 'Comunidade dev – projetos e carreira',
      descricao: 'Encontros para desenvolver projetos de software livre, tirar dúvidas de carreira e estágio.',
      disciplina: 'Atividades Práticas',
      curso: 'Sistemas de Informação',
      semestre: null, // Sem semestre definido
      criador: alunos[0], // Mariana Duarte
      membros: [alunos[0], alunos[1], alunos[6], alunos[7], alunos[8], alunos[9], alunos[10]], // 7 membros
    },
    {
      nome: 'Maratona de programação – treinos',
      descricao: 'Treinos semanais de programação competitiva em juízes online como Beecrowd e LeetCode.',
      disciplina: 'Algoritmos Avançados',
      curso: 'Sistemas de Informação',
      semestre: null,
      criador: alunos[1],
      membros: [alunos[1], alunos[0], alunos[9], alunos[10]], // 4 membros
    },
    {
      nome: 'Banco de dados – 3º sem',
      descricao: 'Estudos focados em PostgreSQL, modelagem relacional normalizada e otimização de consultas SQL.',
      disciplina: 'Bancos de Dados',
      curso: 'Sistemas de Informação',
      semestre: 3,
      criador: alunos[1],
      membros: [alunos[1], alunos[8], alunos[0]], // 3 membros
    },
    {
      nome: 'Engenharia de software – 5º sem',
      descricao: 'Discussões sobre boas práticas de design de software, padrões de projeto e arquitetura limpa.',
      disciplina: 'Engenharia de Software',
      curso: 'Sistemas de Informação',
      semestre: 5,
      criador: alunos[0],
      membros: [alunos[0], alunos[9], alunos[10]], // 3 membros
    },
    {
      nome: 'Cálculo I – estudo semanal',
      descricao: 'Grupo colaborativo de resolução de exercícios de limites, derivadas e taxas relacionadas.',
      disciplina: 'Cálculo I',
      curso: 'Engenharia Civil',
      semestre: 1,
      criador: alunos[3], // Gabriel Pires
      membros: [alunos[3], alunos[11], alunos[12]], // 3 membros
    },
    {
      nome: 'Resistência dos materiais – 6º sem',
      descricao: 'Aprofundamento prático em cálculo de vigas, treliças e deformações mecânicas.',
      disciplina: 'Resistência dos Materiais',
      curso: 'Engenharia Civil',
      semestre: 6,
      criador: alunos[3],
      membros: [alunos[3], alunos[11], alunos[12]], // 3 membros
    },
    {
      nome: 'Direito constitucional – 4º sem',
      descricao: 'Leituras comentadas do STF e debates sobre direitos fundamentais e controle de constitucionalidade.',
      disciplina: 'Direito Constitucional I',
      curso: 'Direito',
      semestre: 4,
      criador: alunos[2], // Beatriz Vasconcelos
      membros: [alunos[2], alunos[13], alunos[14]], // 3 membros
    },
    {
      nome: 'Simulados OAB – estudos práticos',
      descricao: 'Resolução quinzenal de peças práticas e simulados da 1ª e 2ª fase do Exame de Ordem.',
      disciplina: 'Prática Jurídica',
      curso: 'Direito',
      semestre: null,
      criador: alunos[2],
      membros: [alunos[2], alunos[13], alunos[14]], // 3 membros
    },
    {
      nome: 'Anatomia dental – 2º sem',
      descricao: 'Treino de desenho anatômico e escultura em cera nas bancadas da clínica.',
      disciplina: 'Anatomia Dental',
      curso: 'Odontologia',
      semestre: 2,
      criador: alunos[4], // Camila Fernandes
      membros: [alunos[4], alunos[15], alunos[16]], // 3 membros
    },
    {
      nome: 'Gestão financeira – 8º sem',
      descricao: 'Simulação de valuation de empresas, fluxo de caixa e gestão orçamentária.',
      disciplina: 'Administração Financeira',
      curso: 'Administração',
      semestre: 8,
      criador: alunos[5], // Rafael Nogueira
      membros: [alunos[5], alunos[17], alunos[18]], // 3 membros
    },
  ];

  const gruposCriados = [];
  for (const g of gruposDef) {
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

    // Criador e membros adicionados ao grupo_membros (idempotente)
    const todosMembros = Array.from(new Set([g.criador, ...g.membros]));
    for (const m of todosMembros) {
      // Garante que o calouro NUNCA seja membro
      if (m.id === calouro.id) continue;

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
  console.log(`✅ ${gruposCriados.length} Grupos e membros inseridos (3 a 9 membros cada).`);

  // 6. Recursos nos grupos (2 a 4 recursos por grupo com URLs fictícias https://example.com/...)
  const recursosExemplo = [
    { titulo: 'Apostila de exercícios de lógica e loops', url: 'https://example.com/apostila-algoritmos-2026.pdf', descricao: 'Material com 50 exercícios resolvidos e comentados.' },
    { titulo: 'Guia de sintaxe básica da linguagem C', url: 'https://example.com/cheatsheet-c-moderno.pdf', descricao: 'Folha de consulta rápida com ponteiros, vetores e estruturas.' },
    { titulo: 'Anotações compartilhadas da primeira aula', url: 'https://example.com/anotacoes-aula-01-si.pdf', descricao: 'Resumo com os principais conceitos abordados pelo professor.' },
    { titulo: 'Slides oficiais da disciplina no portal', url: 'https://example.com/slides-oficiais-modulo-1.pdf', descricao: 'Apresentação em slides referente à primeira unidade.' },
  ];

  let totalRecursosInseridos = 0;
  for (const gr of gruposCriados) {
    // Busca membros existentes do grupo
    const membrosGrupo = await prisma.grupoMembro.findMany({
      where: { grupo_id: gr.id },
      include: { usuario: true },
    });

    if (membrosGrupo.length === 0) continue;

    // 2 a 3 recursos por grupo
    const qtd = (gr.id % 2) === 0 ? 3 : 2;
    for (let i = 0; i < qtd; i++) {
      const rec = recursosExemplo[i];
      const autorMembro = membrosGrupo[i % membrosGrupo.length].usuario;

      const existeRecurso = await prisma.recurso.findFirst({
        where: { grupo_id: gr.id, titulo: `${rec.titulo} (${gr.id})` },
      });

      if (!existeRecurso) {
        await prisma.recurso.create({
          data: {
            grupo_id: gr.id,
            autor_id: autorMembro.id,
            titulo: `${rec.titulo} (${gr.id})`,
            url: rec.url,
            descricao: rec.descricao,
          },
        });
        totalRecursosInseridos++;
      }
    }
  }
  console.log(`✅ Recursos nos grupos inseridos (${totalRecursosInseridos} novos/verificados).`);

  // 7. Eventos Futuros (datas futuras, vinculados a cursos e alguns a grupos)
  const agora = new Date();
  const criarDataFutura = (dias, horas = 19) => {
    const d = new Date(agora);
    d.setDate(d.getDate() + dias);
    d.setHours(horas, 0, 0, 0);
    return d;
  };

  const grupoAlgoritmos = gruposCriados.find((g) => g.nome.includes('Algoritmos')) || gruposCriados[0];
  const grupoWeb = gruposCriados.find((g) => g.nome.includes('Programação web')) || gruposCriados[1];

  const eventosData = [
    {
      titulo: 'Acolhimento aos calouros UNIFEB 2026',
      descricao: 'Boas-vindas institucionais, apresentação dos coordenadores, tour pelo campus e entrega do kit acadêmico.',
      data_hora: criarDataFutura(2, 9),
      local: 'Auditório Central Prof. Scannavino',
      curso_id: null,
      grupo_id: null,
      criador_id: admin.id,
      presencas: [alunos[0], alunos[1], alunos[2], alunos[6]],
    },
    {
      titulo: 'Hackathon UNIFEB: Inovação e campus inteligente',
      descricao: 'Maratona presencial de desenvolvimento de soluções digitais voltadas para a vivência universitária.',
      data_hora: criarDataFutura(5, 8),
      local: 'Laboratórios de Informática 1 e 2 - Bloco B',
      curso_id: cursos['Sistemas de Informação'].id,
      grupo_id: null,
      criador_id: alunos[0].id,
      presencas: [alunos[0], alunos[1], alunos[6], alunos[7]],
    },
    {
      titulo: 'Plantão de dúvidas: Algoritmos e lógica',
      descricao: 'Encontro presencial do grupo para resolver as dúvidas da primeira lista de exercícios antes da prova.',
      data_hora: criarDataFutura(3, 17),
      local: 'Laboratório 3 - Bloco B',
      curso_id: cursos['Sistemas de Informação'].id,
      grupo_id: grupoAlgoritmos.id,
      criador_id: alunos[1].id,
      presencas: [alunos[1], alunos[6], alunos[7]],
    },
    {
      titulo: 'Oficina prática de HTML semântico e CSS',
      descricao: 'Encontro prático para construir uma página acessível do zero em conjunto com a turma.',
      data_hora: criarDataFutura(4, 18),
      local: 'Laboratório 2 - Bloco B',
      curso_id: cursos['Sistemas de Informação'].id,
      grupo_id: grupoWeb.id,
      criador_id: alunos[0].id,
      presencas: [alunos[0], alunos[6], alunos[7]],
    },
    {
      titulo: 'Palestra: Inteligência artificial e mercado de trabalho',
      descricao: 'Painel com especialistas da indústria sobre como a IA está transformando as contratações e o dia a dia dev.',
      data_hora: criarDataFutura(7, 19),
      local: 'Auditório do Bloco A',
      curso_id: cursos['Sistemas de Informação'].id,
      grupo_id: null,
      criador_id: alunos[0].id,
      presencas: [alunos[0], alunos[8], alunos[9]],
    },
    {
      titulo: 'Mesa redonda: Tendências do direito digital e LGPD',
      descricao: 'Debate multidisciplinar sobre proteção de dados, responsabilidade em redes sociais e cibercrimes.',
      data_hora: criarDataFutura(6, 19),
      local: 'Salão Nobre do Bloco Jurídico',
      curso_id: cursos['Direito'].id,
      grupo_id: null,
      criador_id: alunos[2].id,
      presencas: [alunos[2], alunos[13]],
    },
    {
      titulo: 'Seminário de tecnologias sustentáveis na construção',
      descricao: 'Apresentação de projetos sustentáveis desenvolvidos pelos alunos do último ano de Engenharia.',
      data_hora: criarDataFutura(8, 14),
      local: 'Anfiteatro de Engenharia - Bloco D',
      curso_id: cursos['Engenharia Civil'].id,
      grupo_id: null,
      criador_id: alunos[3].id,
      presencas: [alunos[3], alunos[11]],
    },
    {
      titulo: 'Feira de empregabilidade e estágios UNIFEB',
      descricao: 'Empresas parceiras com estandes montados para captação de currículos e entrevistas rápidas.',
      data_hora: criarDataFutura(12, 10),
      local: 'Centro de Convivência e Praça Central',
      curso_id: null,
      grupo_id: null,
      criador_id: admin.id,
      presencas: [alunos[5], alunos[0], alunos[2]],
    },
  ];

  const eventosCriados = [];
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
          grupo_id: ev.grupo_id,
          criador_id: ev.criador_id,
        },
      });
    }

    // Registrar presenças de alunos (NUNCA o calouro)
    for (const p of ev.presencas) {
      if (p.id === calouro.id) continue;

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
    eventosCriados.push(evento);
  }
  console.log(`✅ ${eventosCriados.length} Eventos futuros e presenças inseridos.`);

  // 8. Comentários e Respostas de exemplo em grupos e eventos (idempotente)
  const comentariosGrupos = [
    {
      autor: alunos[6], // Ana Silva (caloura SI)
      texto: 'Onde vamos nos reunir para o nosso primeiro encontro de estudos?',
      respostas: [
        {
          autor: alunos[1], // Felipe Rocha (veterano criador do grupo)
          texto: 'Vamos nos reunir no Laboratório de Informática 203 (Bloco B), nesta quinta-feira às 17h!',
        },
      ],
    },
    {
      autor: alunos[8], // Carla Dias
      texto: 'Pessoal, a lista 1 já foi postada no portal. Vamos resolver juntos os exercícios de repetição?',
      respostas: [
        {
          autor: alunos[0], // Mariana Duarte
          texto: 'Excelente ideia! Levarei algumas anotações e podemos começar pelos exercícios em C.',
        },
      ],
    },
  ];

  for (const c of comentariosGrupos) {
    let principal = await prisma.comentario.findFirst({
      where: {
        grupo_id: grupoAlgoritmos.id,
        texto: c.texto,
        comentario_pai_id: null,
      },
    });

    if (!principal) {
      principal = await prisma.comentario.create({
        data: {
          texto: c.texto,
          grupo_id: grupoAlgoritmos.id,
          autor_id: c.autor.id,
        },
      });
    }

    if (c.respostas) {
      for (const r of c.respostas) {
        const existeResposta = await prisma.comentario.findFirst({
          where: {
            grupo_id: grupoAlgoritmos.id,
            comentario_pai_id: principal.id,
            texto: r.texto,
          },
        });
        if (!existeResposta) {
          await prisma.comentario.create({
            data: {
              texto: r.texto,
              grupo_id: grupoAlgoritmos.id,
              comentario_pai_id: principal.id,
              autor_id: r.autor.id,
            },
          });
        }
      }
    }
  }

  const comentariosEventos = [
    {
      autor: alunos[1], // Felipe Rocha
      texto: 'Terá emissão de certificado de horas complementares após o evento?',
      respostas: [
        {
          autor: admin,
          texto: 'Sim! Todos os participantes com presença confirmada receberão certificado oficial do UNIFEB com 20 horas complementares.',
        },
      ],
    },
    {
      autor: alunos[6], // Ana Silva
      texto: 'Precisa levar notebook próprio para o hackathon ou os laboratórios têm computadores disponíveis?',
      respostas: [
        {
          autor: admin,
          texto: 'Recomendamos trazer o seu próprio notebook, mas teremos bancadas de apoio no Bloco B com computadores já configurados.',
        },
      ],
    },
  ];

  const eventoHackathon = eventosCriados.find((e) => e.titulo.includes('Hackathon')) || eventosCriados[0];
  for (const c of comentariosEventos) {
    let principal = await prisma.comentario.findFirst({
      where: {
        evento_id: eventoHackathon.id,
        texto: c.texto,
        comentario_pai_id: null,
      },
    });

    if (!principal) {
      principal = await prisma.comentario.create({
        data: {
          texto: c.texto,
          evento_id: eventoHackathon.id,
          autor_id: c.autor.id,
        },
      });
    }

    if (c.respostas) {
      for (const r of c.respostas) {
        const existeResposta = await prisma.comentario.findFirst({
          where: {
            evento_id: eventoHackathon.id,
            comentario_pai_id: principal.id,
            texto: r.texto,
          },
        });
        if (!existeResposta) {
          await prisma.comentario.create({
            data: {
              texto: r.texto,
              evento_id: eventoHackathon.id,
              comentario_pai_id: principal.id,
              autor_id: r.autor.id,
            },
          });
        }
      }
    }
  }
  console.log('✅ Comentários e respostas de exemplo em grupos e eventos inseridos.');

  // 9. Avisos no Mural (6 avisos sem "&")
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
      texto: 'Alunos a partir do 3º termo com nota superior a 8,0 na disciplina podem se candidatar junto à coordenação até sexta-feira.',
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
  console.log('✅ Avisos do mural inseridos.');

  // 10. FAQ do Guia do Calouro (12 perguntas e respostas sem "&")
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
      resposta: 'Conecte-se à rede "UNIFEB_ALUNOS". Insira seu número de matrícula no campo de usuário e o seu CPF (somente dígitos) como senha.',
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
      resposta: 'Os editais de monitoria são abertos todo início de termo no mural de cada curso. Os monitores recebem certificado de horas complementares.',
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
      pergunta: 'Como agendar atendimento presencial na tesouraria?',
      resposta: 'O atendimento financeiro pode ser feito por ordem de chegada no balcão de atendimento no Bloco A ou por agendamento prévio via WhatsApp oficial.',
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
  console.log('✅ FAQ do guia do calouro inserido.');

  // 11. Serviços do Campus (8 serviços)
  const servicosData = [
    { nome: 'Secretaria Geral Acadêmica', descricao: 'Matrículas, trancamentos, requerimentos de segunda chamada e emissão de diplomas.', bloco: 'Bloco A', sala: 'Térreo - Sala 102', horario: 'Segunda a Sexta, das 08h às 21h30' },
    { nome: 'Biblioteca Central Prof. Darcy', descricao: 'Acervo físico, empréstimos de livros, cabines de estudo individual e salas para grupos.', bloco: 'Bloco Central', sala: 'Piso 1 e 2', horario: 'Segunda a Sexta, das 07h30 às 22h30 | Sábados, das 08h às 12h' },
    { nome: 'Laboratórios de Informática', descricao: 'Mais de 180 computadores com acesso a softwares de desenvolvimento, CAD e internet rápida.', bloco: 'Bloco B', sala: 'Salas 201 a 206', horario: 'Segunda a Sexta, das 07h30 às 22h30' },
    { nome: 'Clínica Odontológica Integrada', descricao: 'Atendimento clínico supervisionado aberto aos alunos, funcionários e à comunidade externa.', bloco: 'Bloco C', sala: 'Recepção da Clínica', horario: 'Segunda a Sexta, das 08h às 18h' },
    { nome: 'Núcleo de Prática Jurídica (NPJ)', descricao: 'Atendimento jurídico gratuito à população de Barretos prestado por estudantes sob tutoria.', bloco: 'Bloco Jurídico', sala: 'NPJ - Sala 10', horario: 'Segunda a Quinta, das 13h30 às 17h30' },
    { nome: 'Tesouraria e Atendimento Financeiro', descricao: 'Negociação de mensalidades, bolsas, FIES, Prouni e emissão de boletos bancários.', bloco: 'Bloco A', sala: 'Térreo - Sala 105', horario: 'Segunda a Sexta, das 08h às 20h' },
    { nome: 'Suporte de TI e Helpdesk', descricao: 'Configuração da rede Wi-Fi nos dispositivos dos alunos, redefinição de senhas do portal.', bloco: 'Bloco B', sala: 'Sala 104', horario: 'Segunda a Sexta, das 08h às 22h' },
    { nome: 'Centro de Convivência e Cantinas', descricao: 'Área com mesas, tomadas para carregar notebooks, micro-ondas comunitários e lanchonetes.', bloco: 'Praça Central', sala: 'Área de Convivência', horario: 'Segunda a Sexta, das 07h às 23h' },
  ];

  for (const s of servicosData) {
    const existe = await prisma.servico.findFirst({
      where: { nome: s.nome },
    });
    if (!existe) {
      await prisma.servico.create({ data: s });
    }
  }
  console.log('✅ Serviços do campus inseridos.');

  console.log('🎉 Seed idempotente concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error('❌ Erro durante o Seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
