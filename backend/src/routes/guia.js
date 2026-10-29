import { Router } from 'express';
import { prisma } from '../prisma.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

// Todas as rotas do guia exigem autenticação
router.use(authMiddleware);

// GET /api/guia/faq - Listar perguntas frequentes com busca e filtro por categoria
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
      orderBy: [
        { ordem: 'asc' },
        { id: 'asc' },
      ],
    });

    // Buscar categorias distintas para o filtro do front-end
    const categoriasDistintas = await prisma.faq.findMany({
      distinct: ['categoria'],
      select: { categoria: true },
      orderBy: { categoria: 'asc' },
    });

    return res.json({
      itens,
      categorias: categoriasDistintas.map((c) => c.categoria),
    });
  } catch (error) {
    console.error('Erro ao consultar FAQ do guia:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao consultar FAQ.' });
  }
});

// GET /api/guia/servicos - Listar serviços do campus com busca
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

    return res.json(servicos);
  } catch (error) {
    console.error('Erro ao consultar serviços do campus:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao consultar serviços.' });
  }
});

export default router;
