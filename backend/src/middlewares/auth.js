import jwt from 'jsonwebtoken';
import { prisma } from '../prisma.js';

export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ mensagem: 'Acesso não autorizado. Token não fornecido.' });
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'uniflux_jwt_secret_hackathon_unifeb_2026_super_segura';

    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err) {
      return res.status(401).json({ mensagem: 'Sessão inválida ou expirada. Faça login novamente.' });
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id: decoded.id },
      include: {
        curso: {
          select: { id: true, nome: true },
        },
      },
    });

    if (!usuario) {
      return res.status(401).json({ mensagem: 'Usuário não encontrado.' });
    }

    // Remover senha_hash da requisição
    const { senha_hash, ...usuarioSeguro } = usuario;
    req.user = usuarioSeguro;
    next();
  } catch (error) {
    console.error('Erro no middleware de autenticação:', error);
    return res.status(500).json({ mensagem: 'Erro interno ao validar autenticação.' });
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.papel !== 'admin') {
    return res.status(403).json({ mensagem: 'Acesso restrito a administradores.' });
  }
  next();
};

export const requireProfessorOrAdmin = (req, res, next) => {
  if (!req.user || (req.user.papel !== 'admin' && req.user.papel !== 'professor')) {
    return res.status(403).json({ mensagem: 'Acesso restrito a professores e administradores.' });
  }
  next();
};

export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'uniflux_jwt_secret_hackathon_unifeb_2026_super_segura';

    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch {
      req.user = null;
      return next();
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id: decoded.id },
      include: {
        curso: {
          select: { id: true, nome: true },
        },
      },
    });

    if (usuario) {
      const { senha_hash, ...usuarioSeguro } = usuario;
      req.user = usuarioSeguro;
    } else {
      req.user = null;
    }

    next();
  } catch (error) {
    console.error('Erro no middleware optionalAuth:', error);
    req.user = null;
    next();
  }
};

