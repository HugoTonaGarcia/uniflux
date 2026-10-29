import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function normalizarTexto(texto) {
  if (!texto) return '';
  return texto
    .trim()
    .toLowerCase()
    .replace(/[?.!;,]+$/, '')
    .replace(/\s+/g, ' ');
}

function normalizarSemAcento(texto) {
  if (!texto) return '';
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function encontrarDuplicatas(itens, obterChave, obterNomeItem) {
  const mapa = new Map();
  const duplicatas = [];

  for (const item of itens) {
    const chave = obterChave(item);
    if (!chave) continue;

    if (mapa.has(chave)) {
      duplicatas.push({
        chave,
        itemOriginal: mapa.get(chave),
        itemDuplicado: obterNomeItem(item),
      });
    } else {
      mapa.set(chave, obterNomeItem(item));
    }
  }

  return duplicatas;
}

async function main() {
  console.log('🔍 Executando auditoria e verificação de integridade (seed:check)...\n');

  // 1. Contagem por tabela
  const [
    totalCursos,
    totalUsuarios,
    totalGrupos,
    totalGrupoMembros,
    totalRecursos,
    totalEventos,
    totalEventoPresencas,
    totalAvisos,
    totalComentarios,
    totalFaq,
    totalServicos,
  ] = await Promise.all([
    prisma.curso.count(),
    prisma.usuario.count(),
    prisma.grupo.count(),
    prisma.grupoMembro.count(),
    prisma.recurso.count(),
    prisma.evento.count(),
    prisma.eventoPresenca.count(),
    prisma.aviso.count(),
    prisma.comentario.count(),
    prisma.faq.count(),
    prisma.servico.count(),
  ]);

  let totalVotosUteis = 0;
  let totalDuvidas = 0;
  let totalVotosUteisDuvidas = 0;
  let duvidas = [];
  try {
    totalVotosUteis = await prisma.votoUtil.count();
    totalDuvidas = await prisma.duvida.count();
    totalVotosUteisDuvidas = await prisma.votoUtilDuvida.count();
    duvidas = await prisma.duvida.findMany({ select: { id: true, titulo: true } });
  } catch {
    // Tabelas podem ainda não ter sido migradas
  }

  console.log('📊 CONTAGEM DE REGISTROS POR TABELA:');
  console.log('----------------------------------------------------');
  console.log(`• Cursos:               ${totalCursos}`);
  console.log(`• Usuários:             ${totalUsuarios}`);
  console.log(`• Grupos de estudo:     ${totalGrupos}`);
  console.log(`• Membros em grupos:    ${totalGrupoMembros}`);
  console.log(`• Recursos partilhados: ${totalRecursos}`);
  console.log(`• Eventos e palestras:  ${totalEventos}`);
  console.log(`• Presenças em eventos: ${totalEventoPresencas}`);
  console.log(`• Avisos no mural:      ${totalAvisos}`);
  console.log(`• Dúvidas dos alunos:   ${totalDuvidas}`);
  console.log(`• Votos em dúvidas:     ${totalVotosUteisDuvidas}`);
  console.log(`• Comentários:          ${totalComentarios}`);
  console.log(`• Votos em comentários: ${totalVotosUteis}`);
  console.log(`• FAQ:                  ${totalFaq}`);
  console.log(`• Serviços do campus:   ${totalServicos}`);
  console.log('----------------------------------------------------\n');

  // 2. Coleta de dados para análise de duplicatas
  const [grupos, eventos, avisos, faqItens, servicos] = await Promise.all([
    prisma.grupo.findMany({ select: { id: true, nome: true, curso_id: true } }),
    prisma.evento.findMany({ select: { id: true, titulo: true } }),
    prisma.aviso.findMany({ select: { id: true, titulo: true } }),
    prisma.faq.findMany({ select: { id: true, pergunta: true, categoria: true } }),
    prisma.servico.findMany({ select: { id: true, nome: true } }),
  ]);

  const errosDuplicatas = [];

  // A. Duplicatas em Grupos (por nome normalizado)
  const dupGrupos = encontrarDuplicatas(
    grupos,
    (g) => normalizarTexto(g.nome),
    (g) => `[ID ${g.id}] "${g.nome}"`
  );
  if (dupGrupos.length > 0) {
    errosDuplicatas.push({ entidade: 'Grupos de estudo', lista: dupGrupos });
  }

  // B. Duplicatas em Eventos (por título normalizado)
  const dupEventos = encontrarDuplicatas(
    eventos,
    (e) => normalizarTexto(e.titulo),
    (e) => `[ID ${e.id}] "${e.titulo}"`
  );
  if (dupEventos.length > 0) {
    errosDuplicatas.push({ entidade: 'Eventos e palestras', lista: dupEventos });
  }

  // C. Duplicatas em Avisos (por título normalizado)
  const dupAvisos = encontrarDuplicatas(
    avisos,
    (a) => normalizarTexto(a.titulo),
    (a) => `[ID ${a.id}] "${a.titulo}"`
  );
  if (dupAvisos.length > 0) {
    errosDuplicatas.push({ entidade: 'Avisos do mural', lista: dupAvisos });
  }

  // C2. Duplicatas em Dúvidas dos alunos (por título normalizado)
  const dupDuvidas = encontrarDuplicatas(
    duvidas,
    (d) => normalizarTexto(d.titulo),
    (d) => `[ID ${d.id}] "${d.titulo}"`
  );
  if (dupDuvidas.length > 0) {
    errosDuplicatas.push({ entidade: 'Dúvidas dos alunos', lista: dupDuvidas });
  }

  // D. Duplicatas em Perguntas do FAQ (por pergunta normalizada)
  const dupFaq = encontrarDuplicatas(
    faqItens,
    (f) => normalizarTexto(f.pergunta),
    (f) => `[ID ${f.id} - ${f.categoria}] "${f.pergunta}"`
  );
  if (dupFaq.length > 0) {
    errosDuplicatas.push({ entidade: 'Perguntas do FAQ', lista: dupFaq });
  }

  // E. Duplicatas em Serviços (por nome normalizado)
  const dupServicos = encontrarDuplicatas(
    servicos,
    (s) => normalizarTexto(s.nome),
    (s) => `[ID ${s.id}] "${s.nome}"`
  );
  if (dupServicos.length > 0) {
    errosDuplicatas.push({ entidade: 'Serviços do campus', lista: dupServicos });
  }

  // F. Categorias do FAQ que diferem apenas por caixa ou acento
  const categoriasUnicas = Array.from(new Set(faqItens.map((f) => f.categoria.trim())));
  const mapaCategoriasAcento = new Map();
  const dupCategorias = [];

  for (const cat of categoriasUnicas) {
    const chave = normalizarSemAcento(cat);
    if (mapaCategoriasAcento.has(chave)) {
      dupCategorias.push({
        chave,
        itemOriginal: mapaCategoriasAcento.get(chave),
        itemDuplicado: cat,
      });
    } else {
      mapaCategoriasAcento.set(chave, cat);
    }
  }

  if (dupCategorias.length > 0) {
    errosDuplicatas.push({
      entidade: 'Categorias do FAQ com variação de caixa/acento',
      lista: dupCategorias,
    });
  }

  // 3. Resultado final da checagem
  if (errosDuplicatas.length > 0) {
    console.error('❌ FORAM ENCONTRADAS DUPLICATAS NA BASE DE DADOS:\n');
    for (const erro of errosDuplicatas) {
      console.error(`🚨 ${erro.entidade}:`);
      for (const item of erro.lista) {
        console.error(`   - Original:  ${item.itemOriginal}`);
        console.error(`     Duplicado: ${item.itemDuplicado}`);
      }
      console.error('');
    }
    console.error('⚠️ Auditoria finalizada com erro devido a duplicatas encontradas.');
    process.exit(1);
  }

  console.log('✅ AUDITORIA CONCLUÍDA: Nenhuma duplicata encontrada!');
  console.log('✅ Todas as entidades estão consistentes e padronizadas.');
  process.exit(0);
}

main()
  .catch((err) => {
    console.error('❌ Erro inesperado ao executar seed:check:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
