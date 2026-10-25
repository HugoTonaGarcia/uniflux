import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authMiddleware } from '../middlewares/auth.js';
import { authRateLimiter } from '../middlewares/rateLimiter.js';

const router = Router();

const cadastroSchema = z.object({
  nome: z.string({ required_error: 'O nome é obrigatório.' })
    .min(2, 'O nome deve ter no mínimo 2 caracteres.')
    .max(100, 'O nome deve ter no máximo 100 caracteres.')
    .trim(),
  email: z.string({ required_error: 'O e-mail é obrigatório.' })
    .email('Formato de e-mail inválido.')
    .toLowerCase()
    .trim(),
  senha: z.string({ required_error: 'A senha é obrigatória.' })
    .min(6, 'A senha deve ter no mínimo 6 caracteres.'),
  curso_id: z.coerce.number({ required_error: 'O curso é obrigatório.' })
    .int()
    .positive('Curso inválido.'),
  semestre: z.coerce.number({ required_error: 'O semestre é obrigatório.' })
    .int()
    .min(1, 'O semestre deve ser entre 1 e 10.')
    .max(10, 'O semestre deve ser entre 1 e 10.'),
});

const loginSchema = z.object({
  email: z.string({ required_error: 'O e-mail é obrigatório.' })
    .email('Formato de e-mail inválido.')
    .toLowerCase()
    .trim(),
  senha: z.string({ required_error: 'A senha é obrigatória.' })
    .min(1, 'A senha é obrigatória.'),
});

// POST /api/auth/cadastro - Cadastro de novo aluno
router.post('/cadastro', authRateLimiter, async (req, res) => {
  try {
    const validacao = cadastroSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((err) => err.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const { nome, email, senha, curso_id, semestre } = validacao.data;

    // Verificar se e-mail já existe
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { email },
    });

    if (usuarioExistente) {
      return res.status(409).json({ mensagem: 'Este e-mail já está cadastrado no sistema.' });
    }

    // Verificar se curso existe
    const cursoExiste = await prisma.curso.findUnique({
      where: { id: curso_id },
    });

    if (!cursoExiste) {
      return res.status(400).json({ mensagem: 'Curso selecionado não foi encontrado.' });
    }

    // Hash da senha
    const senha_hash = await bcrypt.hash(senha, 10);

    // Criar aluno
    const novoUsuario = await prisma.usuario.create({
      data: {
        nome,
        email,
        senha_hash,
        curso_id,
        semestre,
        papel: 'aluno',
      },
      include: {
        curso: {
          select: { id: true, nome: true },
        },
      },
    });

    // Gerar JWT (validade 7 dias)
    const secret = process.env.JWT_SECRET || 'uniflux_jwt_secret_hackathon_unifeb_2026_super_segura';
    const token = jwt.sign(
      { id: novoUsuario.id, email: novoUsuario.email, papel: novoUsuario.papel },
      secret,
      { expiresIn: '7d' }
    );

    const { senha_hash: _, foto: __, ...usuarioLimpo } = novoUsuario;

    return res.status(201).json({
      mensagem: 'Cadastro realizado com sucesso!',
      token,
      usuario: usuarioLimpo,
    });
  } catch (error) {
    console.error('Erro ao realizar cadastro:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao processar o cadastro.' });
  }
});

// POST /api/auth/login - Autenticação de usuário
router.post('/login', authRateLimiter, async (req, res) => {
  try {
    const validacao = loginSchema.safeParse(req.body);
    if (!validacao.success) {
      const erros = validacao.error.issues.map((err) => err.message);
      return res.status(400).json({ mensagem: erros[0], erros });
    }

    const { email, senha } = validacao.data;

    const usuario = await prisma.usuario.findUnique({
      where: { email },
      include: {
        curso: {
          select: { id: true, nome: true },
        },
      },
    });

    if (!usuario) {
      return res.status(401).json({ mensagem: 'E-mail ou senha incorretos.' });
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
    if (!senhaValida) {
      return res.status(401).json({ mensagem: 'E-mail ou senha incorretos.' });
    }

    const secret = process.env.JWT_SECRET || 'uniflux_jwt_secret_hackathon_unifeb_2026_super_segura';
    const token = jwt.sign(
      { id: usuario.id, email: usuario.email, papel: usuario.papel },
      secret,
      { expiresIn: '7d' }
    );

    const { senha_hash: _, foto: __, ...usuarioLimpo } = usuario;

    return res.json({
      mensagem: 'Login realizado com sucesso!',
      token,
      usuario: usuarioLimpo,
    });
  } catch (error) {
    console.error('Erro ao realizar login:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao processar login.' });
  }
});

// GET /api/auth/me - Dados do usuário autenticado
router.get('/me', authMiddleware, (req, res) => {
  return res.json({ usuario: req.user });
});

export default router;
