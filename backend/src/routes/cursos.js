import { Router } from 'express';
import { prisma } from '../prisma.js';

const router = Router();

// GET /api/cursos - Lista todos os cursos cadastrados
router.get('/', async (req, res) => {
  try {
    const cursos = await prisma.curso.findMany({
      orderBy: { nome: 'asc' },
      select: {
        id: true,
        nome: true,
      },
    });

    res.json(cursos);
  } catch (error) {
    console.error('Erro ao listar cursos:', error);
    res.status(500).json({ mensagem: 'Não foi possível carregar a lista de cursos.' });
  }
});

export default router;
