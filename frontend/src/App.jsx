import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext.jsx';
import { AuthProvider } from './contexts/AuthContext.jsx';
import Layout from './components/layout/Layout.jsx';
import ProtectedRoute from './components/common/ProtectedRoute.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';

import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Cadastro from './pages/Cadastro.jsx';
import GruposList from './pages/GruposList.jsx';
import GrupoCriar from './pages/GrupoCriar.jsx';
import GrupoDetalhe from './pages/GrupoDetalhe.jsx';
import EventosList from './pages/EventosList.jsx';
import EventoCriar from './pages/EventoCriar.jsx';
import EventoDetalhe from './pages/EventoDetalhe.jsx';
import Mural from './pages/Mural.jsx';
import GuiaCalouro from './pages/GuiaCalouro.jsx';
import Perfil from './pages/Perfil.jsx';
import Admin from './pages/Admin.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ErrorBoundary>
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

                {/* Eventos e Palestras */}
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

                {/* Mural de Avisos */}
                <Route
                  path="mural"
                  element={
                    <ProtectedRoute>
                      <Mural />
                    </ProtectedRoute>
                  }
                />

                {/* Guia do Calouro */}
                <Route
                  path="guia"
                  element={
                    <ProtectedRoute>
                      <GuiaCalouro />
                    </ProtectedRoute>
                  }
                />

                {/* Minha Conta */}
                <Route
                  path="perfil"
                  element={
                    <ProtectedRoute>
                      <Perfil />
                    </ProtectedRoute>
                  }
                />

                {/* Painel Administrativo (Acesso restrito aos papéis admin e professor) */}
                <Route
                  path="admin"
                  element={
                    <ProtectedRoute staffOnly>
                      <Admin />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </ErrorBoundary>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
