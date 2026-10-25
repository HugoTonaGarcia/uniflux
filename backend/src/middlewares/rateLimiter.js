import rateLimit from 'express-rate-limit';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 30, // limite de 30 requisições por IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    mensagem: 'Muitas tentativas a partir deste IP. Aguarde alguns minutos e tente novamente.',
  },
});
