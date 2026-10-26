import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext.jsx';
import { AuthProvider } from './contexts/AuthContext.jsx';
import Layout from './components/layout/Layout.jsx';
import ProtectedRoute from './components/common/ProtectedRoute.jsx';

import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Cadastro from './pages/Cadastro.jsx';
import GruposList from './pages/GruposList.jsx';
import GrupoCriar from './pages/GrupoCriar.jsx';
import GrupoDetalhe from './pages/GrupoDetalhe.jsx';
import EventosList from './pages/EventosList.jsx';
import EventoCriar from './pages/EventoCriar.jsx';
import EventoDetalhe from './pages/EventoDetalhe.jsx';
import Placeholder from './pages/Placeholder.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Layout />}>
              {/* Rotas Públicas */}
              <Route path="login" element={<Login />} />
              <Route path="cadastro" element={<Cadastro />} />

              {/* Rotas Protegidas (Visitantes são redirecionados para /login) */}
              <Route
                index
                element={
                  <ProtectedRoute>
                    <Home />
                  </ProtectedRoute>
                }
              />

              {/* Grupos de Estudo */}
              <Route
                path="grupos"
                element={
                  <ProtectedRoute>
                    <GruposList />
                  </ProtectedRoute>
                }
              />
              <Route
                path="grupos/novo"
                element={
                  <ProtectedRoute>
                    <GrupoCriar />
                  </ProtectedRoute>
                }
              />
              <Route
                path="grupos/:id"
                element={
                  <ProtectedRoute>
                    <GrupoDetalhe />
                  </ProtectedRoute>
                }
              />

              {/* Eventos e Palestras (Etapa 3) */}
              <Route
                path="eventos"
                element={
                  <ProtectedRoute>
                    <EventosList />
                  </ProtectedRoute>
                }
              />
              <Route
                path="eventos/novo"
                element={
                  <ProtectedRoute>
                    <EventoCriar />
                  </ProtectedRoute>
                }
              />
              <Route
                path="eventos/:id"
                element={
                  <ProtectedRoute>
                    <EventoDetalhe />
                  </ProtectedRoute>
                }
              />

              {/* Módulos em Construção (Sem menção a etapas ou tecnologias) */}
              <Route
                path="mural"
                element={
                  <ProtectedRoute>
                    <Placeholder
                      titulo="Mural de avisos"
                      descricao="Mural de comunicados oficiais e recados entre turmas, filtrados pelo seu curso e termo."
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="guia"
                element={
                  <ProtectedRoute>
                    <Placeholder
                      titulo="Guia do calouro"
                      descricao="Central de dúvidas frequentes e serviços do campus com blocos, salas e horários de atendimento."
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="perfil"
                element={
                  <ProtectedRoute>
                    <Placeholder
                      titulo="Minha conta"
                      descricao="Visualização e gerenciamento dos seus dados e preferências no Uniflux."
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin"
                element={
                  <ProtectedRoute>
                    <Placeholder
                      titulo="Painel administrativo"
                      descricao="Ferramentas institucionais de moderação de conteúdo e gestão do campus."
                    />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
