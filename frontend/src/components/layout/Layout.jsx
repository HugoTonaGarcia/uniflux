import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';
import BottomNav from './BottomNav.jsx';
import ColdStartAlert from '../common/ColdStartAlert.jsx';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-text dark:text-unifeb-dark-text">
      {/* Link de acessibilidade para pular direto ao conteúdo principal */}
      <a href="#conteudo-principal" className="skip-link">
        Pular para o conteúdo principal
      </a>

      {/* Topo unificado */}
      <Header />

      {/* Alerta inteligente de Cold Start */}
      <ColdStartAlert />

      {/* Corpo principal responsivo */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Navegação lateral para telas médias/grandes */}
        <Sidebar />

        {/* Área central com largura máxima controlada */}
        <main
          id="conteudo-principal"
          tabIndex={-1}
          className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-20 md:pb-8 focus:outline-none"
        >
          <Outlet />
        </main>
      </div>

      {/* Navegação inferior para dispositivos móveis */}
      <BottomNav />
    </div>
  );
}
