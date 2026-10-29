import { Router } from 'express';
import { prisma } from '../prisma.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

// Todas as rotas de sugestões exigem autenticação
router.use(authMiddleware);

// GET /api/sugestoes - Dados reais para a Home logada (Grupos e Eventos personalizados)
router.get('/', async (req, res) => {
  try {
    const usuario = req.user;
    const agora = new Date();

    // 1. Grupos sugeridos:
    // Mesmo curso do aluno, com semestre igual ao dele ou em branco (null),
    // que ele ainda não tenha entrado, ordenados por número de membros.
    const gruposSugeridos = await prisma.grupo.findMany({
      where: {
        curso_id: usuario.curso_id,
        oculto: false,
        OR: [{ semestre: usuario.semestre }, { semestre: null }],
        membros: {
          none: {
            usuario_id: usuario.id,
          },
        },
      },
      include: {
        curso: { select: { id: true, nome: true } },
        criador: { select: { id: true, nome: true, avatar: true } },
        _count: { select: { membros: true } },
      },
      orderBy: [{ membros: { _count: 'desc' } }, { criado_em: 'desc' }],
      take: 6,
    });

    // 2. Meus grupos (onde o usuário já participa)
    const meusGrupos = await prisma.grupo.findMany({
      where: {
        oculto: false,
        membros: {
          some: {
            usuario_id: usuario.id,
          },
        },
      },
      include: {
        curso: { select: { id: true, nome: true } },
        _count: { select: { membros: true } },
      },
      orderBy: {
        criado_em: 'desc',
      },
      take: 6,
    });

    // 3. Eventos para você (Etapa 3 - Requisito D):
    // Mesmo curso do aluno (ou geral sem curso), futuros, que ele ainda não confirmou presença.
    // Se o evento estiver atrelado a um grupo, o grupo deve ter o mesmo semestre do aluno ou em branco.
    const eventosParaVoce = await prisma.evento.findMany({
      where: {
        oculto: false,
        data_hora: { gte: agora },
        presencas: {
          none: {
            usuario_id: usuario.id,
          },
        },
        OR: [
          { curso_id: usuario.curso_id },
          { curso_id: null },
        ],
        AND: [
          {
            OR: [
              { grupo_id: null },
              { grupo: { semestre: null } },
              { grupo: { semestre: usuario.semestre } },
            ],
          },
        ],
      },
      include: {
        curso: { select: { id: true, nome: true } },
        grupo: { select: { id: true, nome: true } },
        _count: { select: { presencas: true, comentarios: true } },
      },
      orderBy: { data_hora: 'asc' },
      take: 4,
    });

    // 4. Meus próximos eventos (Etapa 3 - Requisito D):
    // Eventos futuros confirmados pelo usuário ou criados por ele
    const meusProximosEventos = await prisma.evento.findMany({
      where: {
        oculto: false,
        data_hora: { gte: agora },
        OR: [
          { criador_id: usuario.id },
          {
            presencas: {
              some: {
                usuario_id: usuario.id,
              },
            },
          },
        ],
      },
      include: {
        curso: { select: { id: true, nome: true } },
        grupo: { select: { id: true, nome: true } },
        _count: { select: { presencas: true, comentarios: true } },
      },
      orderBy: { data_hora: 'asc' },
      take: 4,
    });

    // 5. Últimos avisos (Etapa 4 - Requisito A):
    // 3 mais recentes do aluno (seu curso e termo, ou sem termo definido)
    const ultimosAvisos = await prisma.aviso.findMany({
      where: {
        curso_id: usuario.curso_id,
        oculto: false,
        OR: [{ semestre: usuario.semestre }, { semestre: null }],
      },
      include: {
        curso: { select: { id: true, nome: true } },
        autor: { select: { id: true, nome: true, avatar: true, papel: true } },
      },
      orderBy: { criado_em: 'desc' },
      take: 3,
    });

    res.json({
      curso: usuario.curso?.nome,
      semestre: usuario.semestre,
      calouro_zerado: usuario.semestre === 1 && meusGrupos.length === 0,
      total_grupos_participando: meusGrupos.length,
      grupos_sugeridos: gruposSugeridos.map((g) => ({
        id: g.id,
        nome: g.nome,
        descricao: g.descricao,
        disciplina: g.disciplina,
        curso: g.curso,
        semestre: g.semestre,
        criador: g.criador,
        total_membros: g._count.membros,
        is_membro: false,
      })),
      meus_grupos: meusGrupos.map((g) => ({
        id: g.id,
        nome: g.nome,
        disciplina: g.disciplina,
        curso: g.curso,
        semestre: g.semestre,
        total_membros: g._count.membros,
        is_membro: true,
      })),
      eventos_para_voce: eventosParaVoce.map((ev) => ({
        id: ev.id,
        titulo: ev.titulo,
        descricao: ev.descricao,
        data_hora: ev.data_hora,
        local: ev.local,
        curso: ev.curso,
        grupo: ev.grupo,
        total_confirmados: ev._count.presencas,
        total_comentarios: ev._count.comentarios,
        is_confirmado: false,
      })),
      meus_proximos_eventos: meusProximosEventos.map((ev) => ({
        id: ev.id,
        titulo: ev.titulo,
        descricao: ev.descricao,
        data_hora: ev.data_hora,
        local: ev.local,
        curso: ev.curso,
        grupo: ev.grupo,
        total_confirmados: ev._count.presencas,
        total_comentarios: ev._count.comentarios,
        is_confirmado: true,
      })),
      ultimos_avisos: ultimosAvisos.map((av) => ({
        id: av.id,
        titulo: av.titulo,
        texto: av.texto,
        semestre: av.semestre,
        criado_em: av.criado_em,
        curso: av.curso,
        autor: av.autor,
      })),
    });
  } catch (error) {
    console.error('Erro ao gerar sugestões personalizadas:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar dados da página inicial.' });
  }
});

export default router;
