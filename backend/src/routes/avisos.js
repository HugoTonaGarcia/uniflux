import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

// Todas as rotas de avisos exigem autenticação
router.use(authMiddleware);

// Schema de validação para criação de aviso
const criarAvisoSchema = z.object({
  titulo: z.string({ required_error: 'O título é obrigatório.' })
    .min(3, 'O título deve ter no mínimo 3 caracteres.')
    .max(100, 'O título deve ter no máximo 100 caracteres.')
    .trim(),
  texto: z.string({ required_error: 'O texto é obrigatório.' })
    .min(5, 'O texto deve ter no mínimo 5 caracteres.')
    .max(1000, 'O texto deve ter no máximo 1000 caracteres.')
    .trim(),
  curso_id: z.coerce.number().int().positive().optional(),
  semestre: z.coerce.number().int().min(1, 'O termo deve ser entre 1 e 10.').max(10, 'O termo deve ser entre 1 e 10.').nullable().optional(),
});

// GET /api/avisos - Listar avisos
// Query params aceitos:
// - todos_termos: 'true' para listar todos os avisos do curso (sem filtrar pelo termo do aluno)
// - curso_id: apenas se admin quiser visualizar avisos de outro curso
router.get('/', async (req, res) => {
  try {
    const usuario = req.user;
    const { todos_termos, curso_id } = req.query;

    // Se admin ou professor forneceu curso_id específico, usa ele; senão usa o curso do usuário logado
    const ehProfessorOuAdmin = usuario.papel === 'admin' || usuario.papel === 'professor';
    const cursoIdFiltro = ehProfessorOuAdmin && curso_id
      ? parseInt(curso_id, 10)
      : usuario.curso_id;

    // Condição de filtro:
    // Por padrão: avisos do curso com termo igual ao do aluno OU sem termo definido (null)
    // Se todos_termos for 'true': avisos do curso sem restrição de termo
    const where = {
      oculto: false,
      curso_id: cursoIdFiltro,
    };

    if (todos_termos !== 'true') {
      where.OR = [
        { semestre: usuario.semestre },
        { semestre: null },
      ];
    }

    const avisos = await prisma.aviso.findMany({
      where,
      include: {
        curso: {
          select: { id: true, nome: true },
        },
        autor: {
          select: { id: true, nome: true, avatar: true, papel: true },
        },
      },
      orderBy: {
        criado_em: 'desc', // Mais recentes primeiro
      },
    });

    const formatados = avisos.map((av) => ({
      id: av.id,
      titulo: av.titulo,
      texto: av.texto,
      curso: av.curso,
      semestre: av.semestre,
      criado_em: av.criado_em,
      autor: av.autor,
      pode_apagar: av.autor_id === usuario.id || usuario.papel === 'admin',
    }));

    return res.json(formatados);
  } catch (error) {
    console.error('Erro ao listar avisos do mural:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao consultar avisos.' });
  }
});

// POST /api/avisos - Criar novo aviso
router.post('/', async (req, res) => {
  try {
    const usuario = req.user;
    const validacao = criarAvisoSchema.safeParse(req.body);

    if (!validacao.success) {
      const erros = validacao.error.issues.map((err) => err.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const { titulo, texto, semestre, curso_id } = validacao.data;

    // Qualquer aluno cria para o próprio curso; professor e admin podem escolher qualquer curso
    const ehProfessorOuAdmin = usuario.papel === 'admin' || usuario.papel === 'professor';
    let cursoFinalId = usuario.curso_id;
    if (ehProfessorOuAdmin && curso_id) {
      const cursoExiste = await prisma.curso.findUnique({ where: { id: curso_id } });
      if (!cursoExiste) {
        return res.status(400).json({ mensagem: 'Curso selecionado não existe.' });
      }
      cursoFinalId = curso_id;
    }

    const novoAviso = await prisma.aviso.create({
      data: {
        titulo,
        texto,
        semestre: semestre || null,
        curso_id: cursoFinalId,
        autor_id: usuario.id,
      },
      include: {
        curso: { select: { id: true, nome: true } },
        autor: { select: { id: true, nome: true, avatar: true, papel: true } },
      },
    });

    return res.status(201).json({
      mensagem: 'Aviso publicado com sucesso!',
      aviso: {
        id: novoAviso.id,
        titulo: novoAviso.titulo,
        texto: novoAviso.texto,
        curso: novoAviso.curso,
        semestre: novoAviso.semestre,
        criado_em: novoAviso.criado_em,
        autor: novoAviso.autor,
        pode_apagar: true,
      },
    });
  } catch (error) {
    console.error('Erro ao publicar aviso:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao criar aviso.' });
  }
});

// DELETE /api/avisos/:id - Apagar aviso (autor e admin apagam)
router.delete('/:id', async (req, res) => {
  try {
    const usuario = req.user;
    const avisoId = parseInt(req.params.id, 10);

    if (isNaN(avisoId)) {
      return res.status(400).json({ mensagem: 'Identificador de aviso inválido.' });
    }

    const aviso = await prisma.aviso.findUnique({
      where: { id: avisoId },
    });

    if (!aviso) {
      return res.status(404).json({ mensagem: 'Aviso não encontrado.' });
    }

    // Apenas o autor ou admin podem apagar
    if (aviso.autor_id !== usuario.id && usuario.papel !== 'admin') {
      return res.status(403).json({ mensagem: 'Você não tem permissão para apagar este aviso.' });
    }

    await prisma.aviso.delete({
      where: { id: avisoId },
    });

    return res.json({ mensagem: 'Aviso removido com sucesso!' });
  } catch (error) {
    console.error('Erro ao apagar aviso:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao apagar aviso.' });
  }
});

export default router;
