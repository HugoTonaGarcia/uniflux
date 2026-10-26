import { Router } from 'express';
import { prisma } from '../prisma.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

// GET /api/sugestoes - Sugestões automáticas baseadas em curso e semestre do aluno
router.get('/', authMiddleware, async (req, res) => {
  try {
    const usuario = req.user;

    // 1. Grupos sugeridos:
    // Mesmo curso do aluno, com semestre igual ao dele ou em branco (null),
    // que ele ainda não tenha entrado, ordenados por número de membros.
    const gruposSugeridos = await prisma.grupo.findMany({
      where: {
        curso_id: usuario.curso_id,
        oculto: false,
        OR: [
          { semestre: usuario.semestre },
          { semestre: null },
        ],
        membros: {
          none: {
            usuario_id: usuario.id,
          },
        },
      },
      include: {
        curso: { select: { id: true, nome: true } },
        criador: { select: { id: true, nome: true } },
        _count: { select: { membros: true } },
      },
      orderBy: [
        { membros: { _count: 'desc' } },
        { criado_em: 'desc' },
      ],
      take: 6,
    });

    // 2. Grupos em que o usuário já participa (para visualização rápida no Início)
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
      take: 4,
    });

    // 3. Eventos futuros sugeridos do mesmo curso (se houver)
    const eventosSugeridos = await prisma.evento.findMany({
      where: {
        curso_id: usuario.curso_id,
        oculto: false,
        data_hora: { gte: new Date() },
        presencas: {
          none: {
            usuario_id: usuario.id,
          },
        },
      },
      include: {
        _count: { select: { presencas: true } },
      },
      orderBy: { data_hora: 'asc' },
      take: 4,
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
      eventos_sugeridos: eventosSugeridos.map((e) => ({
        id: e.id,
        titulo: e.titulo,
        descricao: e.descricao,
        data_hora: e.data_hora,
        local: e.local,
        total_confirmados: e._count.presencas,
      })),
    });
  } catch (error) {
    console.error('Erro ao gerar sugestões automáticas:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar sugestões.' });
  }
});

export default router;
