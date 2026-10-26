import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authMiddleware, optionalAuth } from '../middlewares/auth.js';

const router = Router();

const grupoSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(3, 'O nome deve ter no mínimo 3 caracteres')
    .max(100, 'O nome deve ter no máximo 100 caracteres'),
  descricao: z
    .string()
    .trim()
    .min(5, 'A descrição deve ter no mínimo 5 caracteres')
    .max(500, 'A descrição deve ter no máximo 500 caracteres'),
  disciplina: z
    .string()
    .trim()
    .min(2, 'A disciplina deve ter no mínimo 2 caracteres')
    .max(80, 'A disciplina deve ter no máximo 80 caracteres'),
  curso_id: z.coerce.number().int().positive('Selecione um curso válido'),
  semestre: z
    .preprocess((val) => (val === '' || val === null || val === undefined ? null : Number(val)), z.number().int().min(1).max(10).nullable().optional()),
});

// GET /api/grupos - Listar grupos com busca e filtros
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { busca, curso_id, semestre, apenas_meus } = req.query;

    const where = {};

    // Moderação: apenas admin pode ver itens ocultos
    if (req.user?.papel !== 'admin') {
      where.oculto = false;
    }

    // Busca textual em nome, disciplina ou descrição
    if (busca && typeof busca === 'string' && busca.trim()) {
      const termo = busca.trim();
      where.OR = [
        { nome: { contains: termo, mode: 'insensitive' } },
        { disciplina: { contains: termo, mode: 'insensitive' } },
        { descricao: { contains: termo, mode: 'insensitive' } },
      ];
    }

    // Filtro por curso
    if (curso_id && !isNaN(Number(curso_id))) {
      where.curso_id = Number(curso_id);
    }

    // Filtro por semestre
    if (semestre && !isNaN(Number(semestre))) {
      where.semestre = Number(semestre);
    }

    // Filtro para listar apenas grupos do usuário autenticado
    if (apenas_meus === 'true') {
      if (!req.user) {
        return res.status(401).json({ mensagem: 'Faça login para filtrar apenas seus grupos.' });
      }
      where.membros = {
        some: {
          usuario_id: req.user.id,
        },
      };
    }

    const grupos = await prisma.grupo.findMany({
      where,
      include: {
        curso: {
          select: { id: true, nome: true },
        },
        criador: {
          select: { id: true, nome: true },
        },
        _count: {
          select: { membros: true },
        },
        ...(req.user
          ? {
              membros: {
                where: { usuario_id: req.user.id },
                select: { usuario_id: true },
              },
            }
          : {}),
      },
      orderBy: {
        criado_em: 'desc',
      },
    });

    const formatados = grupos.map((g) => {
      const is_membro = req.user ? (g.membros?.length ?? 0) > 0 : false;
      const is_criador = req.user ? g.criador_id === req.user.id : false;
      const { membros, _count, ...dadosGrupo } = g;

      return {
        ...dadosGrupo,
        total_membros: _count.membros,
        is_membro,
        is_criador,
      };
    });

    res.json(formatados);
  } catch (error) {
    console.error('Erro ao listar grupos:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar grupos de estudo.' });
  }
});

// POST /api/grupos - Criar novo grupo
router.post('/', authMiddleware, async (req, res) => {
  try {
    const validacao = grupoSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.errors.map((e) => e.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const dados = validacao.data;

    const cursoExiste = await prisma.curso.findUnique({
      where: { id: dados.curso_id },
    });

    if (!cursoExiste) {
      return res.status(400).json({ mensagem: 'O curso informado não foi encontrado.' });
    }

    // Cria o grupo e insere automaticamente o criador como membro em transação
    const grupoCriado = await prisma.$transaction(async (tx) => {
      const novo = await tx.grupo.create({
        data: {
          nome: dados.nome,
          descricao: dados.descricao,
          disciplina: dados.disciplina,
          curso_id: dados.curso_id,
          semestre: dados.semestre ?? null,
          criador_id: req.user.id,
        },
        include: {
          curso: { select: { id: true, nome: true } },
          criador: { select: { id: true, nome: true } },
        },
      });

      await tx.grupoMembro.create({
        data: {
          grupo_id: novo.id,
          usuario_id: req.user.id,
        },
      });

      return novo;
    });

    res.status(201).json({
      ...grupoCriado,
      total_membros: 1,
      is_membro: true,
      is_criador: true,
      mensagem: 'Grupo de estudo criado com sucesso!',
    });
  } catch (error) {
    console.error('Erro ao criar grupo:', error);
    res.status(500).json({ mensagem: 'Erro interno ao cadastrar grupo de estudo.' });
  }
});

// GET /api/grupos/:id - Detalhes do grupo e lista de membros
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const grupoId = Number(req.params.id);
    if (isNaN(grupoId)) {
      return res.status(400).json({ mensagem: 'Identificador de grupo inválido.' });
    }

    const grupo = await prisma.grupo.findUnique({
      where: { id: grupoId },
      include: {
        curso: { select: { id: true, nome: true } },
        criador: {
          select: { id: true, nome: true, email: true, papel: true },
        },
        membros: {
          include: {
            usuario: {
              select: {
                id: true,
                nome: true,
                semestre: true,
                papel: true,
                foto_oculta: true,
                foto_atualizada_em: true,
                curso: { select: { id: true, nome: true } },
              },
            },
          },
          orderBy: { entrou_em: 'asc' },
        },
        _count: {
          select: {
            membros: true,
            recursos: true,
            eventos: true,
            comentarios: true,
          },
        },
      },
    });

    if (!grupo) {
      return res.status(404).json({ mensagem: 'Grupo de estudo não encontrado.' });
    }

    if (grupo.oculto && req.user?.papel !== 'admin') {
      return res.status(404).json({ mensagem: 'Grupo de estudo não disponível.' });
    }

    const is_membro = req.user
      ? grupo.membros.some((m) => m.usuario_id === req.user.id)
      : false;
    const is_criador = req.user ? grupo.criador_id === req.user.id : false;

    res.json({
      id: grupo.id,
      nome: grupo.nome,
      descricao: grupo.descricao,
      disciplina: grupo.disciplina,
      curso_id: grupo.curso_id,
      curso: grupo.curso,
      semestre: grupo.semestre,
      criador_id: grupo.criador_id,
      criador: grupo.criador,
      criado_em: grupo.criado_em,
      oculto: grupo.oculto,
      total_membros: grupo._count.membros,
      total_recursos: grupo._count.recursos,
      total_eventos: grupo._count.eventos,
      total_comentarios: grupo._count.comentarios,
      is_membro,
      is_criador,
      membros: grupo.membros.map((m) => ({
        usuario_id: m.usuario_id,
        nome: m.usuario.nome,
        curso: m.usuario.curso.nome,
        semestre: m.usuario.semestre,
        papel: m.usuario.papel,
        entrou_em: m.entrou_em,
        is_criador: m.usuario_id === grupo.criador_id,
      })),
    });
  } catch (error) {
    console.error('Erro ao buscar detalhes do grupo:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar detalhes do grupo.' });
  }
});

// POST /api/grupos/:id/entrar - Entrar no grupo (Idempotente)
router.post('/:id/entrar', authMiddleware, async (req, res) => {
  try {
    const grupoId = Number(req.params.id);
    if (isNaN(grupoId)) {
      return res.status(400).json({ mensagem: 'Identificador de grupo inválido.' });
    }

    const grupo = await prisma.grupo.findUnique({
      where: { id: grupoId },
    });

    if (!grupo || (grupo.oculto && req.user.papel !== 'admin')) {
      return res.status(404).json({ mensagem: 'Grupo não encontrado.' });
    }

    // Ação idempotente via upsert
    await prisma.grupoMembro.upsert({
      where: {
        grupo_id_usuario_id: {
          grupo_id: grupoId,
          usuario_id: req.user.id,
        },
      },
      update: {},
      create: {
        grupo_id: grupoId,
        usuario_id: req.user.id,
      },
    });

    const totalMembros = await prisma.grupoMembro.count({
      where: { grupo_id: grupoId },
    });

    res.json({
      sucesso: true,
      mensagem: 'Você agora faz parte deste grupo de estudos!',
      is_membro: true,
      total_membros: totalMembros,
    });
  } catch (error) {
    console.error('Erro ao entrar no grupo:', error);
    res.status(500).json({ mensagem: 'Erro interno ao entrar no grupo.' });
  }
});

// POST /api/grupos/:id/sair - Sair do grupo (Idempotente)
router.post('/:id/sair', authMiddleware, async (req, res) => {
  try {
    const grupoId = Number(req.params.id);
    if (isNaN(grupoId)) {
      return res.status(400).json({ mensagem: 'Identificador de grupo inválido.' });
    }

    const grupo = await prisma.grupo.findUnique({
      where: { id: grupoId },
    });

    if (!grupo) {
      return res.status(404).json({ mensagem: 'Grupo não encontrado.' });
    }

    // Ação idempotente via deleteMany
    await prisma.grupoMembro.deleteMany({
      where: {
        grupo_id: grupoId,
        usuario_id: req.user.id,
      },
    });

    const totalMembros = await prisma.grupoMembro.count({
      where: { grupo_id: grupoId },
    });

    res.json({
      sucesso: true,
      mensagem: 'Você saiu deste grupo de estudos.',
      is_membro: false,
      total_membros: totalMembros,
    });
  } catch (error) {
    console.error('Erro ao sair do grupo:', error);
    res.status(500).json({ mensagem: 'Erro interno ao sair do grupo.' });
  }
});

// DELETE /api/grupos/:id - Excluir grupo (Criador ou Admin)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const grupoId = Number(req.params.id);
    if (isNaN(grupoId)) {
      return res.status(400).json({ mensagem: 'Identificador de grupo inválido.' });
    }

    const grupo = await prisma.grupo.findUnique({
      where: { id: grupoId },
    });

    if (!grupo) {
      return res.status(404).json({ mensagem: 'Grupo não encontrado.' });
    }

    // Apenas criador ou admin podem deletar
    if (grupo.criador_id !== req.user.id && req.user.papel !== 'admin') {
      return res.status(403).json({
        mensagem: 'Apenas o criador do grupo ou um administrador pode excluí-lo.',
      });
    }

    await prisma.grupo.delete({
      where: { id: grupoId },
    });

    res.json({
      sucesso: true,
      mensagem: 'Grupo de estudo excluído com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao excluir grupo:', error);
    res.status(500).json({ mensagem: 'Erro interno ao excluir grupo de estudo.' });
  }
});

export default router;
