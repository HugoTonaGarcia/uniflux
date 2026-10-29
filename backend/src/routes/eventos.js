import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

// Todas as rotas de eventos exigem autenticação
router.use(authMiddleware);

const eventoSchema = z.object({
  titulo: z
    .string({ required_error: 'O título do evento é obrigatório.' })
    .trim()
    .min(3, 'O título deve ter no mínimo 3 caracteres.')
    .max(100, 'O título deve ter no máximo 100 caracteres.'),
  descricao: z
    .string({ required_error: 'A descrição do evento é obrigatória.' })
    .trim()
    .min(5, 'A descrição deve ter no mínimo 5 caracteres.')
    .max(1000, 'A descrição deve ter no máximo 1000 caracteres.'),
  data_hora: z
    .string({ required_error: 'A data e hora são obrigatórias.' })
    .refine(
      (val) => {
        const d = new Date(val);
        return !isNaN(d.getTime()) && d > new Date();
      },
      { message: 'A data e hora do evento devem estar no futuro.' }
    ),
  local: z
    .string({ required_error: 'O local do evento é obrigatório.' })
    .trim()
    .min(2, 'O local deve ter no mínimo 2 caracteres.')
    .max(100, 'O local deve ter no máximo 100 caracteres.'),
  curso_id: z
    .preprocess(
      (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
      z.number().int().positive().nullable().optional()
    ),
  grupo_id: z
    .preprocess(
      (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
      z.number().int().positive().nullable().optional()
    ),
});

// GET /api/eventos - Listar eventos (próximos primeiro, filtros por curso, grupo ou "só os meus")
router.get('/', async (req, res) => {
  try {
    const { busca, curso_id, grupo_id, apenas_meus, historico, ordem } = req.query;

    const where = {};

    if (req.user.papel !== 'admin') {
      where.oculto = false;
    }

    // Por padrão exibe eventos futuros (ou todos caso histórico seja solicitado)
    if (historico !== 'true') {
      where.data_hora = {
        gte: new Date(),
      };
    }

    if (busca && typeof busca === 'string' && busca.trim()) {
      const termo = busca.trim();
      where.OR = [
        { titulo: { contains: termo, mode: 'insensitive' } },
        { descricao: { contains: termo, mode: 'insensitive' } },
        { local: { contains: termo, mode: 'insensitive' } },
      ];
    }

    if (curso_id && !isNaN(Number(curso_id))) {
      where.curso_id = Number(curso_id);
    }

    if (grupo_id && !isNaN(Number(grupo_id))) {
      where.grupo_id = Number(grupo_id);
    }

    if (apenas_meus === 'true') {
      where.OR = [
        { criador_id: req.user.id },
        {
          presencas: {
            some: {
              usuario_id: req.user.id,
            },
          },
        },
      ];
    }

    // Critérios de ordenação: data (próximos primeiro, padrão), recentes, confirmados
    let orderBy;
    if (ordem === 'recentes') {
      orderBy = [{ criado_em: 'desc' }, { id: 'desc' }];
    } else if (ordem === 'confirmados') {
      orderBy = [{ presencas: { _count: 'desc' } }, { data_hora: 'asc' }];
    } else {
      // Padrão: 'data'
      orderBy = [{ data_hora: 'asc' }, { id: 'asc' }];
    }

    const eventos = await prisma.evento.findMany({
      where,
      include: {
        curso: {
          select: { id: true, nome: true },
        },
        grupo: {
          select: { id: true, nome: true },
        },
        criador: {
          select: { id: true, nome: true, avatar: true },
        },
        presencas: {
          where: { usuario_id: req.user.id },
          select: { usuario_id: true },
        },
        _count: {
          select: {
            presencas: true,
            comentarios: req.user.papel === 'admin' ? true : { where: { oculto: false } },
          },
        },
      },
      orderBy,
    });

    const formatados = eventos.map((ev) => {
      const is_confirmado = ev.presencas.length > 0;
      const is_criador = ev.criador_id === req.user.id;
      const pode_apagar = is_criador || req.user.papel === 'admin';
      const { presencas, _count, ...dadosEvento } = ev;

      return {
        ...dadosEvento,
        total_confirmados: _count.presencas,
        total_comentarios: _count.comentarios,
        is_confirmado,
        is_criador,
        pode_apagar,
      };
    });

    if (ordem === 'confirmados') {
      formatados.sort(
        (a, b) =>
          b.total_confirmados - a.total_confirmados ||
          new Date(a.data_hora) - new Date(b.data_hora)
      );
    }

    res.json(formatados);
  } catch (error) {
    console.error('Erro ao listar eventos:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar eventos.' });
  }
});

// GET /api/eventos/:id - Detalhes do evento com confirmados
router.get('/:id', async (req, res) => {
  try {
    const eventoId = Number(req.params.id);
    if (isNaN(eventoId)) {
      return res.status(400).json({ mensagem: 'Identificador de evento inválido.' });
    }

    const evento = await prisma.evento.findUnique({
      where: { id: eventoId },
      include: {
        curso: {
          select: { id: true, nome: true },
        },
        grupo: {
          select: { id: true, nome: true, disciplina: true },
        },
        criador: {
          select: { id: true, nome: true, papel: true, avatar: true },
        },
        presencas: {
          include: {
            usuario: {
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
        },
        _count: {
          select: {
            presencas: true,
            comentarios: req.user.papel === 'admin' ? true : { where: { oculto: false } },
          },
        },
      },
    });

    if (!evento) {
      return res.status(404).json({ mensagem: 'Evento não encontrado.' });
    }

    if (evento.oculto && req.user.papel !== 'admin') {
      return res.status(404).json({ mensagem: 'Evento indisponível no momento.' });
    }

    const is_confirmado = evento.presencas.some((p) => p.usuario_id === req.user.id);
    const is_criador = evento.criador_id === req.user.id;
    const pode_apagar = is_criador || req.user.papel === 'admin';

    const confirmados = evento.presencas.map((p) => p.usuario);

    res.json({
      id: evento.id,
      titulo: evento.titulo,
      descricao: evento.descricao,
      data_hora: evento.data_hora,
      local: evento.local,
      curso_id: evento.curso_id,
      curso: evento.curso,
      grupo_id: evento.grupo_id,
      grupo: evento.grupo,
      criador_id: evento.criador_id,
      criador: evento.criador,
      oculto: evento.oculto,
      criado_em: evento.criado_em,
      total_confirmados: evento._count.presencas,
      total_comentarios: evento._count.comentarios,
      confirmados,
      is_confirmado,
      is_criador,
      pode_apagar,
    });
  } catch (error) {
    console.error('Erro ao buscar detalhes do evento:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar evento.' });
  }
});

// POST /api/eventos - Criar novo evento
router.post('/', async (req, res) => {
  try {
    const validacao = eventoSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((i) => i.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const dados = validacao.data;

    // Regra: se escolher um grupo, só membros do grupo podem criar
    if (dados.grupo_id) {
      const grupo = await prisma.grupo.findUnique({
        where: { id: dados.grupo_id },
      });

      if (!grupo) {
        return res.status(404).json({ mensagem: 'Grupo informado não foi encontrado.' });
      }

      const ehMembro = await prisma.grupoMembro.findUnique({
        where: {
          grupo_id_usuario_id: {
            grupo_id: dados.grupo_id,
            usuario_id: req.user.id,
          },
        },
      });

      if (!ehMembro && req.user.papel !== 'admin') {
        return res.status(403).json({
          mensagem: 'Apenas membros deste grupo podem criar encontros vinculados a ele.',
        });
      }

      // Se curso_id não foi informado, herda do grupo
      if (!dados.curso_id) {
        dados.curso_id = grupo.curso_id;
      }
    }

    // Criar o evento e registrar presença do criador automaticamente
    const novoEvento = await prisma.$transaction(async (tx) => {
      const evento = await tx.evento.create({
        data: {
          titulo: dados.titulo,
          descricao: dados.descricao,
          data_hora: new Date(dados.data_hora),
          local: dados.local,
          curso_id: dados.curso_id || null,
          grupo_id: dados.grupo_id || null,
          criador_id: req.user.id,
        },
        include: {
          curso: { select: { id: true, nome: true } },
          grupo: { select: { id: true, nome: true } },
          criador: { select: { id: true, nome: true, avatar: true } },
        },
      });

      // Confirma presença do criador
      await tx.eventoPresenca.create({
        data: {
          evento_id: evento.id,
          usuario_id: req.user.id,
        },
      });

      return evento;
    });

    res.status(201).json({
      ...novoEvento,
      total_confirmados: 1,
      is_confirmado: true,
      is_criador: true,
      pode_apagar: true,
      mensagem: 'Evento publicado com sucesso!',
    });
  } catch (error) {
    console.error('Erro ao criar evento:', error);
    res.status(500).json({ mensagem: 'Erro interno ao publicar evento.' });
  }
});

// POST /api/eventos/:id/presenca - Confirmar / Cancelar presença (Alternar)
router.post('/:id/presenca', async (req, res) => {
  try {
    const eventoId = Number(req.params.id);
    if (isNaN(eventoId)) {
      return res.status(400).json({ mensagem: 'Identificador de evento inválido.' });
    }

    const evento = await prisma.evento.findUnique({
      where: { id: eventoId },
    });

    if (!evento || (evento.oculto && req.user.papel !== 'admin')) {
      return res.status(404).json({ mensagem: 'Evento não encontrado.' });
    }

    const presencaExistente = await prisma.eventoPresenca.findUnique({
      where: {
        evento_id_usuario_id: {
          evento_id: eventoId,
          usuario_id: req.user.id,
        },
      },
    });

    let is_confirmado = false;
    if (presencaExistente) {
      await prisma.eventoPresenca.delete({
        where: {
          evento_id_usuario_id: {
            evento_id: eventoId,
            usuario_id: req.user.id,
          },
        },
      });
      is_confirmado = false;
    } else {
      await prisma.eventoPresenca.create({
        data: {
          evento_id: eventoId,
          usuario_id: req.user.id,
        },
      });
      is_confirmado = true;
    }

    const totalConfirmados = await prisma.eventoPresenca.count({
      where: { evento_id: eventoId },
    });

    res.json({
      sucesso: true,
      is_confirmado,
      total_confirmados: totalConfirmados,
      mensagem: is_confirmado
        ? 'Presença confirmada no evento!'
        : 'Presença cancelada com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao alterar presença:', error);
    res.status(500).json({ mensagem: 'Erro interno ao atualizar presença no evento.' });
  }
});

// DELETE /api/eventos/:id - Apagar evento (Criador ou Admin)
router.delete('/:id', async (req, res) => {
  try {
    const eventoId = Number(req.params.id);
    if (isNaN(eventoId)) {
      return res.status(400).json({ mensagem: 'Identificador de evento inválido.' });
    }

    const evento = await prisma.evento.findUnique({
      where: { id: eventoId },
    });

    if (!evento) {
      return res.status(404).json({ mensagem: 'Evento não encontrado.' });
    }

    // Regra: apaga o evento o criador ou o admin
    if (evento.criador_id !== req.user.id && req.user.papel !== 'admin') {
      return res.status(403).json({
        mensagem: 'Apenas o criador do evento ou um administrador pode apagá-lo.',
      });
    }

    await prisma.evento.delete({
      where: { id: eventoId },
    });

    res.json({
      sucesso: true,
      mensagem: 'Evento excluído com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao excluir evento:', error);
    res.status(500).json({ mensagem: 'Erro interno ao remover evento.' });
  }
});

export default router;
