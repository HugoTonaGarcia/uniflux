import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  Plus,
  BookOpen,
  Filter,
  CheckCircle2,
  Loader2,
  AlertCircle,
  X,
  ArrowRight,
  UserPlus,
  UserMinus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';

export default function GruposList() {
  const { user, isAuthenticated } = useAuth();

  const [grupos, setGrupos] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // Filtros
  const [busca, setBusca] = useState('');
  const [cursoFiltro, setCursoFiltro] = useState('');
  const [semestreFiltro, setSemestreFiltro] = useState('');
  const [abaAtiva, setAbaAtiva] = useState('todos'); // 'todos' | 'meus'

  // Estado para ações rápidas de entrar/sair em cards
  const [acaoCarregando, setAcaoCarregando] = useState({});

  // Carregar lista de cursos para os filtros
  useEffect(() => {
    async function carregarCursos() {
      try {
        const dados = await apiFetch('/api/cursos');
        setCursos(dados || []);
      } catch (err) {
        console.error('Erro ao buscar cursos:', err);
      }
    }
    carregarCursos();
  }, []);

  // Buscar grupos
  const buscarGrupos = useCallback(async () => {
    try {
      setCarregando(true);
      setErro('');

      const params = new URLSearchParams();
      if (busca.trim()) params.append('busca', busca.trim());
      if (cursoFiltro) params.append('curso_id', cursoFiltro);
      if (semestreFiltro) params.append('semestre', semestreFiltro);
      if (abaAtiva === 'meus') params.append('apenas_meus', 'true');

      const query = params.toString() ? `?${params.toString()}` : '';
      const dados = await apiFetch(`/api/grupos${query}`);
      setGrupos(dados || []);
    } catch (err) {
      setErro(err.message || 'Não foi possível carregar os grupos de estudo.');
    } finally {
      setCarregando(false);
    }
  }, [busca, cursoFiltro, semestreFiltro, abaAtiva]);

  useEffect(() => {
    buscarGrupos();
  }, [buscarGrupos]);

  const limparFiltros = () => {
    setBusca('');
    setCursoFiltro('');
    setSemestreFiltro('');
  };

  // Ação rápida de entrar ou sair de um grupo
  const alternarMembro = async (e, grupoId, isMembro) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) return;

    try {
      setAcaoCarregando((prev) => ({ ...prev, [grupoId]: true }));
      const endpoint = isMembro
        ? `/api/grupos/${grupoId}/sair`
        : `/api/grupos/${grupoId}/entrar`;

      const resposta = await apiFetch(endpoint, { method: 'POST' });

      // Atualiza o grupo na listagem localmente
      setGrupos((prev) =>
        prev
          .map((g) => {
            if (g.id === grupoId) {
              return {
                ...g,
                is_membro: resposta.is_membro,
                total_membros: resposta.total_membros,
              };
            }
            return g;
          })
          .filter((g) => (abaAtiva === 'meus' ? g.is_membro : true))
      );
    } catch (err) {
      alert(err.message || 'Erro ao processar solicitação no grupo.');
    } finally {
      setAcaoCarregando((prev) => ({ ...prev, [grupoId]: false }));
    }
  };

  const temFiltroAtivo = busca.trim() !== '' || cursoFiltro !== '' || semestreFiltro !== '';

  return (
    <div className="space-y-6 text-left">
      {/* Cabeçalho da Página */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-unifeb-cyan">
            <Users className="w-5 h-5 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider text-unifeb-navy dark:text-unifeb-dark-text">
              Comunidade Acadêmica
            </span>
          </div>
          <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white mt-1">
            Grupos de Estudo
          </h1>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
            Conecte-se com colegas de disciplina, compartilhe dúvidas e forme grupos de estudo.
          </p>
        </div>

        {isAuthenticated && (
          <Link
            to="/grupos/novo"
            className="inline-flex items-center justify-center space-x-2 px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded transition-colors duration-150 min-h-[44px] shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Grupo</span>
          </Link>
        )}
      </div>

      {/* Abas e Filtros */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-4 sm:p-5 space-y-4">
        {/* Abas: Todos os Grupos vs Meus Grupos */}
        {isAuthenticated && (
          <div className="flex border-b border-unifeb-border dark:border-unifeb-dark-border pb-3">
            <button
              type="button"
              onClick={() => setAbaAtiva('todos')}
              className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors min-h-[44px] ${
                abaAtiva === 'todos'
                  ? 'border-unifeb-navy dark:border-unifeb-cyan text-unifeb-navy dark:text-white font-bold'
                  : 'border-transparent text-unifeb-text-muted dark:text-unifeb-dark-text-muted hover:text-unifeb-navy dark:hover:text-white'
              }`}
            >
              Todos os Grupos
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva('meus')}
              className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors min-h-[44px] ${
                abaAtiva === 'meus'
                  ? 'border-unifeb-navy dark:border-unifeb-cyan text-unifeb-navy dark:text-white font-bold'
                  : 'border-transparent text-unifeb-text-muted dark:text-unifeb-dark-text-muted hover:text-unifeb-navy dark:hover:text-white'
              }`}
            >
              Meus Grupos
            </button>
          </div>
        )}

        {/* Linha de Busca e Seletores de Filtro */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Campo de Busca Textual */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-unifeb-text-muted pointer-events-none" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, disciplina ou assunto..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan min-h-[44px]"
            />
          </div>

          {/* Filtro por Curso */}
          <div className="md:col-span-4">
            <label htmlFor="filtro-curso" className="sr-only">
              Filtrar por Curso
            </label>
            <select
              id="filtro-curso"
              value={cursoFiltro}
              onChange={(e) => setCursoFiltro(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan min-h-[44px]"
            >
              <option value="">Todos os cursos</option>
              {cursos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro por Semestre */}
          <div className="md:col-span-3">
            <label htmlFor="filtro-semestre" className="sr-only">
              Filtrar por Semestre
            </label>
            <select
              id="filtro-semestre"
              value={semestreFiltro}
              onChange={(e) => setSemestreFiltro(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan min-h-[44px]"
            >
              <option value="">Todos os semestres</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
                <option key={s} value={s}>
                  {s}º Semestre
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Indicador de Filtros Ativos */}
        {temFiltroAtivo && (
          <div className="flex items-center justify-between text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted pt-1">
            <div className="flex items-center space-x-1.5">
              <Filter className="w-3.5 h-3.5" />
              <span>Filtros aplicados. Mostrando {grupos.length} resultado(s).</span>
            </div>
            <button
              type="button"
              onClick={limparFiltros}
              className="inline-flex items-center space-x-1 text-unifeb-cyan hover:underline font-semibold min-h-[30px]"
            >
              <X className="w-3 h-3" />
              <span>Limpar filtros</span>
            </button>
          </div>
        )}
      </div>

      {/* Mensagem de Erro */}
      {erro && (
        <div
          role="alert"
          className="p-4 rounded bg-unifeb-error-bg text-unifeb-error border border-red-200 text-sm flex items-start justify-between space-x-2"
        >
          <div className="flex items-start space-x-2">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{erro}</span>
          </div>
          <button
            type="button"
            onClick={buscarGrupos}
            className="text-xs underline font-bold shrink-0"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Lista de Grupos */}
      {carregando ? (
        <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-12 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-unifeb-cyan mx-auto mb-2" />
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Carregando grupos de estudo...
          </p>
        </div>
      ) : grupos.length === 0 ? (
        <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-10 text-center space-y-3">
          <Users className="w-10 h-10 text-unifeb-text-muted mx-auto stroke-1" />
          <h2 className="text-base font-bold text-unifeb-navy dark:text-white">
            {abaAtiva === 'meus'
              ? 'Você ainda não entrou em nenhum grupo'
              : 'Nenhum grupo encontrado'}
          </h2>
          <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted max-w-md mx-auto leading-relaxed">
            {abaAtiva === 'meus'
              ? 'Explore todos os grupos de estudo disponíveis ou crie um grupo para reunir os colegas da sua turma.'
              : 'Não localizamos grupos com os critérios pesquisados. Tente ajustar a busca ou limpe os filtros.'}
          </p>

          <div className="pt-2 flex flex-wrap justify-center gap-2">
            {temFiltroAtivo && (
              <button
                type="button"
                onClick={limparFiltros}
                className="px-4 py-2 text-xs font-semibold bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-navy dark:text-white hover:bg-unifeb-cyan-subtle min-h-[44px]"
              >
                Limpar Filtros
              </button>
            )}
            {isAuthenticated && (
              <Link
                to="/grupos/novo"
                className="px-4 py-2 text-xs font-semibold bg-unifeb-navy hover:bg-unifeb-navy-hover text-white rounded transition-colors min-h-[44px] flex items-center"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Criar Novo Grupo
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {grupos.map((grupo) => {
            const carregandoAcao = acaoCarregando[grupo.id];

            return (
              <div
                key={grupo.id}
                className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 flex flex-col justify-between hover:border-unifeb-cyan transition-colors duration-150"
              >
                <div>
                  {/* Tags do topo: Curso e Semestre */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    <span className="inline-block px-2 py-0.5 text-[11px] font-semibold bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-white border border-unifeb-border dark:border-unifeb-dark-border rounded">
                      {grupo.curso?.nome}
                    </span>
                    <span className="inline-block px-2 py-0.5 text-[11px] font-semibold bg-unifeb-cyan-subtle dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-unifeb-cyan border border-unifeb-cyan/20 rounded">
                      {grupo.semestre ? `${grupo.semestre}º Semestre` : 'Geral (Todos os semestres)'}
                    </span>
                    {grupo.is_membro && (
                      <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold bg-unifeb-success-bg text-unifeb-success border border-green-200 rounded">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Membro
                      </span>
                    )}
                  </div>

                  {/* Nome do Grupo */}
                  <Link
                    to={`/grupos/${grupo.id}`}
                    className="block group focus:outline-none"
                  >
                    <h2 className="text-base font-bold text-unifeb-navy dark:text-white group-hover:text-unifeb-cyan transition-colors">
                      {grupo.nome}
                    </h2>
                  </Link>

                  {/* Disciplina */}
                  <div className="flex items-center space-x-1.5 text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1 font-medium">
                    <BookOpen className="w-3.5 h-3.5 text-unifeb-cyan shrink-0" />
                    <span>Disciplina: {grupo.disciplina}</span>
                  </div>

                  {/* Descrição resumida */}
                  <p className="text-xs text-unifeb-text dark:text-unifeb-dark-text mt-2.5 leading-relaxed line-clamp-2">
                    {grupo.descricao}
                  </p>
                </div>

                {/* Rodapé do Cartão */}
                <div className="mt-4 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center space-x-1.5 text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    <Users className="w-4 h-4 text-unifeb-navy dark:text-unifeb-cyan shrink-0" />
                    <span className="font-semibold text-unifeb-navy dark:text-white">
                      {grupo.total_membros}
                    </span>
                    <span>{grupo.total_membros === 1 ? 'membro' : 'membros'}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    {isAuthenticated && (
                      <button
                        type="button"
                        disabled={carregandoAcao}
                        onClick={(e) => alternarMembro(e, grupo.id, grupo.is_membro)}
                        className={`px-3 py-1.5 rounded font-semibold text-xs min-h-[36px] flex items-center space-x-1 transition-colors ${
                          grupo.is_membro
                            ? 'bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-text-muted hover:text-unifeb-error hover:border-red-300 border border-unifeb-border dark:border-unifeb-dark-border'
                            : 'bg-unifeb-surface dark:bg-unifeb-dark-bg hover:bg-unifeb-cyan-subtle text-unifeb-navy dark:text-unifeb-cyan border border-unifeb-border dark:border-unifeb-dark-border'
                        }`}
                        title={grupo.is_membro ? 'Sair do grupo' : 'Entrar no grupo'}
                      >
                        {carregandoAcao ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : grupo.is_membro ? (
                          <>
                            <UserMinus className="w-3.5 h-3.5" />
                            <span>Sair</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Entrar</span>
                          </>
                        )}
                      </button>
                    )}

                    <Link
                      to={`/grupos/${grupo.id}`}
                      className="px-3 py-1.5 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white rounded font-semibold text-xs min-h-[36px] flex items-center space-x-1 transition-colors"
                    >
                      <span>Detalhes</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
