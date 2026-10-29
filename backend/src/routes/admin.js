import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authMiddleware, requireAdmin, requireProfessorOrAdmin } from '../middlewares/auth.js';

const router = Router();

// Todas as rotas de /api/admin exigem no mínimo autenticação + papel professor ou admin.
// Rotas exclusivas de admin usam requireAdmin individualmente.
router.use(authMiddleware);
router.use(requireProfessorOrAdmin);

// ==========================================
// SCHEMAS DE VALIDAÇÃO ZOD
// ==========================================

const toggleOcultoSchema = z.object({
  oculto: z.boolean({ required_error: 'O campo oculto é obrigatório.' }),
});

const faqSchema = z.object({
  pergunta: z
    .string({ required_error: 'A pergunta é obrigatória.' })
    .trim()
    .min(3, 'A pergunta deve ter no mínimo 3 caracteres.')
    .max(255, 'A pergunta deve ter no máximo 255 caracteres.'),
  resposta: z
    .string({ required_error: 'A resposta é obrigatória.' })
    .trim()
    .min(5, 'A resposta deve ter no mínimo 5 caracteres.')
    .max(2000, 'A resposta deve ter no máximo 2000 caracteres.'),
  categoria: z
    .string({ required_error: 'A categoria é obrigatória.' })
    .trim()
    .min(2, 'A categoria deve ter no mínimo 2 caracteres.')
    .max(100, 'A categoria deve ter no máximo 100 caracteres.'),
  ordem: z.coerce.number().int().min(0, 'A ordem deve ser um número maior ou igual a zero.').default(0),
});

const reordenarSchema = z.object({
  itens: z.array(
    z.object({
      id: z.coerce.number().int().positive(),
      ordem: z.coerce.number().int().min(0),
    })
  ).min(1, 'A lista de reordenação deve conter ao menos um item.'),
});

const servicoSchema = z.object({
  nome: z
    .string({ required_error: 'O nome do serviço é obrigatório.' })
    .trim()
    .min(2, 'O nome deve ter no mínimo 2 caracteres.')
    .max(120, 'O nome deve ter no máximo 120 caracteres.'),
  descricao: z
    .string({ required_error: 'A descrição do serviço é obrigatória.' })
    .trim()
    .min(5, 'A descrição deve ter no mínimo 5 caracteres.')
    .max(500, 'A descrição deve ter no máximo 500 caracteres.'),
  bloco: z
    .string({ required_error: 'O bloco é obrigatório.' })
    .trim()
    .min(1, 'O bloco deve ser informado.')
    .max(80, 'O bloco deve ter no máximo 80 caracteres.'),
  sala: z
    .string()
    .trim()
    .max(120, 'A sala deve ter no máximo 120 caracteres.')
    .optional()
    .default(''),
  horario: z
    .string()
    .trim()
    .max(120, 'O horário deve ter no máximo 120 caracteres.')
    .optional()
    .default(''),
  bloco_mapa: z
    .preprocess(
      (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
      z
        .number({ invalid_type_error: 'O bloco no mapa deve ser um número entre 1 e 24.' })
        .int('O bloco no mapa deve ser um número inteiro.')
        .min(1, 'O bloco no mapa deve ser entre 1 e 24.')
        .max(24, 'O bloco no mapa deve ser entre 1 e 24.')
        .nullable()
    )
    .optional()
    .default(null),
  ordem: z.coerce.number().int().min(0).default(0),
});

const alterarPapelSchema = z.object({
  papel: z.enum(['aluno', 'professor'], {
    errorMap: () => ({ message: 'O papel selecionado deve ser aluno ou professor.' }),
  }),
});

// ==========================================
// 1. MODERAÇÃO DE GRUPOS (SOMENTE ADMIN)
// ==========================================

router.get('/moderacao/grupos', requireAdmin, async (req, res) => {
  try {
    const { busca } = req.query;
    const where = {};

    if (busca && typeof busca === 'string' && busca.trim()) {
      const termo = busca.trim();
      where.OR = [
        { nome: { contains: termo, mode: 'insensitive' } },
        { disciplina: { contains: termo, mode: 'insensitive' } },
        { descricao: { contains: termo, mode: 'insensitive' } },
      ];
    }

    const grupos = await prisma.grupo.findMany({
      where,
      include: {
        curso: { select: { id: true, nome: true } },
        criador: { select: { id: true, nome: true, email: true, avatar: true, papel: true } },
        _count: { select: { membros: true, recursos: true, comentarios: true } },
      },
      orderBy: { criado_em: 'desc' },
    });

    res.json(grupos);
  } catch (error) {
    console.error('Erro ao listar grupos para moderação:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar grupos.' });
  }
});

router.patch('/moderacao/grupos/:id/ocultar', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ mensagem: 'ID inválido.' });

    const validacao = toggleOcultoSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ mensagem: validacao.error.issues[0].message });
    }

    const { oculto } = validacao.data;

    const grupo = await prisma.grupo.update({
      where: { id },
      data: { oculto },
    });

    res.json({
      id: grupo.id,
      oculto: grupo.oculto,
      mensagem: grupo.oculto ? 'Grupo ocultado com sucesso.' : 'Grupo reexibido com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao alterar visibilidade do grupo:', error);
    res.status(500).json({ mensagem: 'Erro ao alterar visibilidade do grupo.' });
  }
});

// ==========================================
// 2. MODERAÇÃO DE RECURSOS (SOMENTE ADMIN)
// ==========================================

router.get('/moderacao/recursos', requireAdmin, async (req, res) => {
  try {
    const { busca } = req.query;
    const where = {};

    if (busca && typeof busca === 'string' && busca.trim()) {
      const termo = busca.trim();
      where.OR = [
        { titulo: { contains: termo, mode: 'insensitive' } },
        { url: { contains: termo, mode: 'insensitive' } },
        { descricao: { contains: termo, mode: 'insensitive' } },
      ];
    }

    const recursos = await prisma.recurso.findMany({
      where,
      include: {
        grupo: { select: { id: true, nome: true } },
        autor: { select: { id: true, nome: true, email: true, avatar: true, papel: true } },
      },
      orderBy: { criado_em: 'desc' },
    });

    res.json(recursos);
  } catch (error) {
    console.error('Erro ao listar recursos para moderação:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar recursos.' });
  }
});

router.patch('/moderacao/recursos/:id/ocultar', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ mensagem: 'ID inválido.' });

    const validacao = toggleOcultoSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ mensagem: validacao.error.issues[0].message });
    }

    const { oculto } = validacao.data;

    const recurso = await prisma.recurso.update({
      where: { id },
      data: { oculto },
    });

    res.json({
      id: recurso.id,
      oculto: recurso.oculto,
      mensagem: recurso.oculto ? 'Recurso ocultado com sucesso.' : 'Recurso reexibido com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao alterar visibilidade do recurso:', error);
    res.status(500).json({ mensagem: 'Erro ao alterar visibilidade do recurso.' });
  }
});

// ==========================================
// 3. MODERAÇÃO DE EVENTOS (SOMENTE ADMIN)
// ==========================================

router.get('/moderacao/eventos', requireAdmin, async (req, res) => {
  try {
    const { busca } = req.query;
    const where = {};

    if (busca && typeof busca === 'string' && busca.trim()) {
      const termo = busca.trim();
      where.OR = [
        { titulo: { contains: termo, mode: 'insensitive' } },
        { descricao: { contains: termo, mode: 'insensitive' } },
        { local: { contains: termo, mode: 'insensitive' } },
      ];
    }

    const eventos = await prisma.evento.findMany({
      where,
      include: {
        curso: { select: { id: true, nome: true } },
        grupo: { select: { id: true, nome: true } },
        criador: { select: { id: true, nome: true, email: true, avatar: true, papel: true } },
        _count: { select: { presencas: true, comentarios: true } },
      },
      orderBy: { data_hora: 'desc' },
    });

    res.json(eventos);
  } catch (error) {
    console.error('Erro ao listar eventos para moderação:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar eventos.' });
  }
});

router.patch('/moderacao/eventos/:id/ocultar', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ mensagem: 'ID inválido.' });

    const validacao = toggleOcultoSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ mensagem: validacao.error.issues[0].message });
    }

    const { oculto } = validacao.data;

    const evento = await prisma.evento.update({
      where: { id },
      data: { oculto },
    });

    res.json({
      id: evento.id,
      oculto: evento.oculto,
      mensagem: evento.oculto ? 'Evento ocultado com sucesso.' : 'Evento reexibido com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao alterar visibilidade do evento:', error);
    res.status(500).json({ mensagem: 'Erro ao alterar visibilidade do evento.' });
  }
});

// ==========================================
// 4. GESTÃO E MODERAÇÃO DE AVISOS (PROFESSOR VÊ AVISOS E GERENCIA OS PRÓPRIOS; ADMIN MODERA TODOS)
// ==========================================

router.get('/moderacao/avisos', async (req, res) => {
  try {
    const { busca } = req.query;
    const where = {};

    // Se for professor, não vê avisos ocultos de terceiros
    if (req.user.papel === 'professor') {
      where.oculto = false;
    }

    if (busca && typeof busca === 'string' && busca.trim()) {
      const termo = busca.trim();
      where.OR = [
        { titulo: { contains: termo, mode: 'insensitive' } },
        { texto: { contains: termo, mode: 'insensitive' } },
      ];
    }

    const avisos = await prisma.aviso.findMany({
      where,
      include: {
        curso: { select: { id: true, nome: true } },
        autor: { select: { id: true, nome: true, email: true, avatar: true, papel: true } },
      },
      orderBy: { criado_em: 'desc' },
    });

    res.json(
      avisos.map((av) => ({
        ...av,
        pode_apagar: av.autor_id === req.user.id || req.user.papel === 'admin',
      }))
    );
  } catch (error) {
    console.error('Erro ao listar avisos no painel:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar avisos.' });
  }
});

router.patch('/moderacao/avisos/:id/ocultar', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ mensagem: 'ID inválido.' });

    const validacao = toggleOcultoSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ mensagem: validacao.error.issues[0].message });
    }

    const { oculto } = validacao.data;

    const aviso = await prisma.aviso.update({
      where: { id },
      data: { oculto },
    });

    res.json({
      id: aviso.id,
      oculto: aviso.oculto,
      mensagem: aviso.oculto ? 'Aviso ocultado com sucesso.' : 'Aviso reexibido com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao alterar visibilidade do aviso:', error);
    res.status(500).json({ mensagem: 'Erro ao alterar visibilidade do aviso.' });
  }
});

// ==========================================
// 5. MODERAÇÃO DE DÚVIDAS (ADMIN MODERA E OCULTA DÚVIDAS; PROFESSOR VISUALIZA PARA RESPONDER E MARCAR MELHOR RESPOSTA)
// ==========================================

router.get('/moderacao/duvidas', async (req, res) => {
  try {
    const { busca } = req.query;
    const where = {};

    // Professor só vê dúvidas visíveis; admin vê todas (inclusive ocultas)
    if (req.user.papel !== 'admin') {
      where.oculto = false;
    }

    if (busca && typeof busca === 'string' && busca.trim()) {
      const termo = busca.trim();
      where.OR = [
        { titulo: { contains: termo, mode: 'insensitive' } },
        { texto: { contains: termo, mode: 'insensitive' } },
      ];
    }

    const duvidas = await prisma.duvida.findMany({
      where,
      include: {
        curso: { select: { id: true, nome: true } },
        autor: { select: { id: true, nome: true, email: true, avatar: true, papel: true } },
        _count: {
          select: {
            comentarios: req.user.papel === 'admin' ? true : { where: { oculto: false, removido: false } },
            votos_uteis: true,
          },
        },
      },
      orderBy: { criada_em: 'desc' },
    });

    res.json(
      duvidas.map((d) => ({
        ...d,
        resolvida: Boolean(d.melhor_resposta_id),
        estado: d.melhor_resposta_id ? 'Resolvida' : 'Sem resposta',
        total_respostas: d._count.comentarios,
        uteis: d._count.votos_uteis,
      }))
    );
  } catch (error) {
    console.error('Erro ao listar dúvidas para moderação:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar dúvidas.' });
  }
});

router.patch('/moderacao/duvidas/:id/ocultar', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ mensagem: 'ID inválido.' });

    const validacao = toggleOcultoSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ mensagem: validacao.error.issues[0].message });
    }

    const { oculto } = validacao.data;

    const duvida = await prisma.duvida.update({
      where: { id },
      data: { oculto },
    });

    res.json({
      id: duvida.id,
      oculto: duvida.oculto,
      mensagem: duvida.oculto ? 'Dúvida ocultada com sucesso.' : 'Dúvida reexibida com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao alterar visibilidade da dúvida:', error);
    res.status(500).json({ mensagem: 'Erro ao alterar visibilidade da dúvida.' });
  }
});

// ==========================================
// 6. MODERAÇÃO DE COMENTÁRIOS
// (ADMIN VÊ TODOS; PROFESSOR SÓ PODE OCULTAR COMENTÁRIOS DENTRO DAS DÚVIDAS)
// ==========================================

router.get('/moderacao/comentarios', requireAdmin, async (req, res) => {
  try {
    const { busca } = req.query;
    const where = {};

    if (busca && typeof busca === 'string' && busca.trim()) {
      where.texto = { contains: busca.trim(), mode: 'insensitive' };
    }

    const comentarios = await prisma.comentario.findMany({
      where,
      include: {
        autor: { select: { id: true, nome: true, email: true, avatar: true, papel: true } },
        grupo: { select: { id: true, nome: true } },
        evento: { select: { id: true, titulo: true } },
        duvida: { select: { id: true, titulo: true } },
        comentario_pai: { select: { id: true, texto: true } },
      },
      orderBy: { criado_em: 'desc' },
    });

    res.json(comentarios);
  } catch (error) {
    console.error('Erro ao listar comentários para moderação:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar comentários.' });
  }
});

router.patch('/moderacao/comentarios/:id/ocultar', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ mensagem: 'ID inválido.' });

    const validacao = toggleOcultoSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ mensagem: validacao.error.issues[0].message });
    }

    const comentario = await prisma.comentario.findUnique({
      where: { id },
    });

    if (!comentario) {
      return res.status(404).json({ mensagem: 'Comentário não encontrado.' });
    }

    // Regra B1: Professor só pode ocultar comentários dentro das dúvidas; grupos e eventos são restritos ao admin
    if (req.user.papel === 'professor' && !comentario.duvida_id) {
      return res.status(403).json({
        mensagem: 'Professores podem ocultar apenas comentários dentro das dúvidas dos alunos.',
      });
    }

    const { oculto } = validacao.data;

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

    res.json({
      id,
      oculto,
      total_afetados: todosIds.length,
      mensagem: oculto
        ? 'Comentário e todas as suas respostas foram ocultados com sucesso.'
        : 'Comentário e suas respostas foram reexibidos com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao alterar visibilidade do comentário:', error);
    res.status(500).json({ mensagem: 'Erro ao alterar visibilidade do comentário.' });
  }
});

// ==========================================
// 7. GESTÃO DO FAQ (CRUD + REORDENAR - PROFESSOR E ADMIN)
// ==========================================

router.get('/faq', async (req, res) => {
  try {
    const { busca, categoria } = req.query;
    const where = {};

    if (categoria && categoria.trim() !== '' && categoria !== 'todas') {
      where.categoria = categoria.trim();
    }

    if (busca && busca.trim() !== '') {
      const termo = busca.trim();
      where.OR = [
        { pergunta: { contains: termo, mode: 'insensitive' } },
        { resposta: { contains: termo, mode: 'insensitive' } },
      ];
    }

    const itens = await prisma.faq.findMany({
      where,
      orderBy: [{ categoria: 'asc' }, { ordem: 'asc' }, { id: 'asc' }],
    });

    const categoriasDistintas = await prisma.faq.findMany({
      distinct: ['categoria'],
      select: { categoria: true },
      orderBy: { categoria: 'asc' },
    });

    res.json({
      itens,
      categorias: categoriasDistintas.map((c) => c.categoria),
    });
  } catch (error) {
    console.error('Erro ao listar FAQ para gestão:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar perguntas do FAQ.' });
  }
});

router.post('/faq', async (req, res) => {
  try {
    const validacao = faqSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((i) => i.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const { pergunta, resposta, categoria, ordem } = validacao.data;

    const novo = await prisma.faq.create({
      data: {
        pergunta,
        resposta,
        categoria,
        ordem,
      },
    });

    res.status(201).json({
      item: novo,
      mensagem: 'Pergunta criada com sucesso no FAQ.',
    });
  } catch (error) {
    console.error('Erro ao criar item no FAQ:', error);
    res.status(500).json({ mensagem: 'Erro ao cadastrar pergunta no FAQ.' });
  }
});

router.put('/faq/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ mensagem: 'ID inválido.' });

    const validacao = faqSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((i) => i.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const { pergunta, resposta, categoria, ordem } = validacao.data;

    const atualizado = await prisma.faq.update({
      where: { id },
      data: {
        pergunta,
        resposta,
        categoria,
        ordem,
      },
    });

    res.json({
      item: atualizado,
      mensagem: 'Pergunta atualizada com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao atualizar item do FAQ:', error);
    res.status(500).json({ mensagem: 'Erro ao salvar alterações da pergunta.' });
  }
});

router.delete('/faq/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ mensagem: 'ID inválido.' });

    await prisma.faq.delete({ where: { id } });

    res.json({ sucesso: true, mensagem: 'Pergunta removida com sucesso do FAQ.' });
  } catch (error) {
    console.error('Erro ao excluir item do FAQ:', error);
    res.status(500).json({ mensagem: 'Erro ao excluir pergunta do FAQ.' });
  }
});

router.patch('/faq/reordenar', async (req, res) => {
  try {
    const validacao = reordenarSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ mensagem: validacao.error.issues[0].message });
    }

    const { itens } = validacao.data;

    // Atualiza as ordens em transação atômica
    await prisma.$transaction(
      itens.map((item) =>
        prisma.faq.update({
          where: { id: item.id },
          data: { ordem: item.ordem },
        })
      )
    );

    res.json({ sucesso: true, mensagem: 'Ordem das perguntas atualizada com sucesso.' });
  } catch (error) {
    console.error('Erro ao reordenar FAQ:', error);
    res.status(500).json({ mensagem: 'Erro ao reordenar perguntas do FAQ.' });
  }
});

// ==========================================
// 8. GESTÃO DE SERVIÇOS (CRUD + REORDENAR - PROFESSOR E ADMIN)
// ==========================================

router.get('/servicos', async (req, res) => {
  try {
    const { busca } = req.query;
    const where = {};

    if (busca && busca.trim() !== '') {
      const termo = busca.trim();
      where.OR = [
        { nome: { contains: termo, mode: 'insensitive' } },
        { descricao: { contains: termo, mode: 'insensitive' } },
        { bloco: { contains: termo, mode: 'insensitive' } },
        { sala: { contains: termo, mode: 'insensitive' } },
      ];
    }

    const servicos = await prisma.servico.findMany({
      where,
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    });

    res.json(servicos);
  } catch (error) {
    console.error('Erro ao listar serviços para gestão:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar serviços.' });
  }
});

router.post('/servicos', async (req, res) => {
  try {
    const validacao = servicoSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((i) => i.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const novo = await prisma.servico.create({
      data: validacao.data,
    });

    res.status(201).json({
      item: novo,
      mensagem: 'Serviço do campus cadastrado com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao criar serviço:', error);
    res.status(500).json({ mensagem: 'Erro ao cadastrar serviço do campus.' });
  }
});

router.put('/servicos/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ mensagem: 'ID inválido.' });

    const validacao = servicoSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((i) => i.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const atualizado = await prisma.servico.update({
      where: { id },
      data: validacao.data,
    });

    res.json({
      item: atualizado,
      mensagem: 'Serviço atualizado com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao atualizar serviço:', error);
    res.status(500).json({ mensagem: 'Erro ao salvar alterações do serviço.' });
  }
});

router.delete('/servicos/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ mensagem: 'ID inválido.' });

    await prisma.servico.delete({ where: { id } });

    res.json({ sucesso: true, mensagem: 'Serviço removido com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir serviço:', error);
    res.status(500).json({ mensagem: 'Erro ao remover serviço do campus.' });
  }
});

router.patch('/servicos/reordenar', async (req, res) => {
  try {
    const validacao = reordenarSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ mensagem: validacao.error.issues[0].message });
    }

    const { itens } = validacao.data;

    await prisma.$transaction(
      itens.map((item) =>
        prisma.servico.update({
          where: { id: item.id },
          data: { ordem: item.ordem },
        })
      )
    );

    res.json({ sucesso: true, mensagem: 'Ordem dos serviços atualizada com sucesso.' });
  } catch (error) {
    console.error('Erro ao reordenar serviços:', error);
    res.status(500).json({ mensagem: 'Erro ao reordenar serviços do campus.' });
  }
});

// ==========================================
// 9. GESTÃO DE USUÁRIOS E PAPÉIS (SOMENTE ADMIN)
// ==========================================

router.get('/usuarios', requireAdmin, async (req, res) => {
  try {
    const { busca } = req.query;
    const where = {};

    if (busca && typeof busca === 'string' && busca.trim()) {
      const termo = busca.trim();
      where.OR = [
        { nome: { contains: termo, mode: 'insensitive' } },
        { email: { contains: termo, mode: 'insensitive' } },
      ];
    }

    const usuarios = await prisma.usuario.findMany({
      where,
      select: {
        id: true,
        nome: true,
        email: true,
        papel: true,
        semestre: true,
        avatar: true,
        criado_em: true,
        curso: { select: { id: true, nome: true } },
      },
      orderBy: [{ papel: 'desc' }, { nome: 'asc' }],
    });

    res.json(usuarios);
  } catch (error) {
    console.error('Erro ao listar usuários para administração:', error);
    res.status(500).json({ mensagem: 'Erro interno ao consultar usuários.' });
  }
});

router.patch('/usuarios/:id/papel', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ mensagem: 'ID de usuário inválido.' });
    }

    const validacao = alterarPapelSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ mensagem: validacao.error.issues[0].message });
    }

    const usuarioAlvo = await prisma.usuario.findUnique({
      where: { id },
    });

    if (!usuarioAlvo) {
      return res.status(404).json({ mensagem: 'Usuário não encontrado.' });
    }

    if (usuarioAlvo.papel === 'admin') {
      return res.status(400).json({
        mensagem: 'Não é permitido alterar o papel de um administrador.',
      });
    }

    const { papel } = validacao.data;

    const atualizado = await prisma.usuario.update({
      where: { id },
      data: { papel },
      select: {
        id: true,
        nome: true,
        email: true,
        papel: true,
        semestre: true,
        avatar: true,
        curso: { select: { id: true, nome: true } },
      },
    });

    res.json({
      usuario: atualizado,
      mensagem: `Papel de ${atualizado.nome} atualizado para ${papel === 'professor' ? 'Professor' : 'Aluno'}.`,
    });
  } catch (error) {
    console.error('Erro ao atualizar papel do usuário:', error);
    res.status(500).json({ mensagem: 'Erro interno ao alterar papel do usuário.' });
  }
});

export default router;
