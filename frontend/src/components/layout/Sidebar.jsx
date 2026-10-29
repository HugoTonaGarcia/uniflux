import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Users, Calendar, Bell, BookOpen, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function Sidebar() {
  const { isStaff } = useAuth();

  const links = [
    { to: '/', label: 'Início', icon: Home, end: true },
    { to: '/grupos', label: 'Grupos de estudo', icon: Users },
    { to: '/eventos', label: 'Eventos e palestras', icon: Calendar },
    { to: '/mural', label: 'Mural de avisos', icon: Bell },
    { to: '/guia', label: 'Guia do aluno', icon: BookOpen },
  ];

  if (isStaff) {
    links.push({ to: '/admin', label: 'Painel administrativo', icon: ShieldCheck });
  }

  return (
    <aside className="hidden md:flex flex-col w-56 shrink-0 border-r border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-card sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto py-4 px-2">
      <nav className="space-y-1" aria-label="Navegação principal desktop">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2 text-sm font-medium rounded transition-colors duration-150 min-h-[44px] ${
                  isActive
                    ? 'bg-unifeb-surface text-unifeb-navy border-l-4 border-unifeb-cyan font-semibold dark:bg-unifeb-dark-bg dark:text-unifeb-cyan'
                    : 'text-unifeb-text-muted hover:text-unifeb-navy hover:bg-unifeb-surface/70 dark:text-unifeb-dark-text-muted dark:hover:text-white dark:hover:bg-unifeb-dark-bg/50'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0 text-unifeb-cyan" />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Rodapé informativo discreto */}
      <div className="mt-auto px-3 pt-4 border-t border-unifeb-border dark:border-unifeb-dark-border text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
        <p className="font-semibold text-unifeb-text dark:text-white">UNIFEB Barretos</p>
        <p>Versão de demonstração · dados fictícios</p>
      </div>
    </aside>
  );
}
