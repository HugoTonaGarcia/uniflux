import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sun, Moon, LogOut, User } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import Avatar from '../common/Avatar.jsx';

export default function Header() {
  const { tema, toggleTema, aumentarFonte, diminuirFonte } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 bg-unifeb-navy text-white border-b border-unifeb-navy-hover">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        {/* Marca / Logo */}
        <div className="flex items-center space-x-3">
          <Link
            to="/"
            className="flex items-center space-x-2.5 focus:ring-2 focus:ring-unifeb-cyan rounded px-1 py-0.5"
            aria-label="Ir para a página inicial do Uniflux"
          >
            <div className="w-8 h-8 rounded bg-unifeb-white text-unifeb-navy flex items-center justify-center font-bold text-lg tracking-tight">
              U
            </div>
            <div className="flex flex-col text-left">
              <span className="font-bold text-base tracking-wide leading-tight text-white">
                UNIFLUX
              </span>
              <span className="text-[10px] tracking-wider text-unifeb-cyan font-semibold uppercase">
                UNIFEB Barretos
              </span>
            </div>
          </Link>
        </div>

        {/* Controles de Acessibilidade & Autenticação */}
        <div className="flex items-center space-x-2">
          {/* Controles de Fonte */}
          <div className="flex items-center bg-white/10 rounded border border-white/10 p-0.5" role="group" aria-label="Controle de tamanho do texto">
            <button
              type="button"
              onClick={diminuirFonte}
              className="px-2 py-1 text-xs font-bold hover:bg-white/15 rounded min-w-[32px] min-h-[32px] flex items-center justify-center"
              title="Diminuir tamanho da fonte"
              aria-label="Diminuir tamanho da fonte"
            >
              A-
            </button>
            <div className="w-[1px] h-4 bg-white/20" />
            <button
              type="button"
              onClick={aumentarFonte}
              className="px-2 py-1 text-xs font-bold hover:bg-white/15 rounded min-w-[32px] min-h-[32px] flex items-center justify-center"
              title="Aumentar tamanho da fonte"
              aria-label="Aumentar tamanho da fonte"
            >
              A+
            </button>
          </div>

          {/* Alternador de Modo Escuro */}
          <button
            type="button"
            onClick={toggleTema}
            className="p-1.5 rounded hover:bg-white/10 min-w-[36px] min-h-[36px] flex items-center justify-center text-unifeb-cyan"
            title={tema === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
            aria-label={tema === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
          >
            {tema === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Área do Usuário */}
          {isAuthenticated ? (
            <div className="flex items-center space-x-2.5 pl-2 border-l border-white/15">
              <Link
                to="/perfil"
                className="flex items-center space-x-2 hover:opacity-90 min-h-[36px] focus:ring-2 focus:ring-unifeb-cyan rounded"
                title="Meu Perfil"
                aria-label={`Perfil de ${user?.nome}`}
              >
                <Avatar nome={user?.nome} tamanho="sm" />
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-white max-w-[120px] truncate leading-tight">
                    {user?.nome}
                  </span>
                  <span className="text-[10px] text-white/70">
                    {user?.semestre}º Sem. • {user?.curso?.nome?.split(' ')[0] || 'Aluno'}
                  </span>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="p-1.5 rounded hover:bg-white/10 text-white/80 hover:text-white min-w-[36px] min-h-[36px] flex items-center justify-center"
                title="Sair da conta"
                aria-label="Sair da conta"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-1 pl-1">
              <Link
                to="/login"
                className="px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 rounded min-h-[36px] flex items-center justify-center"
              >
                Entrar
              </Link>
              <Link
                to="/cadastro"
                className="px-3 py-1.5 text-xs font-semibold bg-unifeb-cyan hover:bg-unifeb-cyan-hover text-white rounded min-h-[36px] flex items-center justify-center"
              >
                Cadastre-se
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
