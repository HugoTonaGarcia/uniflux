import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext.jsx';
import { AuthProvider } from './contexts/AuthContext.jsx';
import Layout from './components/layout/Layout.jsx';

import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Cadastro from './pages/Cadastro.jsx';
import Placeholder from './pages/Placeholder.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="login" element={<Login />} />
              <Route path="cadastro" element={<Cadastro />} />
              
              {/* Rotas das próximas etapas preparadas */}
              <Route
                path="grupos"
                element={
                  <Placeholder
                    titulo="Grupos de Estudo"
                    etapa="Etapa 2"
                    descricao="Listagem de grupos com busca e filtros por disciplina, criação de grupos, gestão de membros e sugestões automáticas para sua turma."
                  />
                }
              />
              <Route
                path="eventos"
                element={
                  <Placeholder
                    titulo="Eventos & Palestras"
                    etapa="Etapa 3"
                    descricao="Calendário acadêmico de eventos, palestras e workshops com confirmação e cancelamento de presença com um clique."
                  />
                }
              />
              <Route
                path="mural"
                element={
                  <Placeholder
                    titulo="Mural de Avisos"
                    etapa="Etapa 4"
                    descricao="Mural de comunicados oficiais e recados entre turmas, filtrados inteligentemente pelo seu curso e semestre."
                  />
                }
              />
              <Route
                path="guia"
                element={
                  <Placeholder
                    titulo="Guia do Calouro"
                    etapa="Etapa 4"
                    descricao="Central com perguntas frequentes (FAQ) categorizadas com busca rápida e lista de serviços do campus com blocos, salas e horários."
                  />
                }
              />
              <Route
                path="perfil"
                element={
                  <Placeholder
                    titulo="Meu Perfil"
                    etapa="Etapa 4"
                    descricao="Visualização e edição dos seus dados, upload de foto com compressão no cliente, preferências e meus grupos."
                  />
                }
              />
              <Route
                path="admin"
                element={
                  <Placeholder
                    titulo="Painel de Moderação"
                    etapa="Etapa 5"
                    descricao="Ferramentas administrativas para moderação de conteúdo, ocultar/reexibir itens e gerenciamento de FAQ e serviços."
                  />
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
