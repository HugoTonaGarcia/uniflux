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
    duvida_id: z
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
    (data) => {
      const alvos = [data.grupo_id, data.evento_id, data.duvida_id].filter(Boolean);
      return alvos.length === 1;
    },
    {
      message: 'Cada comentário deve pertencer a exatamente um alvo (grupo, evento ou dúvida).',
    }
  );

/**
 * Calcula a profundidade de um comentário na árvore hierárquica.
 * O nó raiz possui nível 1.
 */
async function calcularNivelHierarquia(comentarioId) {
  let nivel = 1;
  let atualId = comentarioId;

  while (atualId) {
    const atual = await prisma.comentario.findUnique({
      where: { id: atualId },
      select: { id: true, comentario_pai_id: true },
    });
    if (!atual || !atual.comentario_pai_id) {
      break;
    }
    nivel += 1;
    atualId = atual.comentario_pai_id;
  }

  return nivel;
}

// GET /api/comentarios - Listar comentários de um grupo, evento ou dúvida em formato de árvore
// Uma única consulta no banco de dados e montagem de árvore recursiva em memória
router.get('/', async (req, res) => {
  try {
    const { grupo_id, evento_id, duvida_id } = req.query;

    const grupoIdNum = grupo_id ? Number(grupo_id) : null;
    const eventoIdNum = evento_id ? Number(evento_id) : null;
    const duvidaIdNum = duvida_id ? Number(duvida_id) : null;

    const alvos = [grupoIdNum, eventoIdNum, duvidaIdNum].filter(Boolean);
    if (alvos.length !== 1) {
      return res.status(400).json({
        mensagem: 'Informe exatamente um alvo (grupo_id, evento_id ou duvida_id) para consultar os comentários.',
      });
    }

    const where = {};
    if (grupoIdNum) {
      where.grupo_id = grupoIdNum;
    } else if (eventoIdNum) {
      where.evento_id = eventoIdNum;
    } else if (duvidaIdNum) {
      where.duvida_id = duvidaIdNum;
    }

    // 1. ÚNICA CONSULTA AO BANCO: busca todos os comentários do alvo
    let todos;
    try {
      todos = await prisma.comentario.findMany({
        where,
        include: {
          autor: {
            select: {
              id: true,
              nome: true,
              papel: true,
              semestre: true,
              avatar: true,
              curso: { select: { id: true, nome: true } },
            },
          },
          votos_uteis: {
            select: {
              usuario_id: true,
            },
          },
        },
        orderBy: {
          criado_em: 'asc',
        },
      });
    } catch (errConsulta) {
      // Fallback caso a migração ainda não tenha sido aplicada no banco
      todos = await prisma.comentario.findMany({
        where,
        include: {
          autor: {
            select: {
              id: true,
              nome: true,
              papel: true,
              semestre: true,
              avatar: true,
              curso: { select: { id: true, nome: true } },
            },
          },
        },
        orderBy: {
          criado_em: 'asc',
        },
      });
    }

    // 2. Filtro de visibilidade para alunos (Admin ou Professor ocultando comentário em dúvida oculta ele e todas as respostas abaixo)
    const ehAdmin = req.user.papel === 'admin';
    const ehProfessor = req.user.papel === 'professor';
    const podeVerOcultos = ehAdmin || (ehProfessor && Boolean(duvidaIdNum));
    const idsOcultos = new Set();

    // Como os comentários estão ordenados por criado_em 'asc', qualquer pai precede o filho
    for (const c of todos) {
      if (c.oculto || (c.comentario_pai_id && idsOcultos.has(c.comentario_pai_id))) {
        idsOcultos.add(c.id);
      }
    }

    const comentariosVisiveis = podeVerOcultos
      ? todos
      : todos.filter((c) => !idsOcultos.has(c.id));

    // 3. Mapeamento e formatação de nós
    const mapaNos = new Map();
    for (const c of comentariosVisiveis) {
      const estaRemovido = !!c.removido;
      const uteis = Array.isArray(c.votos_uteis) ? c.votos_uteis.length : 0;
      const votei = Array.isArray(c.votos_uteis)
        ? c.votos_uteis.some((v) => v.usuario_id === req.user.id)
        : false;

      mapaNos.set(c.id, {
        id: c.id,
        texto: estaRemovido ? '' : c.texto,
        removido: estaRemovido,
        oculto: c.oculto,
        grupo_id: c.grupo_id,
        evento_id: c.evento_id,
        duvida_id: c.duvida_id,
        comentario_pai_id: c.comentario_pai_id,
        criado_em: c.criado_em,
        autor: estaRemovido ? null : c.autor,
        pode_apagar: !estaRemovido && (c.autor_id === req.user.id || ehAdmin),
        pode_ocultar: !estaRemovido && (ehAdmin || (ehProfessor && Boolean(c.duvida_id))),
        uteis,
        votei,
        respostas: [],
        total_respostas: 0,
      });
    }

    // 4. Montagem da árvore
    const arvore = [];
    for (const c of comentariosVisiveis) {
      const no = mapaNos.get(c.id);
      if (c.comentario_pai_id && mapaNos.has(c.comentario_pai_id)) {
        const pai = mapaNos.get(c.comentario_pai_id);
        pai.respostas.push(no);
      } else {
        arvore.push(no);
      }
    }

    // 5. Função recursiva para calcular total de respostas descendentes por nó
    function calcularRespostasDescendentes(no) {
      let count = 0;
      for (const filho of no.respostas) {
        count += 1 + calcularRespostasDescendentes(filho);
      }
      no.total_respostas = count;
      return count;
    }

    // 6. Ordenação:
    // - Comentários principais (raiz): mais recentes primeiro
    // - Respostas: mais antigas primeiro (já preservado por criado_em asc)
    arvore.sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em));

    for (const raiz of arvore) {
      calcularRespostasDescendentes(raiz);
    }

    res.json(arvore);
  } catch (error) {
    console.error('Erro ao listar comentários:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar comentários.' });
  }
});

// POST /api/comentarios - Criar comentário ou resposta em qualquer nível (até 8 níveis)
router.post('/', async (req, res) => {
  try {
    const validacao = comentarioSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((i) => i.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    let { texto, grupo_id, evento_id, duvida_id, comentario_pai_id } = validacao.data;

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

    if (duvida_id) {
      const duvida = await prisma.duvida.findUnique({
        where: { id: duvida_id },
      });
      if (!duvida || (duvida.oculto && req.user.papel !== 'admin')) {
        return res.status(404).json({ mensagem: 'Dúvida não encontrada.' });
      }
    }

    let finalComentarioPaiId = null;

    if (comentario_pai_id) {
      const pai = await prisma.comentario.findUnique({
        where: { id: comentario_pai_id },
        include: { autor: { select: { nome: true } } },
      });

      if (!pai) {
        return res.status(404).json({
          mensagem: 'O comentário ao qual você está respondendo não foi encontrado.',
        });
      }

      if (pai.oculto) {
        return res.status(400).json({
          mensagem: 'Não é possível responder a um comentário oculto.',
        });
      }

      if (pai.removido) {
        return res.status(400).json({
          mensagem: 'Não é possível responder a um comentário removido.',
        });
      }

      if (grupo_id && pai.grupo_id !== grupo_id) {
        return res.status(400).json({
          mensagem: 'O comentário pai não pertence a este grupo.',
        });
      }

      if (evento_id && pai.evento_id !== evento_id) {
        return res.status(400).json({
          mensagem: 'O comentário pai não pertence a este evento.',
        });
      }

      if (duvida_id && pai.duvida_id !== duvida_id) {
        return res.status(400).json({
          mensagem: 'O comentário pai não pertence a esta dúvida.',
        });
      }

      // Regra de profundidade máxima: 8 níveis
      const nivelPai = await calcularNivelHierarquia(pai.id);

      if (nivelPai >= 8) {
        // Se excederia 8 níveis, liga ao mesmo pai do comentário respondido (mesmo nível)
        finalComentarioPaiId = pai.comentario_pai_id;
        const mencao = `@${pai.autor?.nome || 'aluno'}`;
        if (!texto.startsWith(mencao)) {
          texto = `${mencao} ${texto}`.trim();
          if (texto.length > 500) {
            texto = texto.slice(0, 500);
          }
        }
      } else {
        finalComentarioPaiId = pai.id;
      }
    }

    const novo = await prisma.comentario.create({
      data: {
        texto,
        grupo_id: grupo_id || null,
        evento_id: evento_id || null,
        duvida_id: duvida_id || null,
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
            avatar: true,
            curso: { select: { id: true, nome: true } },
          },
        },
      },
    });

    const ehAdmin = req.user.papel === 'admin';
    const ehProfessor = req.user.papel === 'professor';

    res.status(201).json({
      id: novo.id,
      texto: novo.texto,
      grupo_id: novo.grupo_id,
      evento_id: novo.evento_id,
      duvida_id: novo.duvida_id,
      comentario_pai_id: novo.comentario_pai_id,
      criado_em: novo.criado_em,
      oculto: novo.oculto,
      removido: false,
      autor: novo.autor,
      pode_apagar: true,
      pode_ocultar: ehAdmin || (ehProfessor && Boolean(novo.duvida_id)),
      uteis: 0,
      votei: false,
      respostas: [],
      total_respostas: 0,
      mensagem: novo.comentario_pai_id
        ? 'Resposta publicada com sucesso!'
        : 'Comentário publicado com sucesso!',
    });
  } catch (error) {
    console.error('Erro ao postar comentário:', error);
    res.status(500).json({ mensagem: 'Erro interno ao publicar comentário.' });
  }
});

// DELETE /api/comentarios/:id - Apagar comentário ou resposta
// Regra: se não tem respostas filhas, apaga de verdade; se tem, marca removido=true e limpa texto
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

    // Apenas o autor ou o admin pode apagar
    if (comentario.autor_id !== req.user.id && req.user.papel !== 'admin') {
      return res.status(403).json({
        mensagem: 'Apenas o autor do comentário ou um administrador pode apagá-lo.',
      });
    }

    // Verifica se possui respostas filhas
    const totalRespostas = await prisma.comentario.count({
      where: { comentario_pai_id: comentarioId },
    });

    // Se este comentário era a melhor resposta de alguma dúvida, desmarca
    if (comentario.duvida_id) {
      await prisma.duvida.updateMany({
        where: { id: comentario.duvida_id, melhor_resposta_id: comentarioId },
        data: { melhor_resposta_id: null },
      });
    }

    if (totalRespostas === 0) {
      // Sem respostas: exclusão física real do banco
      await prisma.comentario.delete({
        where: { id: comentarioId },
      });

      return res.json({
        sucesso: true,
        id: comentarioId,
        comentario_pai_id: comentario.comentario_pai_id,
        removido: false,
        apagado: true,
        mensagem: 'Comentário apagado com sucesso.',
      });
    } else {
      // Com respostas: marcação lógica removido=true e esvaziamento do texto
      await prisma.comentario.update({
        where: { id: comentarioId },
        data: {
          removido: true,
          texto: '',
        },
      });

      return res.json({
        sucesso: true,
        id: comentarioId,
        comentario_pai_id: comentario.comentario_pai_id,
        removido: true,
        apagado: false,
        mensagem: 'Comentário marcado como removido.',
      });
    }
  } catch (error) {
    console.error('Erro ao excluir comentário:', error);
    res.status(500).json({ mensagem: 'Erro interno ao remover comentário.' });
  }
});

// POST /api/comentarios/:id/util - Alternar voto de "Útil" (toggle)
router.post('/:id/util', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ mensagem: 'ID de comentário inválido.' });
    }

    const comentario = await prisma.comentario.findUnique({
      where: { id },
    });

    if (!comentario) {
      return res.status(404).json({ mensagem: 'Comentário não encontrado.' });
    }

    if (comentario.removido) {
      return res.status(400).json({ mensagem: 'Não é possível votar em comentários removidos.' });
    }

    if (comentario.oculto && req.user.papel !== 'admin') {
      return res.status(400).json({ mensagem: 'Não é possível votar em comentários ocultos.' });
    }

    if (comentario.autor_id === req.user.id) {
      return res.status(400).json({ mensagem: 'Você não pode votar como útil no seu próprio comentário.' });
    }

    const votoExistente = await prisma.votoUtil.findUnique({
      where: {
        comentario_id_usuario_id: {
          comentario_id: id,
          usuario_id: req.user.id,
        },
      },
    });

    let votei = false;
    if (votoExistente) {
      await prisma.votoUtil.delete({
        where: {
          comentario_id_usuario_id: {
            comentario_id: id,
            usuario_id: req.user.id,
          },
        },
      });
      votei = false;
    } else {
      await prisma.votoUtil.create({
        data: {
          comentario_id: id,
          usuario_id: req.user.id,
        },
      });
      votei = true;
    }

    const uteis = await prisma.votoUtil.count({
      where: { comentario_id: id },
    });

    return res.json({ uteis, votei });
  } catch (error) {
    console.error('Erro ao alternar voto útil:', error);
    res.status(500).json({ mensagem: 'Erro interno ao processar voto útil.' });
  }
});

// PATCH /api/comentarios/:id/ocultar - Ocultar/reexibir comentário (admin em qualquer alvo, professor apenas dentro das dúvidas)
router.patch('/:id/ocultar', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ mensagem: 'ID de comentário inválido.' });
    }

    const comentario = await prisma.comentario.findUnique({
      where: { id },
    });

    if (!comentario) {
      return res.status(404).json({ mensagem: 'Comentário não encontrado.' });
    }

    const ehAdmin = req.user.papel === 'admin';
    const ehProfessor = req.user.papel === 'professor';

    if (!ehAdmin && !(ehProfessor && comentario.duvida_id)) {
      return res.status(403).json({
        mensagem: 'Você não tem permissão para ocultar este comentário.',
      });
    }

    const oculto = typeof req.body?.oculto === 'boolean' ? req.body.oculto : !comentario.oculto;

    // Busca recursiva de todos os descendentes do comentário
    const todosIds = [id];
    const fila = [id];
    while (fila.length > 0) {
      const atualId = fila.shift();
      const filhos = await prisma.comentario.findMany({
        where: { comentario_pai_id: atualId },
        select: { id: true },
      });
      for (const f of filhos) {
        todosIds.push(f.id);
        fila.push(f.id);
      }
    }

    await prisma.comentario.updateMany({
      where: { id: { in: todosIds } },
      data: { oculto },
    });

    // Se algum dos comentários ocultados era a melhor resposta da dúvida, limpa melhor_resposta_id
    if (oculto && comentario.duvida_id) {
      await prisma.duvida.updateMany({
        where: {
          id: comentario.duvida_id,
          melhor_resposta_id: { in: todosIds },
        },
        data: { melhor_resposta_id: null },
      });
    }

    return res.json({
      id,
      oculto,
      ids_afetados: todosIds,
      mensagem: oculto
        ? 'Comentário e suas respostas foram ocultados com sucesso.'
        : 'Comentário e suas respostas foram reexibidos com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao ocultar comentário:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao alterar visibilidade do comentário.' });
  }
});

export default router;
