import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Calendar,
  BookOpen,
  ArrowRight,
  UserPlus,
  Loader2,
  CheckCircle2,
  MapPin,
  Clock,
  Bell,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';
import Avatar from '../components/common/Avatar.jsx';
import SeloPapel from '../components/common/SeloPapel.jsx';
import { formatarDataHora } from '../utils/date.js';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [dadosHome, setDadosHome] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [acaoGrupoCarregando, setAcaoGrupoCarregando] = useState({});

  const carregarDadosHome = useCallback(async () => {
    try {
      setCarregando(true);
      const dados = await apiFetch('/api/sugestoes');
      setDadosHome(dados);
    } catch (err) {
      console.error('Erro ao carregar dados da página inicial:', err);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarDadosHome();
  }, [carregarDadosHome]);

  const primeiroNome = user?.nome ? user.nome.trim().split(' ')[0] : 'Estudante';

  // Entrar diretamente em grupo sugerido
  const handleEntrarGrupo = async (e, grupoId) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      setAcaoGrupoCarregando((prev) => ({ ...prev, [grupoId]: true }));
      await apiFetch(`/api/grupos/${grupoId}/entrar`, { method: 'POST' });
      await carregarDadosHome();
    } catch (err) {
      alert(err.message || 'Erro ao entrar no grupo.');
    } finally {
      setAcaoGrupoCarregando((prev) => ({ ...prev, [grupoId]: false }));
    }
  };

  return (
    <div className="space-y-8 text-left">
      {/* Cabeçalho simplificado com saudação curta e dados do aluno */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <Avatar avatar={user?.avatar} nome={user?.nome} tamanho="lg" />
            <div>
              <div className="flex items-center flex-wrap gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-unifeb-navy dark:text-white">
                  Olá, {primeiroNome}
                </h1>
                <SeloPapel papel={user?.papel} />
              </div>
              <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
                {user?.papel === 'admin'
                  ? 'Painel institucional'
                  : user?.papel === 'professor'
                  ? `Docente • ${user?.curso?.nome}`
                  : `${user?.curso?.nome} • ${user?.semestre}º termo`}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Link
              to="/grupos/novo"
              className="px-4 py-2 text-sm font-semibold bg-unifeb-navy hover:bg-unifeb-navy-hover text-white rounded transition-colors min-h-[44px] flex items-center justify-center"
            >
              Criar grupo de estudo
            </Link>
          </div>
        </div>
      </div>

      {carregando ? (
        <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-12 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-unifeb-cyan mx-auto mb-2" />
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Carregando seus grupos e eventos...
          </p>
        </div>
      ) : (
        <>
          {/* Seção 1: Grupos para o seu curso */}
          <section className="space-y-3" aria-labelledby="secao-grupos-curso">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="secao-grupos-curso"
                  className="text-lg font-bold text-unifeb-navy dark:text-white"
                >
                  Grupos para o seu curso
                </h2>
                <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                  Recomendações com base na sua turma de {user?.curso?.nome}.
                </p>
              </div>

              <Link
                to="/grupos"
                className="text-sm font-semibold text-unifeb-cyan hover:underline flex items-center space-x-1 shrink-0 min-h-[44px]"
              >
                <span>Ver todos</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {dadosHome?.grupos_sugeridos?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {dadosHome.grupos_sugeridos.map((grupo) => {
                  const entrando = acaoGrupoCarregando[grupo.id];

                  return (
                    <div
                      key={grupo.id}
                      onClick={() => navigate(`/grupos/${grupo.id}`)}
                      className="p-5 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg flex flex-col justify-between hover:border-unifeb-cyan cursor-pointer transition-colors"
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') navigate(`/grupos/${grupo.id}`);
                      }}
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-unifeb-text-muted mb-2">
                          <span className="font-semibold text-unifeb-navy dark:text-white bg-unifeb-surface dark:bg-unifeb-dark-bg px-2 py-0.5 rounded border border-unifeb-border dark:border-unifeb-dark-border">
                            {grupo.semestre ? `${grupo.semestre}º termo` : 'Todos os termos'}
                          </span>
                          <span>
                            {grupo.total_membros} {grupo.total_membros === 1 ? 'membro' : 'membros'}
                          </span>
                        </div>

                        <h3 className="font-bold text-base text-unifeb-navy dark:text-white leading-snug">
                          {grupo.nome}
                        </h3>

                        <div className="flex items-center space-x-1.5 text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1.5 font-medium">
                          <BookOpen className="w-4 h-4 text-unifeb-cyan shrink-0" />
                          <span className="truncate">{grupo.disciplina}</span>
                        </div>

                        <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text mt-2.5 line-clamp-2 leading-relaxed">
                          {grupo.descricao}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex items-center justify-between">
                        <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                          Clique para ver detalhes
                        </span>

                        <button
                          type="button"
                          disabled={entrando}
                          onClick={(e) => handleEntrarGrupo(e, grupo.id)}
                          className="px-3.5 py-1.5 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center space-x-1.5 transition-colors min-h-[44px]"
                        >
                          {entrando ? (
                            <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                          ) : (
                            <>
                              <UserPlus className="w-4 h-4" />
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
              <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                Você já participa de todos os grupos recomendados para o seu curso e termo.
              </div>
            )}
          </section>

          {/* Seção 2: Meus grupos */}
          {dadosHome?.meus_grupos?.length > 0 && (
            <section className="space-y-3" aria-labelledby="secao-meus-grupos">
              <div className="flex items-center justify-between">
                <div>
                  <h2
                    id="secao-meus-grupos"
                    className="text-lg font-bold text-unifeb-navy dark:text-white"
                  >
                    Meus grupos
                  </h2>
                  <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    Grupos em que você participa ativamente.
                  </p>
                </div>

                <Link
                  to="/grupos"
                  className="text-sm font-semibold text-unifeb-cyan hover:underline flex items-center space-x-1 shrink-0 min-h-[44px]"
                >
                  <span>Gerenciar grupos</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {dadosHome.meus_grupos.map((g) => (
                  <div
                    key={g.id}
                    onClick={() => navigate(`/grupos/${g.id}`)}
                    className="p-4 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg hover:border-unifeb-cyan cursor-pointer transition-colors"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') navigate(`/grupos/${g.id}`);
                    }}
                  >
                    <div className="flex items-center justify-between text-xs text-unifeb-text-muted mb-1.5">
                      <span className="font-semibold text-unifeb-cyan">{g.disciplina}</span>
                      <span>
                        {g.total_membros} {g.total_membros === 1 ? 'membro' : 'membros'}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-unifeb-navy dark:text-white truncate">
                      {g.nome}
                    </h3>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Seção 3: Eventos para você (Etapa 3 - Requisito D) */}
          <section className="space-y-3" aria-labelledby="secao-eventos-voce">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="secao-eventos-voce"
                  className="text-lg font-bold text-unifeb-navy dark:text-white"
                >
                  Eventos para você
                </h2>
                <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                  Atividades e palestras futuras recomendadas para a sua graduação.
                </p>
              </div>

              <Link
                to="/eventos"
                className="text-sm font-semibold text-unifeb-cyan hover:underline flex items-center space-x-1 shrink-0 min-h-[44px]"
              >
                <span>Ver todos os eventos</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {dadosHome?.eventos_para_voce?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {dadosHome.eventos_para_voce.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => navigate(`/eventos/${ev.id}`)}
                    className="p-5 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg hover:border-unifeb-cyan cursor-pointer transition-colors flex flex-col justify-between"
                    role="button"
                    tabIndex={0}
                    aria-label={`Ver detalhes do evento: ${ev.titulo}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') navigate(`/eventos/${ev.id}`);
                    }}
                  >
                    <div>
                      <div className="flex items-center space-x-2 text-xs font-semibold text-unifeb-cyan mb-2">
                        <Calendar className="w-4 h-4 shrink-0" />
                        <span>{formatarDataHora(ev.data_hora)}</span>
                      </div>

                      <h3 className="font-bold text-base text-unifeb-navy dark:text-white leading-snug">
                        {ev.titulo}
                      </h3>

                      <div className="flex items-center space-x-1.5 text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-2">
                        <MapPin className="w-4 h-4 shrink-0 text-unifeb-text-muted" />
                        <span className="truncate">{ev.local}</span>
                      </div>

                      <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text mt-2 line-clamp-2 leading-relaxed">
                        {ev.descricao}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex items-center justify-between text-sm">
                      <span className="text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                        {ev.total_confirmados} {ev.total_confirmados === 1 ? 'confirmado' : 'confirmados'}
                      </span>
                      {ev.is_confirmado ? (
                        <span className="text-unifeb-success font-semibold inline-flex items-center">
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          Presença confirmada
                        </span>
                      ) : (
                        <span className="text-unifeb-cyan font-semibold hover:underline">
                          Confirmar presença
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                Nenhum novo evento futuro pendente de confirmação no momento.
              </div>
            )}
          </section>

          {/* Seção 4: Meus próximos eventos (Etapa 3 - Requisito D) */}
          {dadosHome?.meus_proximos_eventos?.length > 0 && (
            <section className="space-y-3" aria-labelledby="secao-meus-eventos">
              <div className="flex items-center justify-between">
                <div>
                  <h2
                    id="secao-meus-eventos"
                    className="text-lg font-bold text-unifeb-navy dark:text-white"
                  >
                    Meus próximos eventos
                  </h2>
                  <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    Atividades em que você confirmou presença ou é o organizador.
                  </p>
                </div>

                <Link
                  to="/eventos"
                  className="text-sm font-semibold text-unifeb-cyan hover:underline flex items-center space-x-1 shrink-0 min-h-[44px]"
                >
                  <span>Ver todos</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {dadosHome.meus_proximos_eventos.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => navigate(`/eventos/${ev.id}`)}
                    className="p-5 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg hover:border-unifeb-cyan cursor-pointer transition-colors"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') navigate(`/eventos/${ev.id}`);
                    }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2 text-xs font-semibold text-unifeb-cyan">
                        <Clock className="w-4 h-4" />
                        <span>{formatarDataHora(ev.data_hora)}</span>
                      </div>
                      <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-unifeb-success-bg text-unifeb-success border border-green-200 rounded">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Presença confirmada
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-unifeb-navy dark:text-white leading-snug">
                      {ev.titulo}
                    </h3>

                    <div className="flex items-center space-x-1.5 text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-2">
                      <MapPin className="w-4 h-4 shrink-0 text-unifeb-text-muted" />
                      <span className="truncate">{ev.local}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Seção 5: Últimos avisos (Etapa 4 - Requisito A) */}
          <section className="space-y-3" aria-labelledby="secao-ultimos-avisos">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="secao-ultimos-avisos"
                  className="text-lg font-bold text-unifeb-navy dark:text-white"
                >
                  Últimos avisos
                </h2>
                <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                  Comunicados recentes para o seu curso e termo.
                </p>
              </div>

              <Link
                to="/mural"
                className="text-sm font-semibold text-unifeb-cyan hover:underline flex items-center space-x-1 shrink-0 min-h-[44px]"
              >
                <span>Ver todos no mural</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {dadosHome?.ultimos_avisos?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {dadosHome.ultimos_avisos.map((av) => (
                  <div
                    key={av.id}
                    onClick={() => navigate('/mural')}
                    className="p-5 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg hover:border-unifeb-cyan cursor-pointer transition-colors flex flex-col justify-between"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') navigate('/mural');
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-unifeb-text-muted mb-2">
                        <span className="font-semibold text-unifeb-navy dark:text-white bg-unifeb-surface dark:bg-unifeb-dark-bg px-2 py-0.5 rounded border border-unifeb-border dark:border-unifeb-dark-border">
                          {av.semestre ? `${av.semestre}º termo` : 'Todos os termos'}
                        </span>
                        <span>{formatarDataHora(av.criado_em)}</span>
                      </div>

                      <h3 className="font-bold text-base text-unifeb-navy dark:text-white leading-snug line-clamp-2">
                        {av.titulo}
                      </h3>

                      <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text mt-2 line-clamp-3 leading-relaxed">
                        {av.texto}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex items-center space-x-2 text-xs">
                      <Avatar avatar={av.autor?.avatar} nome={av.autor?.nome} tamanho="sm" />
                      <span className="font-semibold text-unifeb-navy dark:text-white truncate">
                        {av.autor?.nome}
                      </span>
                      <SeloPapel papel={av.autor?.papel} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                Nenhum aviso publicado recentemente para o seu curso e termo.
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
