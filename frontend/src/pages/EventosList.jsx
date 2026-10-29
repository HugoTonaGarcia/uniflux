import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Search,
  Plus,
  MapPin,
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle,
  X,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';
import { formatarDataHora } from '../utils/date.js';

export default function EventosList() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [eventos, setEventos] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // Filtros
  const [busca, setBusca] = useState('');
  const [cursoFiltro, setCursoFiltro] = useState('');
  const [apenasMeus, setApenasMeus] = useState(false);
  const [ordem, setOrdem] = useState('data'); // 'data' | 'recentes' | 'confirmados'

  // Ação de alternar presença nos cartões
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

  const buscarEventos = useCallback(async () => {
    try {
      setCarregando(true);
      setErro('');

      const params = new URLSearchParams();
      if (busca.trim()) params.append('busca', busca.trim());
      if (cursoFiltro) params.append('curso_id', cursoFiltro);
      if (apenasMeus) params.append('apenas_meus', 'true');
      if (ordem) params.append('ordem', ordem);

      const query = params.toString() ? `?${params.toString()}` : '';
      const dados = await apiFetch(`/api/eventos${query}`);
      setEventos(dados || []);
    } catch (err) {
      setErro(err.message || 'Não foi possível carregar os eventos.');
    } finally {
      setCarregando(false);
    }
  }, [busca, cursoFiltro, apenasMeus, ordem]);

  useEffect(() => {
    buscarEventos();
  }, [buscarEventos]);

  const alternarPresenca = async (e, eventoId) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) return;

    try {
      setAcaoCarregando((prev) => ({ ...prev, [eventoId]: true }));
      const resposta = await apiFetch(`/api/eventos/${eventoId}/presenca`, {
        method: 'POST',
      });

      setEventos((prev) =>
        prev
          .map((ev) => {
            if (ev.id === eventoId) {
              return {
                ...ev,
                is_confirmado: resposta.is_confirmado,
                total_confirmados: resposta.total_confirmados,
              };
            }
            return ev;
          })
          .filter((ev) => (apenasMeus ? ev.is_confirmado || ev.is_criador : true))
      );
    } catch (err) {
      alert(err.message || 'Erro ao alterar presença no evento.');
    } finally {
      setAcaoCarregando((prev) => ({ ...prev, [eventoId]: false }));
    }
  };

  const limparFiltros = () => {
    setBusca('');
    setCursoFiltro('');
    setApenasMeus(false);
    setOrdem('data');
  };

  const temFiltroAtivo =
    busca.trim() !== '' || cursoFiltro !== '' || apenasMeus || ordem !== 'data';

  return (
    <div className="space-y-6 text-left">
      {/* Cabeçalho da página */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white">
            Eventos e palestras
          </h1>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
            Workshops, palestras e atividades acadêmicas com confirmação de presença.
          </p>
        </div>

        {isAuthenticated && (
          <Link
            to="/eventos/novo"
            className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center justify-center space-x-1.5 transition-colors min-h-[44px] shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Criar evento</span>
          </Link>
        )}
      </div>

      {/* Barra de filtros */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          {/* Busca textual */}
          <div className="sm:col-span-4 relative">
            <label htmlFor="busca-evento" className="sr-only">
              Pesquisar por título, descrição ou local
            </label>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-unifeb-text-muted" />
            <input
              id="busca-evento"
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar por título, descrição ou local..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white placeholder-unifeb-text-muted focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white min-h-[32px] min-w-[32px] flex items-center justify-center"
                aria-label="Limpar busca"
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

          {/* Seletor Ordenar por */}
          <div className="sm:col-span-3">
            <label htmlFor="ordem-eventos" className="sr-only">
              Ordenar eventos
            </label>
            <select
              id="ordem-eventos"
              value={ordem}
              onChange={(e) => setOrdem(e.target.value)}
              aria-label="Critério de ordenação de eventos"
              className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
            >
              <option value="data">Data (próximos primeiro)</option>
              <option value="recentes">Recém-criados</option>
              <option value="confirmados">Mais confirmados</option>
            </select>
          </div>

          {/* Toggle Só os meus */}
          <div className="sm:col-span-2 flex items-center">
            <label className="flex items-center space-x-2 text-sm font-semibold text-unifeb-text dark:text-white cursor-pointer select-none min-h-[44px]">
              <input
                type="checkbox"
                checked={apenasMeus}
                onChange={(e) => setApenasMeus(e.target.checked)}
                className="w-4 h-4 text-unifeb-navy rounded border-unifeb-border focus:ring-unifeb-cyan"
              />
              <span>Só os meus</span>
            </label>
          </div>
        </div>

        {temFiltroAtivo && (
          <div className="flex items-center justify-between pt-2 border-t border-unifeb-border dark:border-unifeb-dark-border text-xs text-unifeb-text-muted">
            <span>Filtros ativos aplicados na listagem de eventos</span>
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

      {erro && (
        <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg text-sm text-unifeb-error flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {/* Lista de eventos */}
      {carregando ? (
        <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-12 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-unifeb-cyan mx-auto mb-2" />
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Carregando eventos acadêmicos...
          </p>
        </div>
      ) : eventos.length === 0 ? (
        <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-10 text-center space-y-3">
          <Calendar className="w-10 h-10 text-unifeb-text-muted mx-auto stroke-1" />
          <h2 className="text-base font-bold text-unifeb-navy dark:text-white">
            Nenhum evento encontrado
          </h2>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted max-w-md mx-auto leading-relaxed">
            {temFiltroAtivo
              ? 'Nenhum evento corresponde aos critérios pesquisados. Tente ajustar a busca ou limpe os filtros.'
              : 'Não há novos eventos programados no momento. Seja o primeiro a criar um encontro ou palestra!'}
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
                to="/eventos/novo"
                className="px-4 py-2 text-sm font-semibold bg-unifeb-navy hover:bg-unifeb-navy-hover text-white rounded transition-colors min-h-[44px] flex items-center"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Criar evento
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {eventos.map((ev) => {
            const estaCarregandoAcao = acaoCarregando[ev.id];

            return (
              <div
                key={ev.id}
                onClick={() => navigate(`/eventos/${ev.id}`)}
                className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 flex flex-col justify-between hover:border-unifeb-cyan cursor-pointer transition-colors"
                role="button"
                tabIndex={0}
                aria-label={`Ver detalhes do evento: ${ev.titulo}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/eventos/${ev.id}`);
                }}
              >
                <div>
                  {/* Tags e status */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    <span className="inline-block px-2 py-0.5 text-xs font-semibold bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-white border border-unifeb-border dark:border-unifeb-dark-border rounded">
                      {ev.curso?.nome || 'Geral (Todos os cursos)'}
                    </span>
                    {ev.grupo && (
                      <span className="inline-block px-2 py-0.5 text-xs font-semibold bg-unifeb-cyan-subtle dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-unifeb-cyan border border-unifeb-cyan/20 rounded">
                        Grupo: {ev.grupo.nome}
                      </span>
                    )}
                    {ev.is_confirmado && (
                      <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-unifeb-success-bg text-unifeb-success border border-green-200 rounded">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Presença confirmada
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-1.5 text-xs font-semibold text-unifeb-cyan mb-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatarDataHora(ev.data_hora)}</span>
                  </div>

                  <h2 className="text-base font-bold text-unifeb-navy dark:text-white leading-snug">
                    {ev.titulo}
                  </h2>

                  <div className="flex items-center space-x-1.5 text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-2 font-medium">
                    <MapPin className="w-4 h-4 text-unifeb-text-muted shrink-0" />
                    <span>{ev.local}</span>
                  </div>

                  <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text mt-2.5 leading-relaxed line-clamp-2">
                    {ev.descricao}
                  </p>
                </div>

                {/* Rodapé do cartão: confirmados e ação útil de presença */}
                <div className="mt-4 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex items-center justify-between gap-2 text-sm">
                  <div className="flex items-center space-x-1.5 text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    <Users className="w-4 h-4 text-unifeb-navy dark:text-unifeb-cyan shrink-0" />
                    <span className="font-semibold text-unifeb-navy dark:text-white">
                      {ev.total_confirmados}
                    </span>
                    <span>{ev.total_confirmados === 1 ? 'confirmado' : 'confirmados'}</span>
                  </div>

                  <div>
                    {isAuthenticated && (
                      <button
                        type="button"
                        disabled={estaCarregandoAcao}
                        onClick={(e) => alternarPresenca(e, ev.id)}
                        className={`px-3.5 py-1.5 rounded font-semibold text-sm min-h-[44px] flex items-center space-x-1.5 transition-colors ${
                          ev.is_confirmado
                            ? 'bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-success border border-green-300 dark:border-green-800 hover:bg-red-50 hover:text-unifeb-error hover:border-red-300'
                            : 'bg-unifeb-navy hover:bg-unifeb-navy-hover text-white'
                        }`}
                        aria-label={ev.is_confirmado ? `Presença confirmada no evento ${ev.titulo}. Clique para alterar.` : `Confirmar presença no evento ${ev.titulo}`}
                        title={ev.is_confirmado ? 'Clique para cancelar presença' : 'Confirmar presença'}
                      >
                        {estaCarregandoAcao ? (
                          <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                        ) : ev.is_confirmado ? (
                          <span className="inline-flex items-center">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            Presença confirmada
                          </span>
                        ) : (
                          <span>Confirmar presença</span>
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
