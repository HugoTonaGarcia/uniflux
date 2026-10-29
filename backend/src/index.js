import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';

import healthRoutes from './routes/health.js';
import cursosRoutes from './routes/cursos.js';
import authRoutes from './routes/auth.js';
import gruposRoutes from './routes/grupos.js';
import eventosRoutes from './routes/eventos.js';
import comentariosRoutes from './routes/comentarios.js';
import sugestoesRoutes from './routes/sugestoes.js';
import avisosRoutes from './routes/avisos.js';
import guiaRoutes from './routes/guia.js';
import duvidasRoutes from './routes/duvidas.js';
import perfilRoutes from './routes/perfil.js';
import adminRoutes from './routes/admin.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Configuração de segurança com Helmet
app.use(helmet());

// CORS restrito à origem permitida
const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(
  cors({
    origin: (origin, callback) => {
      // Permite requisições sem origin (como Postman/cURL ou server-to-server) e a origin autorizada
      if (!origin || origin === allowedOrigin || origin.startsWith('http://localhost:')) {
        callback(null, true);
      } else {
        callback(new Error('Origem não permitida pelas políticas de CORS.'));
      }
    },
    credentials: true,
  })
);

// Parser de JSON
app.use(express.json());

// Registro de rotas
app.use('/api/health', healthRoutes);
app.use('/api/cursos', cursosRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/grupos', gruposRoutes);
app.use('/api/eventos', eventosRoutes);
app.use('/api/comentarios', comentariosRoutes);
app.use('/api/sugestoes', sugestoesRoutes);
app.use('/api/avisos', avisosRoutes);
app.use('/api/guia', guiaRoutes);
app.use('/api/duvidas', duvidasRoutes);
app.use('/api/perfil', perfilRoutes);
app.use('/api/admin', adminRoutes);

// Tratamento de rota não encontrada (404)
app.use((req, res) => {
  res.status(404).json({ mensagem: 'Rota não encontrada na API do Uniflux.' });
});

// Tratamento global de erros (500)
app.use((err, req, res, next) => {
  console.error('❌ Erro inesperado capturado pelo servidor:', err);
  const status = err.status || 500;
  const mensagem = err.message || 'Erro interno no servidor.';
  res.status(status).json({ mensagem });
});

// Inicialização do servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor Uniflux Backend rodando na porta ${PORT}`);
  console.log(`👉 Rota de saúde: http://localhost:${PORT}/api/health`);
});
