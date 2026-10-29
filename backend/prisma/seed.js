import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Categorias do FAQ padronizadas em constantes com caixa de frase única
export const CATEGORIAS_FAQ = {
  PRIMEIROS_PASSOS: 'Primeiros passos',
  BIBLIOTECA: 'Biblioteca',
  SECRETARIA_FINANCEIRO: 'Secretaria e financeiro',
  VIDA_UNIVERSITARIA: 'Vida universitária',
  SISTEMAS_DE_INFORMACAO: 'Sistemas de informação',
};

async function main() {
  console.log('🌱 Iniciando Seed verdadeiramente idempotente do Uniflux...');

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'admin123';
  const professorPassword = process.env.SEED_PROFESSOR_PASSWORD;
  if (!professorPassword || !professorPassword.trim()) {
    throw new Error(
      'A variável de ambiente SEED_PROFESSOR_PASSWORD é obrigatória para executar o seed (defina no arquivo .env).'
    );
  }
  const resetFaqServicos = process.env.SEED_RESET === 'true';

  await prisma.$transaction(
    async (tx) => {
      // =========================================================================
      // 1. LIMPEZA SEGURA E IDEMPOTENTE DE DADOS DE DEMONSTRAÇÃO (@uniflux.demo)
      // =========================================================================
      const usuariosDemo = await tx.usuario.findMany({
        where: { email: { endsWith: '@uniflux.demo' } },
        select: { id: true, email: true },
      });
      const idsDemo = usuariosDemo.map((u) => u.id);

      if (idsDemo.length > 0) {
        console.log(`🧹 Removendo dados prévios de ${idsDemo.length} usuários de demonstração...`);

        // A1. Votos "Útil" em comentários e em dúvidas de usuários demo
        await tx.votoUtil.deleteMany({
          where: { usuario_id: { in: idsDemo } },
        });
        await tx.votoUtilDuvida.deleteMany({
          where: { usuario_id: { in: idsDemo } },
        });

        // A2. Dúvidas criadas por usuários demo e limpeza de melhor_resposta_id
        const duvidasDemo = await tx.duvida.findMany({
          where: { autor_id: { in: idsDemo } },
          select: { id: true },
        });
        const idsDuvidasDemo = duvidasDemo.map((d) => d.id);

        const comentariosDemo = await tx.comentario.findMany({
          where: {
            OR: [
              { autor_id: { in: idsDemo } },
              ...(idsDuvidasDemo.length > 0 ? [{ duvida_id: { in: idsDuvidasDemo } }] : []),
            ],
          },
          select: { id: true },
        });
        const idsComentariosDemo = comentariosDemo.map((c) => c.id);

        if (idsComentariosDemo.length > 0) {
          await tx.duvida.updateMany({
            where: { melhor_resposta_id: { in: idsComentariosDemo } },
            data: { melhor_resposta_id: null },
          });
          await tx.votoUtil.deleteMany({
            where: { comentario_id: { in: idsComentariosDemo } },
          });
        }

        if (idsDuvidasDemo.length > 0) {
          await tx.duvida.updateMany({
            where: { id: { in: idsDuvidasDemo } },
            data: { melhor_resposta_id: null },
          });
          await tx.votoUtilDuvida.deleteMany({
            where: { duvida_id: { in: idsDuvidasDemo } },
          });
          await tx.comentario.deleteMany({
            where: { duvida_id: { in: idsDuvidasDemo } },
          });
          await tx.duvida.deleteMany({
            where: { id: { in: idsDuvidasDemo } },
          });
        }

        // B. Comentários criados por usuários demo
        await tx.comentario.deleteMany({
          where: { autor_id: { in: idsDemo } },
        });

        // B. Presenças em eventos de usuários demo
        await tx.eventoPresenca.deleteMany({
          where: { usuario_id: { in: idsDemo } },
        });

        // C. Participação em grupos (membros) de usuários demo
        await tx.grupoMembro.deleteMany({
          where: { usuario_id: { in: idsDemo } },
        });

        // D. Recursos compartilhados por usuários demo
        await tx.recurso.deleteMany({
          where: { autor_id: { in: idsDemo } },
        });

        // E. Avisos criados por usuários demo
        await tx.aviso.deleteMany({
          where: { autor_id: { in: idsDemo } },
        });

        // F. Eventos criados por usuários demo (e seus relacionamentos órfãos)
        const eventosDemo = await tx.evento.findMany({
          where: { criador_id: { in: idsDemo } },
          select: { id: true },
        });
        const idsEventosDemo = eventosDemo.map((e) => e.id);
        if (idsEventosDemo.length > 0) {
          await tx.comentario.deleteMany({
            where: { evento_id: { in: idsEventosDemo } },
          });
          await tx.eventoPresenca.deleteMany({
            where: { evento_id: { in: idsEventosDemo } },
          });
          await tx.evento.deleteMany({
            where: { id: { in: idsEventosDemo } },
          });
        }

        // G. Grupos criados por usuários demo (e seus relacionamentos órfãos)
        const gruposDemo = await tx.grupo.findMany({
          where: { criador_id: { in: idsDemo } },
          select: { id: true },
        });
        const idsGruposDemo = gruposDemo.map((g) => g.id);
        if (idsGruposDemo.length > 0) {
          await tx.comentario.deleteMany({
            where: { grupo_id: { in: idsGruposDemo } },
          });
          await tx.recurso.deleteMany({
            where: { grupo_id: { in: idsGruposDemo } },
          });
          await tx.grupoMembro.deleteMany({
            where: { grupo_id: { in: idsGruposDemo } },
          });
          await tx.evento.deleteMany({
            where: { grupo_id: { in: idsGruposDemo } },
          });
          await tx.grupo.deleteMany({
            where: { id: { in: idsGruposDemo } },
          });
        }

        // H. Apaga os usuários demo
        await tx.usuario.deleteMany({
          where: { id: { in: idsDemo } },
        });
        console.log('✅ Usuários de demonstração e dependências limpos com sucesso.');
      }

      // =========================================================================
      // 2. RESET OPCIONAL DE FAQ E SERVIÇOS SE SEED_RESET=true
      // =========================================================================
      if (resetFaqServicos) {
        console.log('🔄 SEED_RESET=true ativo: limpando tabelas de FAQ e serviços...');
        await tx.faq.deleteMany({});
        await tx.servico.deleteMany({});
      }

      // =========================================================================
      // 3. CURSOS INSTITUCIONAIS UNIFEB
      // =========================================================================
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
        const curso = await tx.curso.upsert({
          where: { nome },
          update: {},
          create: { nome },
        });
        cursos[nome] = curso;
      }
      console.log('✅ 6 Cursos criados/verificados.');

      // Hashes de senha
      const hashAdmin = await bcrypt.hash(adminPassword, 10);
      const hashProfessor = await bcrypt.hash(professorPassword, 10);
      const hashCalouro = await bcrypt.hash('calouro123', 10);
      const hashPadrao = await bcrypt.hash('senha123', 10);

      // =========================================================================
      // 4. ADMINISTRADOR, PROFESSORES E CALOURO
      // =========================================================================
      const admin = await tx.usuario.create({
        data: {
          nome: 'Administrador Uniflux',
          email: 'admin@uniflux.demo',
          senha_hash: hashAdmin,
          curso_id: cursos['Sistemas de Informação'].id,
          semestre: 8,
          papel: 'admin',
          avatar: null,
        },
      });

      // 2 Professores de demonstração (@uniflux.demo, nomes curtos, senha via SEED_PROFESSOR_PASSWORD)
      const profCarlos = await tx.usuario.create({
        data: {
          nome: 'Carlos Mendes',
          email: 'carlos.mendes@uniflux.demo',
          senha_hash: hashProfessor,
          curso_id: cursos['Sistemas de Informação'].id,
          semestre: 1,
          papel: 'professor',
          avatar: 'av-01',
        },
      });

      const profHelena = await tx.usuario.create({
        data: {
          nome: 'Helena Costa',
          email: 'helena.costa@uniflux.demo',
          senha_hash: hashProfessor,
          curso_id: cursos['Direito'].id,
          semestre: 1,
          papel: 'professor',
          avatar: 'av-04',
        },
      });

      // Calouro de demonstração (SEM grupos, SEM eventos, SEM comentários, SEM dúvidas, SEM votos, SEM avatar)
      const calouro = await tx.usuario.create({
        data: {
          nome: 'Lucas Souza',
          email: 'calouro@uniflux.demo',
          senha_hash: hashCalouro,
          curso_id: cursos['Sistemas de Informação'].id,
          semestre: 1,
          papel: 'aluno',
          avatar: null,
        },
      });

      // =========================================================================
      // 5. 20 ALUNOS DE DEMONSTRAÇÃO FICTÍCIOS (@uniflux.demo)
      // =========================================================================
      const alunosData = [
        { nome: 'Mariana Duarte', email: 'mariana.duarte@uniflux.demo', curso: 'Sistemas de Informação', semestre: 5, avatar: 'av-02' },
        { nome: 'Felipe Rocha', email: 'felipe.rocha@uniflux.demo', curso: 'Sistemas de Informação', semestre: 3, avatar: 'av-03' },
        { nome: 'Beatriz Vasconcelos', email: 'beatriz.vasconcelos@uniflux.demo', curso: 'Direito', semestre: 4, avatar: 'av-04' },
        { nome: 'Gabriel Pires', email: 'gabriel.pires@uniflux.demo', curso: 'Engenharia Civil', semestre: 6, avatar: null },
        { nome: 'Camila Fernandes', email: 'camila.fernandes@uniflux.demo', curso: 'Odontologia', semestre: 2, avatar: 'av-05' },
        { nome: 'Rafael Nogueira', email: 'rafael.nogueira@uniflux.demo', curso: 'Administração', semestre: 8, avatar: null },
        { nome: 'Ana Silva', email: 'ana.silva@uniflux.demo', curso: 'Sistemas de Informação', semestre: 1, avatar: 'av-06' },
        { nome: 'Bruno Costa', email: 'bruno.costa@uniflux.demo', curso: 'Sistemas de Informação', semestre: 1, avatar: null },
        { nome: 'Carla Dias', email: 'carla.dias@uniflux.demo', curso: 'Sistemas de Informação', semestre: 3, avatar: 'av-07' },
        { nome: 'Diego Ramos', email: 'diego.ramos@uniflux.demo', curso: 'Sistemas de Informação', semestre: 5, avatar: null },
        { nome: 'Eduarda Lima', email: 'eduarda.lima@uniflux.demo', curso: 'Sistemas de Informação', semestre: 7, avatar: 'av-08' },
        { nome: 'Fabio Alves', email: 'fabio.alves@uniflux.demo', curso: 'Engenharia Civil', semestre: 2, avatar: null },
        { nome: 'Gisele Ribeiro', email: 'gisele.ribeiro@uniflux.demo', curso: 'Engenharia Civil', semestre: 4, avatar: 'av-09' },
        { nome: 'Heitor Pinto', email: 'heitor.pinto@uniflux.demo', curso: 'Direito', semestre: 2, avatar: null },
        { nome: 'Isabela Castro', email: 'isabela.castro@uniflux.demo', curso: 'Direito', semestre: 6, avatar: 'av-10' },
        { nome: 'Joao Mendes', email: 'joao.mendes@uniflux.demo', curso: 'Odontologia', semestre: 4, avatar: null },
        { nome: 'Larissa Moreira', email: 'larissa.moreira@uniflux.demo', curso: 'Odontologia', semestre: 6, avatar: 'av-11' },
        { nome: 'Matheus Barbosa', email: 'matheus.barbosa@uniflux.demo', curso: 'Administração', semestre: 2, avatar: null },
        { nome: 'Natalia Faria', email: 'natalia.faria@uniflux.demo', curso: 'Administração', semestre: 4, avatar: 'av-12' },
        { nome: 'Otavio Neves', email: 'otavio.neves@uniflux.demo', curso: 'Medicina Veterinária', semestre: 3, avatar: null },
      ];

      const alunos = [];
      for (const a of alunosData) {
        const aluno = await tx.usuario.create({
          data: {
            nome: a.nome,
            email: a.email,
            senha_hash: hashPadrao,
            curso_id: cursos[a.curso].id,
            semestre: a.semestre,
            papel: 'aluno',
            avatar: a.avatar,
          },
        });
        alunos.push(aluno);
      }
      console.log('✅ Usuários de demonstração criados.');

      // =========================================================================
      // 6. GRUPOS DE ESTUDO (SEM "&", CURTOS E REALISTAS)
      // =========================================================================
      const gruposDef = [
        {
          nome: 'Algoritmos I – estudo semanal',
          descricao: 'Grupo de apoio para calouros resolverem listas de exercícios e tirarem dúvidas de lógica em C e Python.',
          disciplina: 'Algoritmos I',
          curso: 'Sistemas de Informação',
          semestre: 1,
          criador: alunos[1], // Felipe Rocha
          membros: [alunos[1], alunos[6], alunos[7], alunos[0], alunos[8]],
        },
        {
          nome: 'Programação web – projetos',
          descricao: 'Encontros semanais para praticar HTML semântico, CSS moderno e fundamentos de JavaScript.',
          disciplina: 'Programação Web I',
          curso: 'Sistemas de Informação',
          semestre: 1,
          criador: alunos[0], // Mariana Duarte
          membros: [alunos[0], alunos[6], alunos[7], alunos[1], alunos[8], alunos[9]],
        },
        {
          nome: 'Matemática discreta – listas e provas',
          descricao: 'Grupo focado na preparação para provas de álgebra booleana e teoria dos conjuntos.',
          disciplina: 'Matemática Discreta',
          curso: 'Sistemas de Informação',
          semestre: 1,
          criador: alunos[6], // Ana Silva
          membros: [alunos[6], alunos[7], alunos[1], alunos[0]],
        },
        {
          nome: 'Introdução à computação – dúvidas',
          descricao: 'Espaço aberto para trocar materiais, slides de aula e esclarecer dúvidas com veteranos.',
          disciplina: 'Introdução à Computação',
          curso: 'Sistemas de Informação',
          semestre: 1,
          criador: alunos[7], // Bruno Costa
          membros: [alunos[7], alunos[6], alunos[0]],
        },
        {
          nome: 'Comunidade dev – projetos e carreira',
          descricao: 'Encontros para desenvolver projetos de software livre, tirar dúvidas de carreira e estágio.',
          disciplina: 'Atividades Práticas',
          curso: 'Sistemas de Informação',
          semestre: null,
          criador: alunos[0],
          membros: [alunos[0], alunos[1], alunos[6], alunos[7], alunos[8], alunos[9], alunos[10]],
        },
        {
          nome: 'Maratona de programação – treinos',
          descricao: 'Treinos semanais de programação competitiva em juízes online como Beecrowd e LeetCode.',
          disciplina: 'Algoritmos Avançados',
          curso: 'Sistemas de Informação',
          semestre: null,
          criador: alunos[1],
          membros: [alunos[1], alunos[0], alunos[9], alunos[10]],
        },
        {
          nome: 'Banco de dados – 3º termo',
          descricao: 'Estudos focados em PostgreSQL, modelagem relacional normalizada e otimização de consultas SQL.',
          disciplina: 'Bancos de Dados',
          curso: 'Sistemas de Informação',
          semestre: 3,
          criador: alunos[1],
          membros: [alunos[1], alunos[8], alunos[0]],
        },
        {
          nome: 'Engenharia de software – 5º termo',
          descricao: 'Discussões sobre boas práticas de design de software, padrões de projeto e arquitetura limpa.',
          disciplina: 'Engenharia de Software',
          curso: 'Sistemas de Informação',
          semestre: 5,
          criador: alunos[0],
          membros: [alunos[0], alunos[9], alunos[10]],
        },
        {
          nome: 'Cálculo I – estudo semanal',
          descricao: 'Grupo colaborativo de resolução de exercícios de limites, derivadas e taxas relacionadas.',
          disciplina: 'Cálculo I',
          curso: 'Engenharia Civil',
          semestre: 1,
          criador: alunos[3],
          membros: [alunos[3], alunos[11], alunos[12]],
        },
        {
          nome: 'Resistência dos materiais – 6º termo',
          descricao: 'Aprofundamento prático em cálculo de vigas, treliças e deformações mecânicas.',
          disciplina: 'Resistência dos Materiais',
          curso: 'Engenharia Civil',
          semestre: 6,
          criador: alunos[3],
          membros: [alunos[3], alunos[11], alunos[12]],
        },
        {
          nome: 'Direito constitucional – 4º termo',
          descricao: 'Leituras comentadas do STF e debates sobre direitos fundamentais e controle de constitucionalidade.',
          disciplina: 'Direito Constitucional I',
          curso: 'Direito',
          semestre: 4,
          criador: alunos[2],
          membros: [alunos[2], alunos[13], alunos[14]],
        },
        {
          nome: 'Simulados OAB – estudos práticos',
          descricao: 'Resolução quinzenal de peças práticas e simulados da 1ª e 2ª fase do Exame de Ordem.',
          disciplina: 'Prática Jurídica',
          curso: 'Direito',
          semestre: null,
          criador: alunos[2],
          membros: [alunos[2], alunos[13], alunos[14]],
        },
        {
          nome: 'Anatomia dental – 2º termo',
          descricao: 'Treino de desenho anatômico e escultura em cera nas bancadas da clínica.',
          disciplina: 'Anatomia Dental',
          curso: 'Odontologia',
          semestre: 2,
          criador: alunos[4],
          membros: [alunos[4], alunos[15], alunos[16]],
        },
        {
          nome: 'Gestão financeira – 8º termo',
          descricao: 'Simulação de valuation de empresas, fluxo de caixa e gestão orçamentária.',
          disciplina: 'Administração Financeira',
          curso: 'Administração',
          semestre: 8,
          criador: alunos[5],
          membros: [alunos[5], alunos[17], alunos[18]],
        },
      ];

      const gruposCriados = [];
      for (const g of gruposDef) {
        const grupo = await tx.grupo.create({
          data: {
            nome: g.nome,
            descricao: g.descricao,
            disciplina: g.disciplina,
            curso_id: cursos[g.curso].id,
            semestre: g.semestre,
            criador_id: g.criador.id,
          },
        });

        const membrosIds = Array.from(new Set([g.criador.id, ...g.membros.map((m) => m.id)]));
        for (const mid of membrosIds) {
          if (mid === calouro.id) continue;
          await tx.grupoMembro.create({
            data: {
              grupo_id: grupo.id,
              usuario_id: mid,
            },
          });
        }
        gruposCriados.push(grupo);
      }
      console.log(`✅ ${gruposCriados.length} Grupos e membros inseridos.`);

      // =========================================================================
      // 7. RECURSOS NOS GRUPOS
      // =========================================================================
      const recursosExemplo = [
        { titulo: 'Apostila de exercícios de lógica e loops', url: 'https://example.com/apostila-algoritmos-2026.pdf', descricao: 'Material com 50 exercícios resolvidos e comentados.' },
        { titulo: 'Guia de sintaxe básica da linguagem C', url: 'https://example.com/cheatsheet-c-moderno.pdf', descricao: 'Folha de consulta rápida com ponteiros, vetores e estruturas.' },
        { titulo: 'Anotações compartilhadas da primeira aula', url: 'https://example.com/anotacoes-aula-01-si.pdf', descricao: 'Resumo com os principais conceitos abordados pelo professor.' },
        { titulo: 'Slides oficiais da disciplina no portal', url: 'https://example.com/slides-oficiais-modulo-1.pdf', descricao: 'Apresentação em slides referente à primeira unidade.' },
      ];

      for (let i = 0; i < gruposCriados.length; i++) {
        const g = gruposCriados[i];
        const autorRecurso = g.criador_id;
        for (let r = 0; r < 3; r++) {
          const modelo = recursosExemplo[(i + r) % recursosExemplo.length];
          await tx.recurso.create({
            data: {
              grupo_id: g.id,
              autor_id: autorRecurso,
              titulo: `${modelo.titulo} (parte ${r + 1})`,
              url: modelo.url,
              descricao: modelo.descricao,
            },
          });
        }
      }
      console.log('✅ Recursos dos grupos inseridos.');

      // =========================================================================
      // 8. EVENTOS FUTUROS
      // =========================================================================
      const agora = new Date();
      const criarDataFutura = (dias, horas = 14) => {
        const d = new Date(agora);
        d.setDate(d.getDate() + dias);
        d.setHours(horas, 0, 0, 0);
        return d;
      };

      const grupoAlgoritmos = gruposCriados[0];
      const eventosData = [
        {
          titulo: 'Plantão de dúvidas de Algoritmos I',
          descricao: 'Sessão prática no laboratório para resolver as questões da primeira lista de exercícios.',
          data_hora: criarDataFutura(2, 17),
          local: 'Laboratório de informática 203 (Bloco B)',
          curso_id: cursos['Sistemas de Informação'].id,
          grupo_id: grupoAlgoritmos.id,
          criador_id: alunos[1].id,
          presencas: [alunos[6], alunos[7], alunos[0]],
        },
        {
          titulo: 'Oficina de currículo e perfil profissional para TI',
          descricao: 'Dicas práticas de veteranos sobre elaboração de currículo e preparação para processos seletivos.',
          data_hora: criarDataFutura(4, 18),
          local: 'Auditório do Bloco B',
          curso_id: cursos['Sistemas de Informação'].id,
          grupo_id: null,
          criador_id: alunos[0].id,
          presencas: [alunos[0], alunos[8], alunos[9]],
        },
        {
          titulo: 'Mesa redonda: Tendências do direito digital e proteção de dados',
          descricao: 'Debate multidisciplinar sobre temas contemporâneos de direito digital e privacidade.',
          data_hora: criarDataFutura(6, 19),
          local: 'Auditório central',
          curso_id: cursos['Direito'].id,
          grupo_id: null,
          criador_id: alunos[2].id,
          presencas: [alunos[2], alunos[13]],
        },
        {
          titulo: 'Seminário de sustentabilidade e novos materiais',
          descricao: 'Apresentação de pesquisas acadêmicas sobre materiais sustentáveis desenvolvidas pelos estudantes.',
          data_hora: criarDataFutura(8, 14),
          local: 'Auditório central',
          curso_id: cursos['Engenharia Civil'].id,
          grupo_id: null,
          criador_id: alunos[3].id,
          presencas: [alunos[3], alunos[11]],
        },
        {
          titulo: 'Feira de oportunidades e estágios',
          descricao: 'Espaço de integração com orientações sobre estágios e desenvolvimento de carreira universitária.',
          data_hora: criarDataFutura(12, 10),
          local: 'Espaço de convivência',
          curso_id: null,
          grupo_id: null,
          criador_id: admin.id,
          presencas: [alunos[5], alunos[0], alunos[2]],
        },
        {
          titulo: 'Acolhimento aos calouros e apresentação do campus',
          descricao: 'Tour pelos blocos, apresentação das instalações, bibliotecas e laboratórios aos ingressantes.',
          data_hora: criarDataFutura(1, 9),
          local: 'Centro de convivência',
          curso_id: null,
          grupo_id: null,
          criador_id: admin.id,
          presencas: [alunos[0], alunos[1], alunos[2], alunos[3]],
        },
        {
          titulo: 'Workshop de introdução ao Git e GitHub',
          descricao: 'Aprenda controle de versão moderno na prática para organizar seus trabalhos de faculdade.',
          data_hora: criarDataFutura(5, 16),
          local: 'Laboratório de informática 201 (Bloco B)',
          curso_id: cursos['Sistemas de Informação'].id,
          grupo_id: null,
          criador_id: alunos[0].id,
          presencas: [alunos[1], alunos[6], alunos[7]],
        },
        {
          titulo: 'Simulado de cálculo de estruturas e pontes',
          descricao: 'Resolução colaborativa de problemas típicos de provas de cálculo estrutural.',
          data_hora: criarDataFutura(7, 15),
          local: 'Sala 104 (Bloco de Engenharia)',
          curso_id: cursos['Engenharia Civil'].id,
          grupo_id: null,
          criador_id: alunos[3].id,
          presencas: [alunos[11], alunos[12]],
        },
        {
          titulo: 'Palestra sobre bioética e direito dos animais',
          descricao: 'Encontro com especialistas discutindo os limites éticos na medicina veterinária e legislação.',
          data_hora: criarDataFutura(9, 19),
          local: 'Auditório do Bloco C',
          curso_id: cursos['Medicina Veterinária'].id,
          grupo_id: null,
          criador_id: admin.id,
          presencas: [alunos[19]],
        },
        {
          titulo: 'Oficina de oratória e sustentação oral jurídica',
          descricao: 'Treinamento de argumentação e postura para audiências simuladas e júri.',
          data_hora: criarDataFutura(11, 17),
          local: 'Sala do Júri Simulado (Bloco Jurídico)',
          curso_id: cursos['Direito'].id,
          grupo_id: null,
          criador_id: alunos[2].id,
          presencas: [alunos[13], alunos[14]],
        },
      ];

      const eventosCriados = [];
      for (const ev of eventosData) {
        const evento = await tx.evento.create({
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

        for (const p of ev.presencas) {
          if (p.id === calouro.id) continue;
          await tx.eventoPresenca.create({
            data: {
              evento_id: evento.id,
              usuario_id: p.id,
            },
          });
        }
        eventosCriados.push(evento);
      }
      console.log(`✅ ${eventosCriados.length} Eventos e presenças inseridos.`);

      // =========================================================================
      // 9. COMENTÁRIOS ESTILO REDDIT COM 3 A 4 NÍVEIS (GRUPOS E EVENTOS)
      // =========================================================================
      // Conversa em Grupo (4 Níveis - Inclui "Onde vamos nos reunir?")
      const c1 = await tx.comentario.create({
        data: {
          texto: 'Onde vamos nos reunir para o nosso primeiro encontro de estudos?',
          grupo_id: grupoAlgoritmos.id,
          autor_id: alunos[6].id, // Ana Silva (Nível 1)
        },
      });

      const c2 = await tx.comentario.create({
        data: {
          texto: 'Vamos nos reunir no Laboratório de Informática 203 (Bloco B), nesta quinta-feira às 17h!',
          grupo_id: grupoAlgoritmos.id,
          comentario_pai_id: c1.id, // Nível 2
          autor_id: alunos[1].id, // Felipe Rocha
        },
      });

      const c3 = await tx.comentario.create({
        data: {
          texto: 'Precisa levar notebook próprio ou as máquinas de lá já têm o compilador C e Python instalados?',
          grupo_id: grupoAlgoritmos.id,
          comentario_pai_id: c2.id, // Nível 3
          autor_id: alunos[7].id, // Bruno Costa
        },
      });

      const c4 = await tx.comentario.create({
        data: {
          texto: 'As máquinas do laboratório já possuem todo o ambiente configurado, mas quem preferir pode levar o seu próprio notebook.',
          grupo_id: grupoAlgoritmos.id,
          comentario_pai_id: c3.id, // Nível 4
          autor_id: alunos[1].id, // Felipe Rocha
        },
      });

      // Segunda conversa em Grupo (3 Níveis)
      const cLista1 = await tx.comentario.create({
        data: {
          texto: 'Pessoal, a lista 1 já foi postada no portal. Vamos resolver juntos os exercícios de repetição?',
          grupo_id: grupoAlgoritmos.id,
          autor_id: alunos[8].id, // Carla Dias (Nível 1)
        },
      });

      const cLista2 = await tx.comentario.create({
        data: {
          texto: 'Excelente ideia! Levarei algumas anotações e podemos começar pelos exercícios em C.',
          grupo_id: grupoAlgoritmos.id,
          comentario_pai_id: cLista1.id, // Nível 2
          autor_id: alunos[0].id, // Mariana Duarte
        },
      });

      await tx.comentario.create({
        data: {
          texto: 'Perfeito, vou separar as dúvidas dos exercícios 5 e 8 sobre laços aninhados.',
          grupo_id: grupoAlgoritmos.id,
          comentario_pai_id: cLista2.id, // Nível 3
          autor_id: alunos[9].id, // Diego Ramos
        },
      });

      // Conversa em Evento (4 Níveis)
      const eventoOficina = eventosCriados[1]; // Oficina de currículo
      const ev1 = await tx.comentario.create({
        data: {
          texto: 'Terá emissão de certificado de participação após o evento?',
          evento_id: eventoOficina.id,
          autor_id: alunos[1].id, // Felipe Rocha (Nível 1)
        },
      });

      const ev2 = await tx.comentario.create({
        data: {
          texto: 'Sim, as orientações para emissão do certificado serão informadas aos presentes.',
          evento_id: eventoOficina.id,
          comentario_pai_id: ev1.id, // Nível 2
          autor_id: admin.id, // Administrador
        },
      });

      const ev3 = await tx.comentario.create({
        data: {
          texto: 'As horas contam como atividades complementares na secretaria?',
          evento_id: eventoOficina.id,
          comentario_pai_id: ev2.id, // Nível 3
          autor_id: alunos[6].id, // Ana Silva
        },
      });

      const ev4 = await tx.comentario.create({
        data: {
          texto: 'Contam sim! Serão validadas 4 horas de atividades complementares mediante assinatura na lista de presença.',
          evento_id: eventoOficina.id,
          comentario_pai_id: ev3.id, // Nível 4
          autor_id: admin.id,
        },
      });
      console.log('✅ Comentários e conversas de 3 a 4 níveis inseridos.');

      // Votos "Útil" de exemplo em respostas (nunca do próprio autor, nunca da conta calouro)
      const votosUteisData = [
        { comentario_id: c2.id, usuario_id: alunos[6].id }, // Ana Silva votou em Felipe
        { comentario_id: c2.id, usuario_id: alunos[7].id }, // Bruno votou em Felipe
        { comentario_id: c2.id, usuario_id: alunos[0].id }, // Mariana votou em Felipe
        { comentario_id: c3.id, usuario_id: alunos[1].id }, // Felipe votou em Bruno
        { comentario_id: c4.id, usuario_id: alunos[7].id }, // Bruno votou em Felipe
        { comentario_id: c4.id, usuario_id: alunos[8].id }, // Carla votou em Felipe
        { comentario_id: ev2.id, usuario_id: alunos[1].id }, // Felipe votou em Admin
        { comentario_id: ev2.id, usuario_id: alunos[6].id }, // Ana Silva votou em Admin
        { comentario_id: ev4.id, usuario_id: alunos[1].id }, // Felipe votou em Admin
        { comentario_id: ev4.id, usuario_id: alunos[2].id }, // Larissa votou em Admin
        { comentario_id: ev4.id, usuario_id: alunos[6].id }, // Ana Silva votou em Admin
        { comentario_id: cLista2.id, usuario_id: alunos[8].id }, // Carla votou em Mariana
      ];

      for (const v of votosUteisData) {
        await tx.votoUtil.create({ data: v });
      }
      console.log(`✅ ${votosUteisData.length} Votos "Útil" de exemplo inseridos.`);

      // =========================================================================
      // 10. AVISOS NO MURAL (SEM "&", 8 AVISOS)
      // =========================================================================
      const avisosData = [
        {
          titulo: 'Boas-vindas aos calouros de Sistemas de Informação!',
          texto: 'A coordenação do curso deseja um excelente início de jornada universitária a todos os ingressantes.',
          curso_id: cursos['Sistemas de Informação'].id,
          semestre: 1,
          autor_id: profCarlos.id,
        },
        {
          titulo: 'Inscrições abertas para monitoria voluntária de Algoritmos',
          texto: 'Alunos a partir do 3º termo interessados em monitoria podem consultar a coordenação do curso para verificar as orientações.',
          curso_id: cursos['Sistemas de Informação'].id,
          semestre: null,
          autor_id: alunos[0].id,
        },
        {
          titulo: 'Orientações sobre o acesso à rede sem fio',
          texto: 'Para instruções de configuração de acesso à rede sem fio institucional, consulte o suporte de tecnologia ou a secretaria.',
          curso_id: cursos['Sistemas de Informação'].id,
          semestre: null,
          autor_id: admin.id,
        },
        {
          titulo: 'Horário do reforço de lógica de programação',
          texto: 'Nos encontros semanais no Laboratório de informática 2, haverá momentos de apoio aos ingressantes do 1º termo.',
          curso_id: cursos['Sistemas de Informação'].id,
          semestre: 1,
          autor_id: alunos[1].id,
        },
        {
          titulo: 'Horário de funcionamento da biblioteca central',
          texto: 'A biblioteca central está disponível para consulta e empréstimos de materiais de estudo. Consulte o regulamento da instituição para horários especiais.',
          curso_id: cursos['Direito'].id,
          semestre: null,
          autor_id: profHelena.id,
        },
        {
          titulo: 'Entrega dos comprovantes de atividades complementares',
          texto: 'Estudantes que precisam comprovar atividades complementares devem protocolar os documentos conforme orientações da secretaria.',
          curso_id: cursos['Administração'].id,
          semestre: 8,
          autor_id: admin.id,
        },
        {
          titulo: 'Manutenção preventiva no laboratório de engenharia',
          texto: 'Informamos que o laboratório de engenharia passará por manutenção preventiva programada nesta semana.',
          curso_id: cursos['Engenharia Civil'].id,
          semestre: null,
          autor_id: admin.id,
        },
        {
          titulo: 'Acolhimento de pacientes na clínica odontológica',
          texto: 'Estudantes interessados em acompanhar as atividades práticas devem consultar o regulamento da instituição.',
          curso_id: cursos['Odontologia'].id,
          semestre: null,
          autor_id: alunos[4].id,
        },
      ];

      for (const av of avisosData) {
        await tx.aviso.create({ data: av });
      }
      console.log('✅ 8 Avisos do mural inseridos.');

      // =========================================================================
      // 10B. DÚVIDAS DOS ALUNOS (6 DÚVIDAS DE EXEMPLO, CURSOS E TERMOS VARIADOS)
      // Inclui algumas sem resposta, uma resolvida com melhor resposta de professor e votos
      // =========================================================================
      // Dúvida 1: Sistemas de Informação (1º termo) — RESOLVIDA com melhor resposta de professor
      const duvida1 = await tx.duvida.create({
        data: {
          titulo: 'Qual compilador e editor usar nas aulas de Algoritmos I?',
          texto: 'Gostaria de configurar meu computador em casa com o mesmo ambiente dos laboratórios do Bloco B para treinar os exercícios da primeira lista. Qual compilador da linguagem C e editor de código vocês recomendam para o 1º termo?',
          autor_id: alunos[6].id, // Ana Silva
          curso_id: cursos['Sistemas de Informação'].id,
          semestre: 1,
        },
      });

      const respD1Prof = await tx.comentario.create({
        data: {
          texto: 'Nos laboratórios do Bloco B utilizamos o compilador GCC integrado ao editor VS Code, além do interpretador Python 3 atualizado. Recomendo instalar a extensão oficial de linguagem C no VS Code para compilar e depurar seus algoritmos passo a passo.',
          duvida_id: duvida1.id,
          autor_id: profCarlos.id, // Professor Carlos Mendes
        },
      });

      await tx.comentario.create({
        data: {
          texto: 'Muito obrigada pela orientação, professor! Consegui instalar o ambiente e rodar o primeiro programa.',
          duvida_id: duvida1.id,
          comentario_pai_id: respD1Prof.id,
          autor_id: alunos[6].id, // Ana Silva
        },
      });

      const respD1Vet = await tx.comentario.create({
        data: {
          texto: 'No nosso grupo de estudo de Algoritmos I também deixamos uma folha de consulta rápida que ajuda bastante na configuração inicial.',
          duvida_id: duvida1.id,
          autor_id: alunos[1].id, // Felipe Rocha
        },
      });

      // Marca a resposta do professor como Melhor resposta -> deixa a dúvida Resolvida
      await tx.duvida.update({
        where: { id: duvida1.id },
        data: { melhor_resposta_id: respD1Prof.id },
      });

      // Dúvida 2: Sistemas de Informação (3º termo) — Com respostas (ainda aberta para marcar melhor resposta)
      const duvida2 = await tx.duvida.create({
        data: {
          titulo: 'Como funciona a validação de certificados de cursos online para horas complementares?',
          texto: 'Concluí dois cursos de banco de dados e controle de versão com certificado digital. Existe um limite de horas por certificado ao protocolar na secretaria acadêmica?',
          autor_id: alunos[8].id, // Carla Dias
          curso_id: cursos['Sistemas de Informação'].id,
          semestre: 3,
        },
      });

      const respD2Vet = await tx.comentario.create({
        data: {
          texto: 'Sim, cada modalidade de atividade complementar possui uma carga horária máxima aproveitável conforme o regulamento. Vale reunir os certificados do período e protocolar pelo portal acadêmico.',
          duvida_id: duvida2.id,
          autor_id: alunos[0].id, // Mariana Duarte
        },
      });

      const respD2Prof = await tx.comentario.create({
        data: {
          texto: 'Bem lembrado, Mariana. Confiram sempre se o certificado contém o código de autenticidade e a carga horária expressa antes de enviar.',
          duvida_id: duvida2.id,
          comentario_pai_id: respD2Vet.id,
          autor_id: profCarlos.id,
        },
      });

      // Dúvida 3: Sistemas de Informação (1º termo) — Sem resposta (0 comentários)
      const duvida3 = await tx.duvida.create({
        data: {
          titulo: 'Haverá turma extra de monitoria de Matemática Discreta antes da primeira prova?',
          texto: 'Tenho tido dúvida nos exercícios de tabela-verdade e indução matemática do 1º termo. Alguém sabe se os monitores abrirão horário extra no período da tarde?',
          autor_id: alunos[7].id, // Bruno Costa
          curso_id: cursos['Sistemas de Informação'].id,
          semestre: 1,
        },
      });

      // Dúvida 4: Direito (4º termo) — Com resposta de professora (sem melhor resposta marcada ainda)
      const duvida4 = await tx.duvida.create({
        data: {
          titulo: 'Quando iniciam os plantões de acompanhamento no Núcleo de Prática Jurídica?',
          texto: 'Gostaria de saber a partir de qual semana os estudantes do 4º termo podem agendar observação de atendimento supervisionado no bloco jurídico.',
          autor_id: alunos[2].id, // Beatriz Vasconcelos
          curso_id: cursos['Direito'].id,
          semestre: 4,
        },
      });

      const respD4Prof = await tx.comentario.create({
        data: {
          texto: 'O cronograma de observação é aberto na terceira semana letiva. Basta comparecer à Sala 10 do Bloco jurídico no período vespertino para assinar a escala.',
          duvida_id: duvida4.id,
          autor_id: profHelena.id, // Professora Helena Costa
        },
      });

      // Dúvida 5: Engenharia Civil (2º termo) — Sem resposta (0 comentários)
      const duvida5 = await tx.duvida.create({
        data: {
          titulo: 'Qual modelo de calculadora científica é permitido nas provas de Cálculo e Física?',
          texto: 'Estou no 2º termo de Engenharia Civil e preciso adquirir uma calculadora científica. Modelos não programáveis de duas linhas são aceitos nas avaliações?',
          autor_id: alunos[11].id, // Fabio Alves
          curso_id: cursos['Engenharia Civil'].id,
          semestre: 2,
        },
      });

      // Dúvida 6: Odontologia (2º termo) — Sem resposta (0 comentários)
      const duvida6 = await tx.duvida.create({
        data: {
          titulo: 'Onde retirar a lista de instrumentais para as práticas de Anatomia Dental?',
          texto: 'Ingressantes no 2º termo precisam levar todos os esculpidores já na primeira aula prática de laboratório ou o professor fará a conferência antes?',
          autor_id: alunos[4].id, // Camila Fernandes
          curso_id: cursos['Odontologia'].id,
          semestre: 2,
        },
      });

      // Votos "Útil" nas dúvidas (nunca do próprio autor e nunca da conta calouro)
      const votosDuvidasData = [
        { duvida_id: duvida1.id, usuario_id: alunos[0].id },
        { duvida_id: duvida1.id, usuario_id: alunos[1].id },
        { duvida_id: duvida1.id, usuario_id: alunos[7].id },
        { duvida_id: duvida1.id, usuario_id: alunos[8].id },
        { duvida_id: duvida2.id, usuario_id: alunos[0].id },
        { duvida_id: duvida2.id, usuario_id: alunos[1].id },
        { duvida_id: duvida2.id, usuario_id: alunos[6].id },
        { duvida_id: duvida3.id, usuario_id: alunos[6].id },
        { duvida_id: duvida3.id, usuario_id: alunos[0].id },
        { duvida_id: duvida4.id, usuario_id: alunos[13].id },
        { duvida_id: duvida4.id, usuario_id: alunos[14].id },
        { duvida_id: duvida5.id, usuario_id: alunos[3].id },
      ];

      for (const vd of votosDuvidasData) {
        await tx.votoUtilDuvida.create({ data: vd });
      }

      // Votos "Útil" nas respostas das dúvidas
      const votosRespostasDuvidas = [
        { comentario_id: respD1Prof.id, usuario_id: alunos[6].id },
        { comentario_id: respD1Prof.id, usuario_id: alunos[7].id },
        { comentario_id: respD1Prof.id, usuario_id: alunos[0].id },
        { comentario_id: respD1Prof.id, usuario_id: alunos[1].id },
        { comentario_id: respD1Vet.id, usuario_id: alunos[6].id },
        { comentario_id: respD2Vet.id, usuario_id: alunos[8].id },
        { comentario_id: respD2Vet.id, usuario_id: alunos[1].id },
        { comentario_id: respD2Prof.id, usuario_id: alunos[8].id },
        { comentario_id: respD4Prof.id, usuario_id: alunos[2].id },
        { comentario_id: respD4Prof.id, usuario_id: alunos[13].id },
      ];

      for (const vr of votosRespostasDuvidas) {
        await tx.votoUtil.create({ data: vr });
      }
      console.log('✅ 6 Dúvidas dos alunos, respostas e votos "Útil" inseridos.');

      // =========================================================================
      // 11. FAQ DO GUIA DO ALUNO (12 PERGUNTAS DISTINTAS EM CONSTANTES)
      // Regra: popular somente se tabela estiver vazia; se SEED_RESET=true, já limpou antes
      // =========================================================================
      const faqData = [
        {
          categoria: CATEGORIAS_FAQ.PRIMEIROS_PASSOS,
          pergunta: 'Como obter a carteirinha estudantil física e digital?',
          resposta: 'A carteirinha de estudante pode ser solicitada pelos canais institucionais ou presencialmente na secretaria geral, mediante apresentação de documento com foto.',
          ordem: 1,
        },
        {
          categoria: CATEGORIAS_FAQ.PRIMEIROS_PASSOS,
          pergunta: 'Como funciona o acesso à rede sem fio no campus?',
          resposta: 'O acesso à rede sem fio é disponibilizado para toda a comunidade acadêmica. Para obter instruções de configuração, consulte o suporte de tecnologia ou a secretaria.',
          ordem: 2,
        },
        {
          categoria: CATEGORIAS_FAQ.PRIMEIROS_PASSOS,
          pergunta: 'Onde encontro o calendário acadêmico oficial com datas de provas e feriados?',
          resposta: 'O calendário completo fica fixado no mural da secretaria geral e pode ser consultado no portal acadêmico.',
          ordem: 3,
        },
        {
          categoria: CATEGORIAS_FAQ.BIBLIOTECA,
          pergunta: 'Como funciona o empréstimo de livros na biblioteca?',
          resposta: 'O empréstimo e a renovação de títulos do acervo seguem as normas internas da biblioteca. Consulte o balcão de atendimento ou o regulamento da instituição.',
          ordem: 4,
        },
        {
          categoria: CATEGORIAS_FAQ.BIBLIOTECA,
          pergunta: 'Como faço para reservar salas de estudo em grupo na biblioteca?',
          resposta: 'As salas para estudo em grupo podem ser solicitadas diretamente no balcão de atendimento da biblioteca central.',
          ordem: 5,
        },
        {
          categoria: CATEGORIAS_FAQ.BIBLIOTECA,
          pergunta: 'A instituição disponibiliza acesso a bibliotecas virtuais e bases de artigos?',
          resposta: 'Sim, os estudantes têm acesso a acervos e bibliotecas digitais conveniadas através do portal acadêmico.',
          ordem: 6,
        },
        {
          categoria: CATEGORIAS_FAQ.VIDA_UNIVERSITARIA,
          pergunta: 'O que são as horas de atividades complementares e como comprová-las?',
          resposta: 'São atividades extracurriculares exigidas para a conclusão do curso. Os certificados devem ser protocolados para validação conforme o regulamento da instituição.',
          ordem: 7,
        },
        {
          categoria: CATEGORIAS_FAQ.VIDA_UNIVERSITARIA,
          pergunta: 'Como me inscrever em monitorias acadêmicas?',
          resposta: 'As orientações e editais de monitoria são divulgados pela coordenação de cada curso no início do período letivo.',
          ordem: 8,
        },
        {
          categoria: CATEGORIAS_FAQ.VIDA_UNIVERSITARIA,
          pergunta: 'Onde encontrar espaços para alimentação e descanso no campus?',
          resposta: 'O campus dispõe de centro de convivência com mesas, pontos de energia para notebooks e opções de lanchonete.',
          ordem: 9,
        },
        {
          categoria: CATEGORIAS_FAQ.SECRETARIA_FINANCEIRO,
          pergunta: 'Como emitir um atestado de matrícula ou histórico escolar?',
          resposta: 'Declarações e atestados acadêmicos podem ser emitidos diretamente pelo portal do estudante ou solicitados na secretaria.',
          ordem: 10,
        },
        {
          categoria: CATEGORIAS_FAQ.SECRETARIA_FINANCEIRO,
          pergunta: 'O que fazer caso necessite de segunda chamada de avaliação por motivo de saúde?',
          resposta: 'A solicitação de segunda chamada deve ser aberta junto à secretaria geral, apresentando justificativa conforme o regulamento da instituição.',
          ordem: 11,
        },
        {
          categoria: CATEGORIAS_FAQ.SECRETARIA_FINANCEIRO,
          pergunta: 'Como funciona o atendimento presencial na tesouraria?',
          resposta: 'O atendimento financeiro é realizado no balcão de atendimento do campus nos horários informados pela instituição.',
          ordem: 12,
        },
        {
          categoria: CATEGORIAS_FAQ.SISTEMAS_DE_INFORMACAO,
          pergunta: 'Quantas horas complementares eu preciso até o fim do curso?',
          resposta: 'São 140 horas de atividades complementares até o fim do curso.',
          ordem: 13,
        },
        {
          categoria: CATEGORIAS_FAQ.SISTEMAS_DE_INFORMACAO,
          pergunta: 'Quando posso começar a procurar estágio para fazer o estágio obrigatório?',
          resposta: 'Se você não estiver trabalhando na área, já pode começar a procurar estágio a partir do 3º ano do curso.',
          ordem: 14,
        },
      ];

      const contagemFaqExistente = await tx.faq.count();
      if (contagemFaqExistente === 0) {
        for (const f of faqData) {
          await tx.faq.create({ data: f });
        }
        console.log('✅ FAQ populado com 14 perguntas.');
      } else {
        console.log(`ℹ️ FAQ já possui ${contagemFaqExistente} perguntas. Preservando tabela sem duplicar.`);
      }

      // =========================================================================
      // 12. SERVIÇOS REAIS DO CAMPUS (LEGENDA DO MAPA UNIFEB)
      // Regra: popular somente se tabela estiver vazia; se SEED_RESET=true, já limpou antes.
      // Horário vazio (não inventar horários, números, prazos nem regras da instituição).
      // =========================================================================
      const servicosData = [
        {
          nome: 'Biblioteca',
          descricao: 'Acervo bibliográfico e espaço de leitura e estudo no Bloco Monteiro Filho (2), térreo.',
          bloco: 'Bloco 2 – Monteiro Filho',
          sala: 'Térreo',
          horario: '',
          bloco_mapa: 2,
          ordem: 1,
        },
        {
          nome: 'Salas de aula do Bloco Monteiro Filho',
          descricao: 'Salas de aula A1 a A4 no térreo, B1 a B15 no 1º pavimento e C1 a C26 no 2º pavimento.',
          bloco: 'Bloco 2 – Monteiro Filho',
          sala: 'A1 a A4 (térreo), B1 a B15 (1º pavimento), C1 a C26 (2º pavimento)',
          horario: '',
          bloco_mapa: 2,
          ordem: 2,
        },
        {
          nome: 'Secretaria geral, tesouraria, protocolos e coordenações',
          descricao: 'Atendimento acadêmico da Secretaria Geral, Tesouraria, setor de Protocolos e Coordenações de curso.',
          bloco: 'Bloco 18 – Administrativo',
          sala: 'Bloco Administrativo',
          horario: '',
          bloco_mapa: 18,
          ordem: 3,
        },
        {
          nome: 'DTI, sala dos professores, laboratórios de informática e salas extras',
          descricao: 'Departamento de Tecnologia da Informação (DTI), sala dos professores, laboratórios de informática e salas extras.',
          bloco: 'Bloco 1 – Central (Pedra)',
          sala: 'Bloco Central (a "Pedra")',
          horario: '',
          bloco_mapa: 1,
          ordem: 4,
        },
        {
          nome: 'Laboratório de informática (livre acesso) e xerox',
          descricao: 'Computadores de livre acesso para os estudantes e serviço de xerox e reprografia.',
          bloco: 'Bloco 13 – Laboratório de informática',
          sala: 'Livre acesso e xerox',
          horario: '',
          bloco_mapa: 13,
          ordem: 5,
        },
        {
          nome: 'Laboratórios',
          descricao: 'Conjunto de laboratórios didáticos para aulas práticas e atividades acadêmicas.',
          bloco: 'Bloco 12 – Laboratórios',
          sala: 'Bloco 12',
          horario: '',
          bloco_mapa: 12,
          ordem: 6,
        },
        {
          nome: 'Laboratórios de farmácia e coordenação',
          descricao: 'Laboratórios práticos e coordenação do curso de Farmácia.',
          bloco: 'Bloco 6 – Laboratórios de farmácia',
          sala: 'Bloco 6',
          horario: '',
          bloco_mapa: 6,
          ordem: 7,
        },
        {
          nome: 'Biotério',
          descricao: 'Instalação do Biotério do campus.',
          bloco: 'Bloco 7 – Biotério',
          sala: 'Bloco 7',
          horario: '',
          bloco_mapa: 7,
          ordem: 8,
        },
        {
          nome: 'Salas de projetos 1 e 2',
          descricao: 'Ambientes destinados ao desenvolvimento de atividades práticas nas Salas de Projetos 1 e 2.',
          bloco: 'Bloco 11 – Salas de projetos',
          sala: 'Salas de Projetos 1 e 2',
          horario: '',
          bloco_mapa: 11,
          ordem: 9,
        },
        {
          nome: 'Clínica odontológica',
          descricao: 'Atendimento e práticas acadêmicas da Clínica Odontológica.',
          bloco: 'Bloco 14 – Clínica odontológica',
          sala: 'Bloco 14',
          horario: '',
          bloco_mapa: 14,
          ordem: 10,
        },
        {
          nome: 'CETEC, Colégio e Escola Técnica do Unifeb',
          descricao: 'Instalações do CETEC, Colégio e Escola Técnica do Unifeb.',
          bloco: 'Bloco 15 – CETEC',
          sala: 'Bloco 15',
          horario: '',
          bloco_mapa: 15,
          ordem: 11,
        },
        {
          nome: 'Teatro Jorge Andrade Unifeb',
          descricao: 'Auditório e espaço cultural do Teatro Jorge Andrade Unifeb para palestras, colações e eventos.',
          bloco: 'Bloco 16 – Teatro Jorge Andrade',
          sala: 'Bloco 16',
          horario: '',
          bloco_mapa: 16,
          ordem: 12,
        },
        {
          nome: 'Reitoria',
          descricao: 'Sede da Reitoria da instituição.',
          bloco: 'Bloco 17 – Reitoria',
          sala: 'Bloco 17',
          horario: '',
          bloco_mapa: 17,
          ordem: 13,
        },
        {
          nome: 'Bloco Profa. Elvira Parada',
          descricao: 'Bloco de salas de aula numeradas de 1 a 10.',
          bloco: 'Bloco 3 – Profa. Elvira Parada',
          sala: 'Salas 1 a 10',
          horario: '',
          bloco_mapa: 3,
          ordem: 14,
        },
        {
          nome: 'Bloco Prof. Rael Vida',
          descricao: 'Bloco de salas de aula numeradas de 1 a 10.',
          bloco: 'Bloco 4 – Prof. Rael Vida',
          sala: 'Salas 1 a 10',
          horario: '',
          bloco_mapa: 4,
          ordem: 15,
        },
        {
          nome: 'Bloco Núcleo Jurídico',
          descricao: 'Bloco de salas de aula numeradas de 1 a 13 e atividades da área jurídica.',
          bloco: 'Bloco 5 – Núcleo Jurídico',
          sala: 'Salas 1 a 13',
          horario: '',
          bloco_mapa: 5,
          ordem: 16,
        },
        {
          nome: 'Bloco Laranjão',
          descricao: 'Bloco de salas de aula numeradas de 1 a 6.',
          bloco: 'Bloco 8 – Laranjão',
          sala: 'Salas 1 a 6',
          horario: '',
          bloco_mapa: 8,
          ordem: 17,
        },
        {
          nome: 'Bloco Prof. Lauro Kfouri',
          descricao: 'Bloco de salas de aula numeradas de 1 a 6.',
          bloco: 'Bloco 9 – Prof. Lauro Kfouri',
          sala: 'Salas 1 a 6',
          horario: '',
          bloco_mapa: 9,
          ordem: 18,
        },
        {
          nome: 'Bloco Prof. José Marcelo Ramos',
          descricao: 'Bloco de salas de aula numeradas de 1 a 12.',
          bloco: 'Bloco 10 – Prof. José Marcelo Ramos',
          sala: 'Salas 1 a 12',
          horario: '',
          bloco_mapa: 10,
          ordem: 19,
        },
        {
          nome: 'Quadra poliesportiva',
          descricao: 'Espaço esportivo da Quadra Poliesportiva do campus.',
          bloco: 'Bloco 19 – Quadra poliesportiva',
          sala: 'Bloco 19',
          horario: '',
          bloco_mapa: 19,
          ordem: 20,
        },
        {
          nome: 'Cantina',
          descricao: 'Espaço de lanchonete e alimentação da Cantina.',
          bloco: 'Bloco 20 – Cantina',
          sala: 'Bloco 20',
          horario: '',
          bloco_mapa: 20,
          ordem: 21,
        },
        {
          nome: 'Restaurante',
          descricao: 'Espaço de refeições do Restaurante do campus.',
          bloco: 'Bloco 21 – Restaurante',
          sala: 'Bloco 21',
          horario: '',
          bloco_mapa: 21,
          ordem: 22,
        },
        {
          nome: 'Banco',
          descricao: 'Posto de atendimento bancário no campus.',
          bloco: 'Bloco 22 – Banco',
          sala: 'Bloco 22',
          horario: '',
          bloco_mapa: 22,
          ordem: 23,
        },
        {
          nome: 'DCE, Diretório Central do Estudante',
          descricao: 'Sede da representação estudantil no Diretório Central do Estudante (DCE).',
          bloco: 'Bloco 23 – DCE',
          sala: 'Bloco 23',
          horario: '',
          bloco_mapa: 23,
          ordem: 24,
        },
        {
          nome: 'ADOFEB, Casa dos Professores',
          descricao: 'Espaço da ADOFEB, Casa dos Professores.',
          bloco: 'Bloco 24 – ADOFEB',
          sala: 'Bloco 24',
          horario: '',
          bloco_mapa: 24,
          ordem: 25,
        },
        {
          nome: 'Portarias 1, 2 e 3',
          descricao: 'Acessos ao campus pelas Portarias 1, 2 e 3. A Portaria 1 fica localizada na Avenida Prof. Roberto Frade Monte.',
          bloco: 'Portarias 1, 2 e 3',
          sala: 'Avenida Prof. Roberto Frade Monte (Portaria 1)',
          horario: '',
          bloco_mapa: null,
          ordem: 26,
        },
      ];

      const contagemServicosExistente = await tx.servico.count();
      if (contagemServicosExistente === 0) {
        for (const s of servicosData) {
          await tx.servico.create({ data: s });
        }
        console.log(`✅ Serviços populados com ${servicosData.length} registros reais do mapa.`);
      } else {
        console.log(`ℹ️ Serviços já possui ${contagemServicosExistente} registros. Preservando tabela sem duplicar.`);
      }
    },
    {
      timeout: 30000,
    }
  );

  console.log('🎉 Seed idempotente executado com sucesso!');
}

main()
  .catch((e) => {
    console.error('❌ Erro durante o Seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
