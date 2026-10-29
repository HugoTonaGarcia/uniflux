import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

// Todas as rotas de grupos exigem autenticação obrigatória
router.use(authMiddleware);

const grupoSchema = z.object({
  nome: z
    .string({ required_error: 'O nome do grupo é obrigatório.' })
    .trim()
    .min(3, 'O nome deve ter no mínimo 3 caracteres.')
    .max(100, 'O nome deve ter no máximo 100 caracteres.'),
  descricao: z
    .string({ required_error: 'A descrição do grupo é obrigatória.' })
    .trim()
    .min(5, 'A descrição deve ter no mínimo 5 caracteres.')
    .max(500, 'A descrição deve ter no máximo 500 caracteres.'),
  disciplina: z
    .string({ required_error: 'A disciplina é obrigatória.' })
    .trim()
    .min(2, 'A disciplina deve ter no mínimo 2 caracteres.')
    .max(80, 'A disciplina deve ter no máximo 80 caracteres.'),
  curso_id: z.coerce.number().int().positive('Selecione um curso válido.'),
  semestre: z
    .preprocess(
      (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
      z.number().int().min(1).max(10).nullable().optional()
    ),
});

const recursoSchema = z.object({
  titulo: z
    .string({ required_error: 'O título do recurso é obrigatório.' })
    .trim()
    .min(2, 'O título deve ter no mínimo 2 caracteres.')
    .max(100, 'O título deve ter no máximo 100 caracteres.'),
  url: z
    .string({ required_error: 'A URL do recurso é obrigatória.' })
    .trim()
    .url('Informe um endereço de link válido.')
    .refine((val) => val.startsWith('http://') || val.startsWith('https://'), {
      message: 'O link deve começar obrigatoriamente com http:// ou https://',
    }),
  descricao: z
    .string()
    .trim()
    .max(300, 'A descrição deve ter no máximo 300 caracteres.')
    .optional()
    .nullable(),
});

// GET /api/grupos - Listar grupos com busca e filtros
router.get('/', async (req, res) => {
  try {
    const { busca, curso_id, semestre, apenas_meus } = req.query;

    const where = {};

    // Moderação: apenas admin pode ver itens ocultos
    if (req.user.papel !== 'admin') {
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
          select: { id: true, nome: true, avatar: true, papel: true },
        },
        _count: {
          select: {
            membros: true,
            recursos: req.user.papel === 'admin' ? true : { where: { oculto: false } },
            eventos: req.user.papel === 'admin' ? true : { where: { oculto: false } },
          },
        },
        membros: {
          where: { usuario_id: req.user.id },
          select: { usuario_id: true },
        },
      },
      orderBy: {
        criado_em: 'desc',
      },
    });

    const formatados = grupos.map((g) => {
      const is_membro = (g.membros?.length ?? 0) > 0;
      const is_criador = g.criador_id === req.user.id;
      const { membros, _count, ...dadosGrupo } = g;

      return {
        ...dadosGrupo,
        total_membros: _count.membros,
        total_recursos: _count.recursos,
        total_eventos: _count.eventos,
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
router.post('/', async (req, res) => {
  try {
    const validacao = grupoSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((e) => e.message);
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
          criador: { select: { id: true, nome: true, avatar: true } },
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
router.get('/:id', async (req, res) => {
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
          select: { id: true, nome: true, email: true, papel: true, avatar: true },
        },
        membros: {
          include: {
            usuario: {
              select: {
                id: true,
                nome: true,
                semestre: true,
                papel: true,
                avatar: true,
                curso: { select: { id: true, nome: true } },
              },
            },
          },
          orderBy: { entrou_em: 'asc' },
        },
        _count: {
          select: {
            membros: true,
            recursos: req.user.papel === 'admin' ? true : { where: { oculto: false } },
            eventos: req.user.papel === 'admin' ? true : { where: { oculto: false } },
            comentarios: req.user.papel === 'admin' ? true : { where: { oculto: false } },
          },
        },
      },
    });

    if (!grupo) {
      return res.status(404).json({ mensagem: 'Grupo de estudo não encontrado.' });
    }

    if (grupo.oculto && req.user.papel !== 'admin') {
      return res.status(404).json({ mensagem: 'Grupo de estudo não disponível.' });
    }

    const is_membro = grupo.membros.some((m) => m.usuario_id === req.user.id);
    const is_criador = grupo.criador_id === req.user.id;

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
        avatar: m.usuario.avatar,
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
router.post('/:id/entrar', async (req, res) => {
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
router.post('/:id/sair', async (req, res) => {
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
router.delete('/:id', async (req, res) => {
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

// ==========================================
// RECURSOS DO GRUPO (ETAPA 3 - REQUISITO A)
// ==========================================

// GET /api/grupos/:id/recursos - Listar recursos do grupo
router.get('/:id/recursos', async (req, res) => {
  try {
    const grupoId = Number(req.params.id);
    if (isNaN(grupoId)) {
      return res.status(400).json({ mensagem: 'Identificador de grupo inválido.' });
    }

    const grupo = await prisma.grupo.findUnique({
      where: { id: grupoId },
    });

    if (!grupo || (grupo.oculto && req.user.papel !== 'admin')) {
      return res.status(404).json({ mensagem: 'Grupo de estudos não encontrado.' });
    }

    const where = { grupo_id: grupoId };
    if (req.user.papel !== 'admin') {
      where.oculto = false;
    }

    const recursos = await prisma.recurso.findMany({
      where,
      include: {
        autor: {
          select: {
            id: true,
            nome: true,
            semestre: true,
            avatar: true,
            papel: true,
            curso: { select: { id: true, nome: true } },
          },
        },
      },
      orderBy: {
        criado_em: 'desc',
      },
    });

    const formatados = recursos.map((rec) => {
      const pode_apagar =
        rec.autor_id === req.user.id ||
        grupo.criador_id === req.user.id ||
        req.user.papel === 'admin';

      return {
        id: rec.id,
        titulo: rec.titulo,
        url: rec.url,
        descricao: rec.descricao,
        criado_em: rec.criado_em,
        autor: rec.autor,
        pode_apagar,
      };
    });

    res.json(formatados);
  } catch (error) {
    console.error('Erro ao listar recursos:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar recursos do grupo.' });
  }
});

// POST /api/grupos/:id/recursos - Adicionar recurso ao grupo
// Regra: Só membros do grupo adicionam; URL só aceita http:// ou https://
router.post('/:id/recursos', async (req, res) => {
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

    // Regra: só membros do grupo (ou admin) adicionam
    const membro = await prisma.grupoMembro.findUnique({
      where: {
        grupo_id_usuario_id: {
          grupo_id: grupoId,
          usuario_id: req.user.id,
        },
      },
    });

    if (!membro && req.user.papel !== 'admin') {
      return res.status(403).json({
        mensagem: 'Apenas membros do grupo de estudos podem compartilhar recursos.',
      });
    }

    const validacao = recursoSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((i) => i.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const { titulo, url, descricao } = validacao.data;

    const novoRecurso = await prisma.recurso.create({
      data: {
        grupo_id: grupoId,
        autor_id: req.user.id,
        titulo,
        url,
        descricao: descricao || null,
      },
      include: {
        autor: {
          select: {
            id: true,
            nome: true,
            semestre: true,
            avatar: true,
            papel: true,
            curso: { select: { id: true, nome: true } },
          },
        },
      },
    });

    res.status(201).json({
      id: novoRecurso.id,
      titulo: novoRecurso.titulo,
      url: novoRecurso.url,
      descricao: novoRecurso.descricao,
      criado_em: novoRecurso.criado_em,
      autor: novoRecurso.autor,
      pode_apagar: true,
      mensagem: 'Recurso adicionado com sucesso!',
    });
  } catch (error) {
    console.error('Erro ao adicionar recurso:', error);
    res.status(500).json({ mensagem: 'Erro interno ao salvar recurso do grupo.' });
  }
});

// DELETE /api/grupos/:id/recursos/:recursoId - Remover recurso
// Regra: Remove o autor, o criador do grupo ou o admin
router.delete('/:id/recursos/:recursoId', async (req, res) => {
  try {
    const grupoId = Number(req.params.id);
    const recursoId = Number(req.params.recursoId);

    if (isNaN(grupoId) || isNaN(recursoId)) {
      return res.status(400).json({ mensagem: 'Identificadores inválidos.' });
    }

    const grupo = await prisma.grupo.findUnique({
      where: { id: grupoId },
    });

    if (!grupo) {
      return res.status(404).json({ mensagem: 'Grupo não encontrado.' });
    }

    const recurso = await prisma.recurso.findUnique({
      where: { id: recursoId },
    });

    if (!recurso || recurso.grupo_id !== grupoId) {
      return res.status(404).json({ mensagem: 'Recurso não encontrado neste grupo.' });
    }

    // Regra: remove o autor, o criador do grupo ou o admin
    const podeRemover =
      recurso.autor_id === req.user.id ||
      grupo.criador_id === req.user.id ||
      req.user.papel === 'admin';

    if (!podeRemover) {
      return res.status(403).json({
        mensagem: 'Você não tem permissão para remover este recurso.',
      });
    }

    await prisma.recurso.delete({
      where: { id: recursoId },
    });

    res.json({
      sucesso: true,
      mensagem: 'Recurso removido com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao excluir recurso:', error);
    res.status(500).json({ mensagem: 'Erro interno ao excluir recurso.' });
  }
});

// ==========================================
// ENCONTROS / EVENTOS DO GRUPO (ETAPA 3 - REQUISITO C)
// ==========================================

// GET /api/grupos/:id/eventos - Listar eventos vinculados a este grupo (aba Encontros)
router.get('/:id/eventos', async (req, res) => {
  try {
    const grupoId = Number(req.params.id);
    if (isNaN(grupoId)) {
      return res.status(400).json({ mensagem: 'Identificador de grupo inválido.' });
    }

    const eventos = await prisma.evento.findMany({
      where: {
        grupo_id: grupoId,
        ...(req.user.papel !== 'admin' ? { oculto: false } : {}),
      },
      include: {
        criador: { select: { id: true, nome: true } },
        presencas: {
          where: { usuario_id: req.user.id },
          select: { usuario_id: true },
        },
        _count: { select: { presencas: true, comentarios: true } },
      },
      orderBy: {
        data_hora: 'asc',
      },
    });

    const formatados = eventos.map((ev) => ({
      id: ev.id,
      titulo: ev.titulo,
      descricao: ev.descricao,
      data_hora: ev.data_hora,
      local: ev.local,
      criador: ev.criador,
      total_confirmados: ev._count.presencas,
      total_comentarios: ev._count.comentarios,
      is_confirmado: ev.presencas.length > 0,
      is_criador: ev.criador_id === req.user.id,
    }));

    res.json(formatados);
  } catch (error) {
    console.error('Erro ao listar encontros do grupo:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar encontros do grupo.' });
  }
});

export default router;
