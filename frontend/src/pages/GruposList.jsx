import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  UserPlus,
  UserMinus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';

export default function GruposList() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [grupos, setGrupos] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // Filtros
  const [busca, setBusca] = useState('');
  const [cursoFiltro, setCursoFiltro] = useState('');
  const [semestreFiltro, setSemestreFiltro] = useState('');
  const [abaAtiva, setAbaAtiva] = useState('todos'); // 'todos' | 'meus'

  // Ações de entrar/sair em cards
  const [acaoCarregando, setAcaoCarregando] = useState({});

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
      alert(err.message || 'Erro ao processar ação no grupo.');
    } finally {
      setAcaoCarregando((prev) => ({ ...prev, [grupoId]: false }));
    }
  };

  const temFiltroAtivo = busca.trim() !== '' || cursoFiltro !== '' || semestreFiltro !== '';

  return (
    <div className="space-y-6 text-left">
      {/* Cabeçalho da página (sem rótulo acima, com no máximo uma linha de apoio) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white">
            Grupos de estudo
          </h1>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
            Encontre colegas de disciplina, compartilhe resumos e participe de encontros acadêmicos.
          </p>
        </div>

        {isAuthenticated && (
          <Link
            to="/grupos/novo"
            className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center justify-center space-x-1.5 transition-colors min-h-[44px] shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Criar grupo de estudo</span>
          </Link>
        )}
      </div>

      {/* Barra de busca e filtros */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-4 space-y-3">
        {/* Abas: Todos os grupos vs Meus grupos */}
        <div className="flex items-center space-x-2 border-b border-unifeb-border dark:border-unifeb-dark-border pb-3">
          <button
            type="button"
            onClick={() => setAbaAtiva('todos')}
            className={`px-3 py-1.5 text-sm font-semibold rounded min-h-[44px] flex items-center transition-colors ${
              abaAtiva === 'todos'
                ? 'bg-unifeb-navy text-white'
                : 'text-unifeb-text-muted dark:text-unifeb-dark-text-muted hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-bg'
            }`}
          >
            Todos os grupos
          </button>
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setAbaAtiva('meus')}
              className={`px-3 py-1.5 text-sm font-semibold rounded min-h-[44px] flex items-center transition-colors ${
                abaAtiva === 'meus'
                  ? 'bg-unifeb-navy text-white'
                  : 'text-unifeb-text-muted dark:text-unifeb-dark-text-muted hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-bg'
              }`}
            >
              Meus grupos
            </button>
          )}
        </div>

        {/* Linha de inputs de busca e filtros */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          {/* Busca textual */}
          <div className="sm:col-span-6 relative">
            <label htmlFor="busca-grupo" className="sr-only">
              Pesquisar por nome, disciplina ou conteúdo
            </label>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-unifeb-text-muted" />
            <input
              id="busca-grupo"
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar por nome, disciplina ou conteúdo..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white placeholder-unifeb-text-muted focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white min-h-[32px] min-w-[32px] flex items-center justify-center"
                aria-label="Limpar termo de busca"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filtro por curso */}
          <div className="sm:col-span-3">
            <label htmlFor="filtro-curso" className="sr-only">
              Filtrar por curso
            </label>
            <select
              id="filtro-curso"
              value={cursoFiltro}
              onChange={(e) => setCursoFiltro(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
            >
              <option value="">Todos os cursos</option>
              {cursos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro por termo */}
          <div className="sm:col-span-3">
            <label htmlFor="filtro-semestre" className="sr-only">
              Filtrar por termo
            </label>
            <select
              id="filtro-semestre"
              value={semestreFiltro}
              onChange={(e) => setSemestreFiltro(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
            >
              <option value="">Todos os termos</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sem) => (
                <option key={sem} value={sem}>
                  {sem}º termo
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Indicador de filtros ativos */}
        {temFiltroAtivo && (
          <div className="flex items-center justify-between pt-2 border-t border-unifeb-border dark:border-unifeb-dark-border text-xs text-unifeb-text-muted">
            <span className="flex items-center space-x-1">
              <Filter className="w-3.5 h-3.5 text-unifeb-cyan" />
              <span>Filtros ativos aplicados na busca</span>
            </span>
            <button
              type="button"
              onClick={limparFiltros}
              className="text-unifeb-cyan hover:underline font-semibold"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      {/* Alerta de erro */}
      {erro && (
        <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg text-sm text-unifeb-error flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {/* Grade de grupos */}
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
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted max-w-md mx-auto leading-relaxed">
            {abaAtiva === 'meus'
              ? 'Explore todos os grupos de estudo disponíveis ou crie um grupo para reunir os colegas da sua turma.'
              : 'Não localizamos grupos com os critérios pesquisados. Tente ajustar a busca ou limpe os filtros.'}
          </p>

          <div className="pt-2 flex flex-wrap justify-center gap-2">
            {temFiltroAtivo && (
              <button
                type="button"
                onClick={limparFiltros}
                className="px-4 py-2 text-sm font-semibold bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-navy dark:text-white hover:bg-unifeb-cyan-subtle min-h-[44px]"
              >
                Limpar filtros
              </button>
            )}
            {isAuthenticated && (
              <Link
                to="/grupos/novo"
                className="px-4 py-2 text-sm font-semibold bg-unifeb-navy hover:bg-unifeb-navy-hover text-white rounded transition-colors min-h-[44px] flex items-center"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Criar grupo de estudo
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
                onClick={() => navigate(`/grupos/${grupo.id}`)}
                className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 flex flex-col justify-between hover:border-unifeb-cyan cursor-pointer transition-colors"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/grupos/${grupo.id}`);
                }}
              >
                <div>
                  {/* Tags do topo: Curso e Semestre */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    <span className="inline-block px-2 py-0.5 text-xs font-semibold bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-white border border-unifeb-border dark:border-unifeb-dark-border rounded">
                      {grupo.curso?.nome}
                    </span>
                    <span className="inline-block px-2 py-0.5 text-xs font-semibold bg-unifeb-cyan-subtle dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-unifeb-cyan border border-unifeb-cyan/20 rounded">
                      {grupo.semestre ? `${grupo.semestre}º termo` : 'Todos os termos'}
                    </span>
                    {grupo.is_membro && (
                      <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-unifeb-success-bg text-unifeb-success border border-green-200 rounded">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Membro
                      </span>
                    )}
                  </div>

                  {/* Nome do grupo */}
                  <h2 className="text-base font-bold text-unifeb-navy dark:text-white leading-snug">
                    {grupo.nome}
                  </h2>

                  {/* Disciplina */}
                  <div className="flex items-center space-x-1.5 text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1.5 font-medium">
                    <BookOpen className="w-4 h-4 text-unifeb-cyan shrink-0" />
                    <span>Disciplina: {grupo.disciplina}</span>
                  </div>

                  {/* Descrição resumida (mínimo 14px) */}
                  <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text mt-2.5 leading-relaxed line-clamp-2">
                    {grupo.descricao}
                  </p>
                </div>

                {/* Rodapé do cartão: membros e ação útil (Entrar/Sair) */}
                <div className="mt-4 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex items-center justify-between gap-2 text-sm">
                  <div className="flex items-center space-x-1.5 text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    <Users className="w-4 h-4 text-unifeb-navy dark:text-unifeb-cyan shrink-0" />
                    <span className="font-semibold text-unifeb-navy dark:text-white">
                      {grupo.total_membros}
                    </span>
                    <span>{grupo.total_membros === 1 ? 'membro' : 'membros'}</span>
                  </div>

                  <div>
                    {isAuthenticated && (
                      <button
                        type="button"
                        disabled={carregandoAcao}
                        onClick={(e) => alternarMembro(e, grupo.id, grupo.is_membro)}
                        className={`px-3.5 py-1.5 rounded font-semibold text-sm min-h-[44px] flex items-center space-x-1.5 transition-colors ${
                          grupo.is_membro
                            ? 'bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-text-muted hover:text-unifeb-error hover:border-red-300 border border-unifeb-border dark:border-unifeb-dark-border'
                            : 'bg-unifeb-navy hover:bg-unifeb-navy-hover text-white'
                        }`}
                        title={grupo.is_membro ? 'Sair do grupo' : 'Entrar no grupo'}
                      >
                        {carregandoAcao ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : grupo.is_membro ? (
                          <>
                            <UserMinus className="w-4 h-4" />
                            <span>Sair</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-4 h-4" />
                            <span>Entrar</span>
                          </>
                        )}
                      </button>
                    )}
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
