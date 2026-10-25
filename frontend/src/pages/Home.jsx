import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Calendar, Bell, BookOpen, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import Avatar from '../components/common/Avatar.jsx';

export default function Home() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="space-y-6 text-left">
      {/* Cabeçalho da Página */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6">
        {isAuthenticated ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <Avatar nome={user?.nome} tamanho="lg" />
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-unifeb-navy dark:text-white">
                  Olá, {user?.nome?.split(' ')[0]}.
                </h1>
                <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
                  Curso: <strong className="text-unifeb-navy dark:text-white font-semibold">{user?.curso?.nome}</strong> ({user?.semestre}º Semestre)
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold bg-unifeb-success-bg text-unifeb-success border border-green-200">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Sessão Ativa
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-unifeb-navy dark:text-white">
                Portal Uniflux UNIFEB
              </h1>
              <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
                Conecte-se com sua turma, grupos de estudos e eventos acadêmicos.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Link
                to="/login"
                className="px-4 py-2 text-xs font-semibold bg-unifeb-navy hover:bg-unifeb-navy-hover text-white rounded transition-colors duration-150 min-h-[44px] flex items-center justify-center"
              >
                Acessar Minha Conta
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Mensagem específica para calouros de demonstração */}
      {isAuthenticated && user?.semestre === 1 && (
        <div className="p-4 bg-unifeb-cyan-subtle dark:bg-unifeb-dark-card border border-unifeb-cyan/30 rounded-lg text-sm">
          <p className="font-semibold text-unifeb-navy dark:text-unifeb-cyan">
            🎓 Bem-vindo ao campus da UNIFEB!
          </p>
          <p className="text-unifeb-text dark:text-unifeb-dark-text mt-1">
            Você ainda não entrou em nenhum grupo. Na <strong>Etapa 2</strong>, este painel listará automaticamente os grupos de estudo e eventos recomendados para calouros do seu curso.
          </p>
        </div>
      )}

      {/* Grid de módulos do sistema */}
      <div>
        <h2 className="text-base font-bold text-unifeb-navy dark:text-white mb-3">
          Módulos da Plataforma
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/grupos"
            className="p-4 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg hover:border-unifeb-cyan transition-colors duration-150 group"
          >
            <div className="w-9 h-9 rounded bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-cyan flex items-center justify-center mb-3">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-unifeb-navy dark:text-white group-hover:text-unifeb-cyan">
              Grupos de Estudo
            </h3>
            <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1 leading-relaxed">
              Encontre colegas de disciplina, compartilhe resumos e tire dúvidas.
            </p>
          </Link>

          <Link
            to="/eventos"
            className="p-4 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg hover:border-unifeb-cyan transition-colors duration-150 group"
          >
            <div className="w-9 h-9 rounded bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-cyan flex items-center justify-center mb-3">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-unifeb-navy dark:text-white group-hover:text-unifeb-cyan">
              Eventos & Palestras
            </h3>
            <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1 leading-relaxed">
              Confirme presença em workshops, palestras e atividades acadêmicas.
            </p>
          </Link>

          <Link
            to="/mural"
            className="p-4 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg hover:border-unifeb-cyan transition-colors duration-150 group"
          >
            <div className="w-9 h-9 rounded bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-cyan flex items-center justify-center mb-3">
              <Bell className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-unifeb-navy dark:text-white group-hover:text-unifeb-cyan">
              Mural de Avisos
            </h3>
            <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1 leading-relaxed">
              Comunicados oficiais da coordenação e avisos entre turmas.
            </p>
          </Link>

          <Link
            to="/guia"
            className="p-4 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg hover:border-unifeb-cyan transition-colors duration-150 group"
          >
            <div className="w-9 h-9 rounded bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-cyan flex items-center justify-center mb-3">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-unifeb-navy dark:text-white group-hover:text-unifeb-cyan">
              Guia do Calouro
            </h3>
            <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1 leading-relaxed">
              Dúvidas frequentes, horários dos blocos, secretaria e laboratórios.
            </p>
          </Link>
        </div>
      </div>

      {/* Cartão de progresso da Etapa 1 */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
        <h3 className="font-bold text-sm text-unifeb-navy dark:text-white mb-2">
          Status da Implementação: Etapa 1 Concluída
        </h3>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <li className="flex items-center space-x-1.5 text-unifeb-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Monorepo (/backend e /frontend) configurado com ESM</span>
          </li>
          <li className="flex items-center space-x-1.5 text-unifeb-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Schema do Prisma, migrations e seed idempotente</span>
          </li>
          <li className="flex items-center space-x-1.5 text-unifeb-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Design tokens UNIFEB, fontes Public Sans autohospedadas</span>
          </li>
          <li className="flex items-center space-x-1.5 text-unifeb-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Layout responsivo (mobile bottom bar + desktop sidebar)</span>
          </li>
          <li className="flex items-center space-x-1.5 text-unifeb-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Acessibilidade: A-/A+, modo escuro, WCAG AA, skip link</span>
          </li>
          <li className="flex items-center space-x-1.5 text-unifeb-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Autenticação completa com JWT (7 dias) e Zod</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
