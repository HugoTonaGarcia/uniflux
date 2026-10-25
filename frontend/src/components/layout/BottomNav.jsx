import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Users, Calendar, Bell, BookOpen } from 'lucide-react';

export default function BottomNav() {
  const items = [
    { to: '/', label: 'Início', icon: Home, end: true },
    { to: '/grupos', label: 'Grupos', icon: Users },
    { to: '/eventos', label: 'Eventos', icon: Calendar },
    { to: '/mural', label: 'Mural', icon: Bell },
    { to: '/guia', label: 'Guia', icon: BookOpen },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-unifeb-dark-card border-t border-unifeb-border dark:border-unifeb-dark-border"
      aria-label="Navegação inferior mobile"
    >
      <div className="grid grid-cols-5 h-14">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center text-[11px] min-h-[44px] transition-colors duration-150 ${
                  isActive
                    ? 'text-unifeb-navy font-bold dark:text-unifeb-cyan'
                    : 'text-unifeb-text-muted hover:text-unifeb-navy dark:text-unifeb-dark-text-muted dark:hover:text-white'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="leading-none">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
