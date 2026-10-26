import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Calendar,
  Bell,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  Plus,
  UserPlus,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';
import Avatar from '../components/common/Avatar.jsx';

export default function Home() {
  const { user, isAuthenticated } = useAuth();

  const [sugestoes, setSugestoes] = useState(null);
  const [carregandoSugestoes, setCarregandoSugestoes] = useState(false);
  const [acaoCarregando, setAcaoCarregando] = useState({});

  const carregarSugestoes = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setCarregandoSugestoes(true);
      const dados = await apiFetch('/api/sugestoes');
      setSugestoes(dados);
    } catch (err) {
      console.error('Erro ao buscar sugestões automáticas:', err);
    } finally {
      setCarregandoSugestoes(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    carregarSugestoes();
  }, [carregarSugestoes]);

  // Ação rápida para entrar em grupo sugerido direto pela Home
  const handleEntrarGrupo = async (grupoId) => {
    try {
      setAcaoCarregando((prev) => ({ ...prev, [grupoId]: true }));
      await apiFetch(`/api/grupos/${grupoId}/entrar`, { method: 'POST' });
      // Recarrega as sugestões para mover o grupo para "meus grupos"
      await carregarSugestoes();
    } catch (err) {
      alert(err.message || 'Erro ao entrar no grupo.');
    } finally {
      setAcaoCarregando((prev) => ({ ...prev, [grupoId]: false }));
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Cabeçalho de Boas-Vindas */}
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

      {/* Alerta de orientações para calouro zerado */}
      {isAuthenticated && sugestoes?.calouro_zerado && (
        <div className="p-4 bg-unifeb-cyan-subtle dark:bg-unifeb-dark-card border border-unifeb-cyan/30 rounded-lg text-sm flex items-start space-x-3">
          <Sparkles className="w-5 h-5 text-unifeb-cyan shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-unifeb-navy dark:text-white">
              Boas-vindas ao UNIFEB, calouro!
            </p>
            <p className="text-unifeb-text dark:text-unifeb-dark-text mt-1 text-xs sm:text-sm leading-relaxed">
              Você ainda não entrou em nenhum grupo. Veja os sugeridos para o seu curso logo abaixo e participe com um clique.
            </p>
          </div>
        </div>
      )}

      {/* Sugestões Automáticas de Grupos (Etapa 2) */}
      {isAuthenticated && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-unifeb-navy dark:text-white flex items-center space-x-2">
                <span>Grupos Sugeridos para Você</span>
                <span className="text-[11px] font-semibold text-unifeb-navy dark:text-unifeb-cyan bg-unifeb-surface dark:bg-unifeb-dark-bg px-2 py-0.5 border border-unifeb-border dark:border-unifeb-dark-border rounded">
                  {user?.curso?.nome}
                </span>
              </h2>
              <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
                Baseado no seu curso e semestre. Grupos com maior atividade entre seus colegas.
              </p>
            </div>

            <Link
              to="/grupos"
              className="text-xs font-bold text-unifeb-cyan hover:underline flex items-center space-x-1 shrink-0"
            >
              <span>Ver todos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {carregandoSugestoes ? (
            <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-8 text-center">
              <Loader2 className="w-5 h-5 animate-spin text-unifeb-cyan mx-auto mb-2" />
              <p className="text-xs text-unifeb-text-muted">
                Carregando recomendações da sua turma...
              </p>
            </div>
          ) : sugestoes?.grupos_sugeridos?.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sugestoes.grupos_sugeridos.map((grupo) => {
                const entrando = acaoCarregando[grupo.id];

                return (
                  <div
                    key={grupo.id}
                    className="p-4 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg flex flex-col justify-between hover:border-unifeb-cyan transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-unifeb-text-muted mb-2">
                        <span className="font-semibold text-unifeb-navy dark:text-white bg-unifeb-surface dark:bg-unifeb-dark-bg px-1.5 py-0.5 rounded border border-unifeb-border dark:border-unifeb-dark-border">
                          {grupo.semestre ? `${grupo.semestre}º Semestre` : 'Geral'}
                        </span>
                        <span>{grupo.total_membros} {grupo.total_membros === 1 ? 'membro' : 'membros'}</span>
                      </div>

                      <Link
                        to={`/grupos/${grupo.id}`}
                        className="block font-bold text-sm text-unifeb-navy dark:text-white hover:text-unifeb-cyan transition-colors"
                      >
                        {grupo.nome}
                      </Link>

                      <div className="flex items-center space-x-1 text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1 font-medium">
                        <BookOpen className="w-3 h-3 text-unifeb-cyan shrink-0" />
                        <span className="truncate">{grupo.disciplina}</span>
                      </div>

                      <p className="text-xs text-unifeb-text dark:text-unifeb-dark-text mt-2 line-clamp-2 leading-relaxed">
                        {grupo.descricao}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex items-center justify-between gap-2">
                      <Link
                        to={`/grupos/${grupo.id}`}
                        className="text-xs font-semibold text-unifeb-text-muted dark:text-unifeb-dark-text-muted hover:underline"
                      >
                        Ver detalhes
                      </Link>

                      <button
                        type="button"
                        disabled={entrando}
                        onClick={() => handleEntrarGrupo(grupo.id)}
                        className="px-3 py-1.5 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-xs font-semibold rounded flex items-center space-x-1 transition-colors min-h-[36px]"
                      >
                        {entrando ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Entrar</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 text-center text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
              Você já está participando de todos os grupos sugeridos para o seu semestre!
              <div className="mt-2">
                <Link to="/grupos" className="text-unifeb-cyan hover:underline font-bold">
                  Clique aqui para explorar todos os grupos ou criar um novo grupo.
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Seção Meus Grupos (se o aluno já participar de grupos) */}
      {isAuthenticated && sugestoes?.meus_grupos?.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-unifeb-navy dark:text-white">
              Meus Grupos de Estudo ({sugestoes.total_grupos_participando})
            </h2>
            <Link
              to="/grupos"
              className="text-xs font-bold text-unifeb-cyan hover:underline flex items-center space-x-1"
            >
              <span>Gerenciar grupos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {sugestoes.meus_grupos.map((g) => (
              <Link
                key={g.id}
                to={`/grupos/${g.id}`}
                className="p-3.5 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg hover:border-unifeb-cyan transition-colors group"
              >
                <div className="flex items-center justify-between text-[11px] text-unifeb-text-muted mb-1">
                  <span className="font-semibold text-unifeb-cyan">
                    {g.disciplina}
                  </span>
                  <span>{g.total_membros} {g.total_membros === 1 ? 'membro' : 'membros'}</span>
                </div>
                <h3 className="font-bold text-xs sm:text-sm text-unifeb-navy dark:text-white group-hover:text-unifeb-cyan transition-colors truncate">
                  {g.nome}
                </h3>
              </Link>
            ))}
          </div>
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

      {/* Cartão de progresso das Etapas Concluídas */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
        <h3 className="font-bold text-sm text-unifeb-navy dark:text-white mb-2">
          Status da Implementação: Etapas 1 e 2 Concluídas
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
            <span>Autenticação JWT (7 dias) e cadastro de alunos</span>
          </li>
          <li className="flex items-center space-x-1.5 text-unifeb-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Grupos de estudo: listagem com busca, filtros de curso/semestre</span>
          </li>
          <li className="flex items-center space-x-1.5 text-unifeb-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Criação de grupos, auto-adesão do criador e detalhe com membros</span>
          </li>
          <li className="flex items-center space-x-1.5 text-unifeb-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Ações idempotentes de entrar e sair de grupos</span>
          </li>
          <li className="flex items-center space-x-1.5 text-unifeb-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Sugestões automáticas no Início baseadas em curso e semestre</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
