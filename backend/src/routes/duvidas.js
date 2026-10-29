import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

// Todas as rotas de dúvidas exigem autenticação
router.use(authMiddleware);

const criarDuvidaSchema = z.object({
  titulo: z
    .string({ required_error: 'O título da dúvida é obrigatório.' })
    .trim()
    .min(3, 'O título deve ter no mínimo 3 caracteres.')
    .max(120, 'O título deve ter no máximo 120 caracteres.'),
  texto: z
    .string({ required_error: 'Os detalhes da dúvida são obrigatórios.' })
    .trim()
    .min(5, 'Os detalhes devem ter no mínimo 5 caracteres.')
    .max(1000, 'Os detalhes devem ter no máximo 1000 caracteres.'),
  curso_id: z.coerce.number({ required_error: 'O curso é obrigatório.' }).int().positive('Selecione um curso válido.'),
  semestre: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().int().min(1, 'O termo deve ser entre 1 e 10.').max(10, 'O termo deve ser entre 1 e 10.').nullable().optional()
  ),
});

const melhorRespostaSchema = z.object({
  comentario_id: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().int().positive().nullable().optional()
  ),
});

/**
 * Conta a quantidade de respostas visíveis (não ocultas e não removidas, e cujos ancestrais não estão ocultos)
 */
function contarRespostasVisiveis(comentarios) {
  if (!Array.isArray(comentarios) || comentarios.length === 0) return 0;
  const ordenados = [...comentarios].sort((a, b) => new Date(a.criado_em) - new Date(b.criado_em));
  const idsOcultos = new Set();

  for (const c of ordenados) {
    if (c.oculto || (c.comentario_pai_id && idsOcultos.has(c.comentario_pai_id))) {
      idsOcultos.add(c.id);
    }
  }

  let count = 0;
  for (const c of ordenados) {
    if (!idsOcultos.has(c.id) && !c.removido) {
      count += 1;
    }
  }
  return count;
}

/**
 * Verifica se a melhor resposta ainda é válida e visível
 */
function melhorRespostaEhVisivel(melhorRespostaId, comentarios) {
  if (!melhorRespostaId || !Array.isArray(comentarios)) return false;
  const ordenados = [...comentarios].sort((a, b) => new Date(a.criado_em) - new Date(b.criado_em));
  const idsOcultos = new Set();

  for (const c of ordenados) {
    if (c.oculto || (c.comentario_pai_id && idsOcultos.has(c.comentario_pai_id))) {
      idsOcultos.add(c.id);
    }
  }

  const alvo = ordenados.find((c) => c.id === melhorRespostaId);
  if (!alvo || alvo.removido || idsOcultos.has(alvo.id)) return false;
  return true;
}

// GET /api/duvidas - Listar dúvidas com busca, filtros (curso, estado) e ordenação (recentes, uteis)
router.get('/', async (req, res) => {
  try {
    const { busca, curso_id, estado, ordem } = req.query;

    const where = {
      oculto: false, // Dúvidas ocultas nunca aparecem na listagem pública (apenas na moderação do admin)
    };

    if (busca && typeof busca === 'string' && busca.trim()) {
      const termo = busca.trim();
      where.OR = [
        { titulo: { contains: termo, mode: 'insensitive' } },
        { texto: { contains: termo, mode: 'insensitive' } },
      ];
    }

    if (curso_id && curso_id !== 'todos' && !isNaN(Number(curso_id))) {
      where.curso_id = Number(curso_id);
    }

    const duvidas = await prisma.duvida.findMany({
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
        curso: {
          select: { id: true, nome: true },
        },
        comentarios: {
          select: {
            id: true,
            comentario_pai_id: true,
            oculto: true,
            removido: true,
            criado_em: true,
          },
        },
        votos_uteis: {
          select: {
            usuario_id: true,
          },
        },
      },
      orderBy: {
        criada_em: 'desc',
      },
    });

    let formatadas = duvidas.map((d) => {
      const total_respostas = contarRespostasVisiveis(d.comentarios);
      const melhorVisivel = melhorRespostaEhVisivel(d.melhor_resposta_id, d.comentarios);
      const melhor_resposta_id = melhorVisivel ? d.melhor_resposta_id : null;
      const resolvida = Boolean(melhor_resposta_id);
      const estadoItem = resolvida ? 'Resolvida' : 'Sem resposta';
      const uteis = Array.isArray(d.votos_uteis) ? d.votos_uteis.length : 0;
      const votei = Array.isArray(d.votos_uteis)
        ? d.votos_uteis.some((v) => v.usuario_id === req.user.id)
        : false;

      return {
        id: d.id,
        titulo: d.titulo,
        texto: d.texto,
        curso_id: d.curso_id,
        curso: d.curso,
        semestre: d.semestre,
        criada_em: d.criada_em,
        oculto: d.oculto,
        autor: d.autor,
        melhor_resposta_id,
        resolvida,
        estado: estadoItem,
        total_respostas,
        uteis,
        votei,
        pode_apagar: d.autor_id === req.user.id || req.user.papel === 'admin',
      };
    });

    // Filtro de estado: 'todas' | 'sem_resposta' | 'resolvidas'
    if (estado === 'resolvidas') {
      formatadas = formatadas.filter((d) => d.resolvida);
    } else if (estado === 'sem_resposta') {
      // Estado "Sem resposta" conforme modelo da dúvida (não resolvida / ou sem respostas)
      formatadas = formatadas.filter((d) => !d.resolvida);
    }

    // Ordenação: 'recentes' (padrão) ou 'uteis'
    if (ordem === 'uteis') {
      formatadas.sort(
        (a, b) =>
          b.uteis - a.uteis ||
          new Date(b.criada_em) - new Date(a.criada_em)
      );
    } else {
      formatadas.sort((a, b) => new Date(b.criada_em) - new Date(a.criada_em));
    }

    return res.json(formatadas);
  } catch (error) {
    console.error('Erro ao listar dúvidas:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao consultar dúvidas dos alunos.' });
  }
});

// GET /api/duvidas/:id - Detalhe completo da dúvida
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ mensagem: 'Identificador de dúvida inválido.' });
    }

    const duvida = await prisma.duvida.findUnique({
      where: { id },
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
        curso: {
          select: { id: true, nome: true },
        },
        comentarios: {
          select: {
            id: true,
            comentario_pai_id: true,
            oculto: true,
            removido: true,
            criado_em: true,
          },
        },
        votos_uteis: {
          select: {
            usuario_id: true,
          },
        },
      },
    });

    if (!duvida) {
      return res.status(404).json({ mensagem: 'Dúvida não encontrada.' });
    }

    if (duvida.oculto && req.user.papel !== 'admin') {
      return res.status(404).json({ mensagem: 'Dúvida indisponível no momento.' });
    }

    const total_respostas = contarRespostasVisiveis(duvida.comentarios);
    const melhorVisivel = melhorRespostaEhVisivel(duvida.melhor_resposta_id, duvida.comentarios);
    const melhor_resposta_id = melhorVisivel ? duvida.melhor_resposta_id : null;
    const resolvida = Boolean(melhor_resposta_id);
    const uteis = Array.isArray(duvida.votos_uteis) ? duvida.votos_uteis.length : 0;
    const votei = Array.isArray(duvida.votos_uteis)
      ? duvida.votos_uteis.some((v) => v.usuario_id === req.user.id)
      : false;

    const pode_apagar = duvida.autor_id === req.user.id || req.user.papel === 'admin';
    const pode_marcar_melhor_resposta =
      duvida.autor_id === req.user.id || req.user.papel === 'professor';

    return res.json({
      id: duvida.id,
      titulo: duvida.titulo,
      texto: duvida.texto,
      curso_id: duvida.curso_id,
      curso: duvida.curso,
      semestre: duvida.semestre,
      criada_em: duvida.criada_em,
      oculto: duvida.oculto,
      autor_id: duvida.autor_id,
      autor: duvida.autor,
      melhor_resposta_id,
      resolvida,
      estado: resolvida ? 'Resolvida' : 'Sem resposta',
      total_respostas,
      uteis,
      votei,
      pode_apagar,
      pode_marcar_melhor_resposta,
    });
  } catch (error) {
    console.error('Erro ao buscar detalhe da dúvida:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao consultar dúvida.' });
  }
});

// POST /api/duvidas - Criar nova dúvida ("Fazer uma pergunta")
router.post('/', async (req, res) => {
  try {
    const validacao = criarDuvidaSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((i) => i.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const { titulo, texto, curso_id, semestre } = validacao.data;

    const cursoExiste = await prisma.curso.findUnique({
      where: { id: curso_id },
    });

    if (!cursoExiste) {
      return res.status(400).json({ mensagem: 'Curso selecionado não foi encontrado.' });
    }

    const nova = await prisma.duvida.create({
      data: {
        titulo,
        texto,
        curso_id,
        semestre: semestre ?? null,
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
        curso: {
          select: { id: true, nome: true },
        },
      },
    });

    return res.status(201).json({
      id: nova.id,
      titulo: nova.titulo,
      texto: nova.texto,
      curso_id: nova.curso_id,
      curso: nova.curso,
      semestre: nova.semestre,
      criada_em: nova.criada_em,
      oculto: nova.oculto,
      autor_id: nova.autor_id,
      autor: nova.autor,
      melhor_resposta_id: null,
      resolvida: false,
      estado: 'Sem resposta',
      total_respostas: 0,
      uteis: 0,
      votei: false,
      pode_apagar: true,
      pode_marcar_melhor_resposta: true,
      mensagem: 'Pergunta publicada com sucesso!',
    });
  } catch (error) {
    console.error('Erro ao criar dúvida:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao publicar pergunta.' });
  }
});

// DELETE /api/duvidas/:id - Apagar dúvida (apenas autor ou admin)
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ mensagem: 'Identificador de dúvida inválido.' });
    }

    const duvida = await prisma.duvida.findUnique({
      where: { id },
    });

    if (!duvida) {
      return res.status(404).json({ mensagem: 'Dúvida não encontrada.' });
    }

    if (duvida.autor_id !== req.user.id && req.user.papel !== 'admin') {
      return res.status(403).json({
        mensagem: 'Apenas o autor da dúvida ou um administrador pode apagá-la.',
      });
    }

    await prisma.duvida.delete({
      where: { id },
    });

    return res.json({
      sucesso: true,
      mensagem: 'Dúvida removida com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao excluir dúvida:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao excluir dúvida.' });
  }
});

// POST /api/duvidas/:id/util - Alternar voto "Útil" na dúvida
router.post('/:id/util', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ mensagem: 'Identificador de dúvida inválido.' });
    }

    const duvida = await prisma.duvida.findUnique({
      where: { id },
    });

    if (!duvida) {
      return res.status(404).json({ mensagem: 'Dúvida não encontrada.' });
    }

    if (duvida.oculto && req.user.papel !== 'admin') {
      return res.status(400).json({ mensagem: 'Não é possível votar em uma dúvida oculta.' });
    }

    if (duvida.autor_id === req.user.id) {
      return res.status(400).json({ mensagem: 'Você não pode votar como útil na sua própria pergunta.' });
    }

    const votoExistente = await prisma.votoUtilDuvida.findUnique({
      where: {
        duvida_id_usuario_id: {
          duvida_id: id,
          usuario_id: req.user.id,
        },
      },
    });

    let votei = false;
    if (votoExistente) {
      await prisma.votoUtilDuvida.delete({
        where: {
          duvida_id_usuario_id: {
            duvida_id: id,
            usuario_id: req.user.id,
          },
        },
      });
      votei = false;
    } else {
      await prisma.votoUtilDuvida.create({
        data: {
          duvida_id: id,
          usuario_id: req.user.id,
        },
      });
      votei = true;
    }

    const uteis = await prisma.votoUtilDuvida.count({
      where: { duvida_id: id },
    });

    return res.json({ uteis, votei });
  } catch (error) {
    console.error('Erro ao alternar voto útil na dúvida:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao processar voto útil.' });
  }
});

// PATCH /api/duvidas/:id/melhor-resposta - Marcar ou desmarcar a melhor resposta (autor da dúvida ou professor)
router.patch('/:id/melhor-resposta', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ mensagem: 'Identificador de dúvida inválido.' });
    }

    const validacao = melhorRespostaSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ mensagem: 'Dados inválidos para melhor resposta.' });
    }

    const { comentario_id } = validacao.data;

    const duvida = await prisma.duvida.findUnique({
      where: { id },
    });

    if (!duvida) {
      return res.status(404).json({ mensagem: 'Dúvida não encontrada.' });
    }

    // Regra B1/B2: O autor da dúvida ou um professor marca e desmarca a melhor resposta
    const ehAutor = duvida.autor_id === req.user.id;
    const ehProfessor = req.user.papel === 'professor';

    if (!ehAutor && !ehProfessor) {
      return res.status(403).json({
        mensagem: 'Apenas o autor da dúvida ou um professor pode marcar a melhor resposta.',
      });
    }

    let novoMelhorId = null;

    if (comentario_id) {
      // Se já era a melhor resposta, funciona como toggle e desmarca (ou se enviou diferente, troca)
      if (duvida.melhor_resposta_id === comentario_id) {
        novoMelhorId = null;
      } else {
        const comentario = await prisma.comentario.findUnique({
          where: { id: comentario_id },
        });

        if (!comentario || comentario.duvida_id !== id) {
          return res.status(400).json({
            mensagem: 'O comentário selecionado não pertence a esta dúvida.',
          });
        }

        if (comentario.oculto || comentario.removido) {
          return res.status(400).json({
            mensagem: 'Não é possível selecionar um comentário oculto ou removido como melhor resposta.',
          });
        }

        novoMelhorId = comentario_id;
      }
    } else {
      novoMelhorId = null;
    }

    const atualizada = await prisma.duvida.update({
      where: { id },
      data: {
        melhor_resposta_id: novoMelhorId,
      },
    });

    return res.json({
      id: atualizada.id,
      melhor_resposta_id: atualizada.melhor_resposta_id,
      resolvida: Boolean(atualizada.melhor_resposta_id),
      estado: atualizada.melhor_resposta_id ? 'Resolvida' : 'Sem resposta',
      mensagem: atualizada.melhor_resposta_id
        ? 'Melhor resposta marcada com sucesso! A dúvida agora está resolvida.'
        : 'Marcação de melhor resposta removida.',
    });
  } catch (error) {
    console.error('Erro ao atualizar melhor resposta da dúvida:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao atualizar melhor resposta.' });
  }
});

export default router;

