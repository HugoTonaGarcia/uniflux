import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

// Todas as rotas de perfil exigem autenticação
router.use(authMiddleware);

const AVATARES_VALIDOS = [
  'av-01', 'av-02', 'av-03', 'av-04', 'av-05', 'av-06',
  'av-07', 'av-08', 'av-09', 'av-10', 'av-11', 'av-12',
];

// Schema de validação do perfil do usuário
const atualizarPerfilSchema = z.object({
  nome: z.string({ required_error: 'O nome é obrigatório.' })
    .min(2, 'O nome deve ter no mínimo 2 caracteres.')
    .max(100, 'O nome deve ter no máximo 100 caracteres.')
    .trim(),
  curso_id: z.coerce.number({ required_error: 'O curso é obrigatório.' })
    .int()
    .positive('Curso inválido.'),
  semestre: z.coerce.number({ required_error: 'O termo é obrigatório.' })
    .int()
    .min(1, 'O termo deve ser entre 1 e 10.')
    .max(10, 'O termo deve ser entre 1 e 10.'),
  avatar: z.enum(AVATARES_VALIDOS, {
    errorMap: () => ({ mensagem: 'Avatar inválido. Escolha um dos 12 avatares predefinidos ou nulo para iniciais.' }),
  }).nullable().optional(),
});

// GET /api/perfil - Detalhes da conta com listas curtas de grupos e eventos
router.get('/', async (req, res) => {
  try {
    const usuarioId = req.user.id;
    const agora = new Date();

    const usuario = await prisma.usuario.findUnique({
      where: { id: usuarioId },
      include: {
        curso: { select: { id: true, nome: true } },
      },
    });

    if (!usuario) {
      return res.status(404).json({ mensagem: 'Usuário não encontrado.' });
    }

    // Listas curtas de grupos do usuário (até 5)
    const meusGrupos = await prisma.grupo.findMany({
      where: {
        oculto: false,
        membros: {
          some: { usuario_id: usuarioId },
        },
      },
      include: {
        _count: { select: { membros: true } },
      },
      orderBy: { criado_em: 'desc' },
      take: 5,
    });

    // Listas curtas de eventos futuros do usuário (até 5)
    const meusEventos = await prisma.evento.findMany({
      where: {
        oculto: false,
        data_hora: { gte: agora },
        OR: [
          { criador_id: usuarioId },
          {
            presencas: {
              some: { usuario_id: usuarioId },
            },
          },
        ],
      },
      orderBy: { data_hora: 'asc' },
      take: 5,
    });

    const { senha_hash: _, ...usuarioLimpo } = usuario;

    return res.json({
      usuario: usuarioLimpo,
      meus_grupos: meusGrupos.map((g) => ({
        id: g.id,
        nome: g.nome,
        disciplina: g.disciplina,
        total_membros: g._count.membros,
      })),
      meus_eventos: meusEventos.map((ev) => ({
        id: ev.id,
        titulo: ev.titulo,
        data_hora: ev.data_hora,
        local: ev.local,
      })),
    });
  } catch (error) {
    console.error('Erro ao buscar dados do perfil:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao consultar perfil.' });
  }
});

// PATCH /api/perfil - Atualizar dados do aluno (nome, curso, termo, avatar)
router.patch('/', async (req, res) => {
  try {
    const usuarioId = req.user.id;
    const validacao = atualizarPerfilSchema.safeParse(req.body);

    if (!validacao.success) {
      const erros = validacao.error.issues.map((err) => err.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const { nome, curso_id, semestre, avatar } = validacao.data;

    // Verificar se curso existe
    const cursoExiste = await prisma.curso.findUnique({
      where: { id: curso_id },
    });

    if (!cursoExiste) {
      return res.status(400).json({ mensagem: 'Curso selecionado não foi encontrado.' });
    }

    const usuarioAtualizado = await prisma.usuario.update({
      where: { id: usuarioId },
      data: {
        nome,
        curso_id,
        semestre,
        avatar: avatar === undefined ? undefined : avatar,
      },
      include: {
        curso: { select: { id: true, nome: true } },
      },
    });

    const { senha_hash: _, ...usuarioLimpo } = usuarioAtualizado;

    return res.json({
      mensagem: 'Perfil atualizado com sucesso!',
      usuario: usuarioLimpo,
    });
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao atualizar perfil.' });
  }
});

export default router;
