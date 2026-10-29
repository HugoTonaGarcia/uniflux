import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sun, Moon, LogOut } from 'lucide-react';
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

  const primeiroNome = user?.nome ? user.nome.trim().split(' ')[0] : 'Usuário';

  return (
    <header className="sticky top-0 z-30 bg-unifeb-navy text-white border-b border-unifeb-navy-hover">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        {/* Marca / Logo */}
        <div className="flex items-center space-x-3">
          <Link
            to="/"
            className="flex items-center space-x-2.5 focus:ring-2 focus:ring-unifeb-cyan rounded px-1 py-0.5 min-h-[44px]"
            aria-label="Ir para a página inicial do Uniflux"
          >
            <div className="w-8 h-8 rounded bg-unifeb-white text-unifeb-navy flex items-center justify-center font-bold text-lg tracking-tight">
              U
            </div>
            <div className="flex flex-col text-left">
              <span className="font-bold text-base tracking-wide leading-tight text-white">
                UNIFLUX
              </span>
              <span className="hidden sm:inline text-[10px] tracking-wider text-unifeb-cyan font-semibold uppercase">
                UNIFEB Barretos
              </span>
            </div>
          </Link>
        </div>

        {/* Controles de acessibilidade e autenticação */}
        <div className="flex items-center space-x-1 sm:space-x-2">
          {/* Controles de tamanho de texto */}
          <div
            className="flex items-center bg-white/10 rounded border border-white/10 p-0.5"
            role="group"
            aria-label="Controle de tamanho do texto"
          >
            <button
              type="button"
              onClick={diminuirFonte}
              className="px-2 py-1 text-xs font-bold hover:bg-white/15 rounded min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors"
              title="Diminuir tamanho da fonte"
              aria-label="Diminuir tamanho da fonte"
            >
              A-
            </button>
            <div className="w-[1px] h-4 bg-white/20" />
            <button
              type="button"
              onClick={aumentarFonte}
              className="px-2 py-1 text-xs font-bold hover:bg-white/15 rounded min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors"
              title="Aumentar tamanho da fonte"
              aria-label="Aumentar tamanho da fonte"
            >
              A+
            </button>
          </div>

          {/* Alternador de tema escuro */}
          <button
            type="button"
            onClick={toggleTema}
            className="p-2 rounded hover:bg-white/10 min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center text-unifeb-cyan transition-colors"
            title={tema === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
            aria-label={tema === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
          >
            {tema === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Área do usuário */}
          {isAuthenticated ? (
            <div className="flex items-center space-x-2 sm:space-x-3 pl-1 sm:pl-2 border-l border-white/15">
              <Link
                to="/perfil"
                className="flex items-center space-x-2 hover:opacity-90 min-h-[40px] min-w-[40px] px-1 focus:ring-2 focus:ring-unifeb-cyan rounded transition-opacity"
                title="Minha conta"
                aria-label={`Perfil de ${primeiroNome}`}
              >
                <div className="w-10 h-10 flex items-center justify-center shrink-0">
                  <Avatar avatar={user?.avatar} nome={user?.nome} tamanho="md" />
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-sm font-semibold text-white leading-tight">
                    {user?.papel === 'admin' ? user?.nome || 'Admin Uniflux' : primeiroNome}
                  </span>
                  <span className="text-xs text-white/70">
                    {user?.papel === 'admin'
                      ? 'Administração'
                      : user?.papel === 'professor'
                      ? `Professor • ${user?.curso?.nome?.split(' ')[0] || 'UNIFEB'}`
                      : `${user?.semestre}º termo • ${user?.curso?.nome?.split(' ')[0] || 'Aluno'}`}
                  </span>
                </div>
              </Link>

              {/* No desktop mantém como está; no mobile o botão Sair fica dentro da tela Minha conta */}
              <button
                type="button"
                onClick={handleLogout}
                className="hidden md:flex p-2 rounded hover:bg-white/10 text-white/80 hover:text-white min-w-[44px] min-h-[44px] items-center justify-center transition-colors"
                title="Sair da conta"
                aria-label="Sair da conta"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-2 pl-1">
              <Link
                to="/login"
                className="px-3.5 py-2 text-sm font-semibold text-white hover:bg-white/10 rounded min-h-[44px] flex items-center justify-center transition-colors"
              >
                Entrar
              </Link>
              <Link
                to="/cadastro"
                className="px-3.5 py-2 text-sm font-semibold bg-unifeb-cyan hover:bg-unifeb-cyan-hover text-white rounded min-h-[44px] flex items-center justify-center transition-colors"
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
