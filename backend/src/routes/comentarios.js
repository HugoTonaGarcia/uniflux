import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

// Todas as rotas de comentários exigem login
router.use(authMiddleware);

const comentarioSchema = z
  .object({
    texto: z
      .string({ required_error: 'O texto do comentário é obrigatório.' })
      .trim()
      .min(1, 'O comentário não pode ficar em branco.')
      .max(500, 'O comentário deve ter no máximo 500 caracteres.'),
    grupo_id: z
      .preprocess(
        (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
        z.number().int().positive().nullable().optional()
      ),
    evento_id: z
      .preprocess(
        (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
        z.number().int().positive().nullable().optional()
      ),
    comentario_pai_id: z
      .preprocess(
        (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
        z.number().int().positive().nullable().optional()
      ),
  })
  .refine(
    (data) => (data.grupo_id && !data.evento_id) || (!data.grupo_id && data.evento_id),
    {
      message: 'O comentário deve ser vinculado a um grupo OU a um evento.',
    }
  )
  .superRefine(async (data, ctx) => {
    if (data.comentario_pai_id) {
      const pai = await prisma.comentario.findUnique({
        where: { id: data.comentario_pai_id },
      });

      if (!pai) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'O comentário ao qual você está respondendo não foi encontrado.',
          path: ['comentario_pai_id'],
        });
        return;
      }

      if (pai.oculto) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Não é possível responder a um comentário oculto.',
          path: ['comentario_pai_id'],
        });
        return;
      }

      if (data.grupo_id && pai.grupo_id !== data.grupo_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'O comentário pai não pertence a este grupo.',
          path: ['comentario_pai_id'],
        });
        return;
      }

      if (data.evento_id && pai.evento_id !== data.evento_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'O comentário pai não pertence a este evento.',
          path: ['comentario_pai_id'],
        });
        return;
      }
    }
  });

// GET /api/comentarios - Listar comentários de um grupo ou evento
// Comentários principais mais recentes primeiro; respostas em ordem cronológica (mais antigas primeiro)
router.get('/', async (req, res) => {
  try {
    const { grupo_id, evento_id } = req.query;

    const grupoIdNum = grupo_id ? Number(grupo_id) : null;
    const eventoIdNum = evento_id ? Number(evento_id) : null;

    if (!grupoIdNum && !eventoIdNum) {
      return res.status(400).json({
        mensagem: 'Informe grupo_id ou evento_id para consultar os comentários.',
      });
    }

    const where = {
      comentario_pai_id: null, // Apenas comentários principais na raiz
    };
    if (req.user.papel !== 'admin') {
      where.oculto = false;
    }

    if (grupoIdNum) {
      where.grupo_id = grupoIdNum;
    } else if (eventoIdNum) {
      where.evento_id = eventoIdNum;
    }

    const comentarios = await prisma.comentario.findMany({
      where,
      include: {
        autor: {
          select: {
            id: true,
            nome: true,
            papel: true,
            semestre: true,
            curso: { select: { id: true, nome: true } },
          },
        },
        respostas: {
          where: req.user.papel !== 'admin' ? { oculto: false } : {},
          include: {
            autor: {
              select: {
                id: true,
                nome: true,
                papel: true,
                semestre: true,
                curso: { select: { id: true, nome: true } },
              },
            },
          },
          orderBy: {
            criado_em: 'asc', // Respostas em ordem cronológica (mais antigas primeiro)
          },
        },
      },
      orderBy: {
        criado_em: 'desc', // Mais recentes primeiro nos principais
      },
    });

    const formatados = comentarios.map((c) => ({
      id: c.id,
      texto: c.texto,
      grupo_id: c.grupo_id,
      evento_id: c.evento_id,
      comentario_pai_id: null,
      criado_em: c.criado_em,
      oculto: c.oculto,
      autor: c.autor,
      pode_apagar: c.autor_id === req.user.id || req.user.papel === 'admin',
      respostas: (c.respostas || []).map((r) => ({
        id: r.id,
        texto: r.texto,
        grupo_id: r.grupo_id,
        evento_id: r.evento_id,
        comentario_pai_id: r.comentario_pai_id,
        criado_em: r.criado_em,
        oculto: r.oculto,
        autor: r.autor,
        pode_apagar: r.autor_id === req.user.id || req.user.papel === 'admin',
      })),
    }));

    res.json(formatados);
  } catch (error) {
    console.error('Erro ao listar comentários:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar comentários.' });
  }
});

// POST /api/comentarios - Criar comentário ou resposta
router.post('/', async (req, res) => {
  try {
    const validacao = await comentarioSchema.safeParseAsync(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((i) => i.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const { texto, grupo_id, evento_id, comentario_pai_id } = validacao.data;

    if (grupo_id) {
      const grupo = await prisma.grupo.findUnique({
        where: { id: grupo_id },
      });
      if (!grupo || (grupo.oculto && req.user.papel !== 'admin')) {
        return res.status(404).json({ mensagem: 'Grupo não encontrado.' });
      }
    }

    if (evento_id) {
      const evento = await prisma.evento.findUnique({
        where: { id: evento_id },
      });
      if (!evento || (evento.oculto && req.user.papel !== 'admin')) {
        return res.status(404).json({ mensagem: 'Evento não encontrado.' });
      }
    }

    // Regra de nível único: se o comentário alvo já for uma resposta, liga ao comentário principal
    let finalComentarioPaiId = null;
    if (comentario_pai_id) {
      const pai = await prisma.comentario.findUnique({
        where: { id: comentario_pai_id },
      });
      if (pai) {
        finalComentarioPaiId = pai.comentario_pai_id ? pai.comentario_pai_id : pai.id;
      }
    }

    const novo = await prisma.comentario.create({
      data: {
        texto,
        grupo_id: grupo_id || null,
        evento_id: evento_id || null,
        comentario_pai_id: finalComentarioPaiId,
        autor_id: req.user.id,
      },
      include: {
        autor: {
          select: {
            id: true,
            nome: true,
            papel: true,
            semestre: true,
            curso: { select: { id: true, nome: true } },
          },
        },
      },
    });

    res.status(201).json({
      id: novo.id,
      texto: novo.texto,
      grupo_id: novo.grupo_id,
      evento_id: novo.evento_id,
      comentario_pai_id: novo.comentario_pai_id,
      criado_em: novo.criado_em,
      oculto: novo.oculto,
      autor: novo.autor,
      pode_apagar: true,
      respostas: [],
      mensagem: novo.comentario_pai_id
        ? 'Resposta publicada com sucesso!'
        : 'Comentário publicado com sucesso!',
    });
  } catch (error) {
    console.error('Erro ao postar comentário:', error);
    res.status(500).json({ mensagem: 'Erro interno ao publicar comentário.' });
  }
});

// DELETE /api/comentarios/:id - Apagar comentário ou resposta (Autor ou Admin)
router.delete('/:id', async (req, res) => {
  try {
    const comentarioId = Number(req.params.id);
    if (isNaN(comentarioId)) {
      return res.status(400).json({ mensagem: 'Identificador de comentário inválido.' });
    }

    const comentario = await prisma.comentario.findUnique({
      where: { id: comentarioId },
    });

    if (!comentario) {
      return res.status(404).json({ mensagem: 'Comentário não encontrado.' });
    }

    // Regra: apaga o autor ou o admin
    if (comentario.autor_id !== req.user.id && req.user.papel !== 'admin') {
      return res.status(403).json({
        mensagem: 'Apenas o autor do comentário ou um administrador pode apagá-lo.',
      });
    }

    await prisma.comentario.delete({
      where: { id: comentarioId },
    });

    res.json({
      sucesso: true,
      id: comentarioId,
      comentario_pai_id: comentario.comentario_pai_id,
      mensagem: comentario.comentario_pai_id
        ? 'Resposta removida com sucesso.'
        : 'Comentário removido com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao excluir comentário:', error);
    res.status(500).json({ mensagem: 'Erro interno ao remover comentário.' });
  }
});

export default router;

