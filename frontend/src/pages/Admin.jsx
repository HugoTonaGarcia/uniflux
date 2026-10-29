import React, { useState, useEffect, useId, useCallback } from 'react';
import {
  Shield,
  HelpCircle,
  MapPin,
  Search,
  Eye,
  EyeOff,
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
  FolderOpen,
  Calendar,
  MessageSquare,
  FileText,
  Bell,
  RefreshCw,
  Users,
} from 'lucide-react';
import { apiFetch } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import AbaErrorBoundary from '../components/common/AbaErrorBoundary.jsx';
import Avatar from '../components/common/Avatar.jsx';
import SeloPapel from '../components/common/SeloPapel.jsx';
import DuvidasAlunos from '../components/guia/DuvidasAlunos.jsx';
import { MAPA_BLOCOS } from '../data/mapaBlocos.js';
import { formatarDataHora } from '../utils/date.js';

export default function Admin() {
  const { isAdmin } = useAuth();
  const [abaAtiva, setAbaAtiva] = useState(() => (isAdmin ? 'moderacao' : 'avisos'));
  const [alerta, setAlerta] = useState(null);

  useEffect(() => {
    if (!isAdmin && (abaAtiva === 'moderacao' || abaAtiva === 'usuarios')) {
      setAbaAtiva('avisos');
    }
  }, [isAdmin, abaAtiva]);

  const exibirAlerta = useCallback((texto, tipo = 'sucesso') => {
    setAlerta({ tipo, texto });
    setTimeout(() => {
      setAlerta(null);
    }, 4500);
  }, []);

  return (
    <div className="space-y-6 text-left">
      {/* Cabeçalho da Página */}
      <div className="border-b border-unifeb-border dark:border-unifeb-dark-border pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-unifeb-navy dark:text-white">
              Painel administrativo
            </h1>
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
              {isAdmin
                ? 'Controle institucional de moderação, avisos, FAQ, serviços, dúvidas e papéis de usuários.'
                : 'Publicação de avisos oficiais, gestão do FAQ e serviços e atendimento às dúvidas dos alunos.'}
            </p>
          </div>
        </div>

        {/* Abas Principais (Professor vê apenas: Avisos, Gestão do FAQ, Serviços e Dúvidas; Admin vê todas + Usuários) */}
        <div
          className="flex flex-wrap gap-2 mt-6 pb-1"
          role="tablist"
          aria-label="Abas do painel administrativo"
        >
          {isAdmin && (
            <button
              type="button"
              role="tab"
              aria-selected={abaAtiva === 'moderacao'}
              onClick={() => setAbaAtiva('moderacao')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap min-h-[44px] ${
                abaAtiva === 'moderacao'
                  ? 'bg-unifeb-navy dark:bg-unifeb-cyan text-white dark:text-unifeb-navy shadow-sm'
                  : 'bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-unifeb-dark-text hover:text-unifeb-navy dark:hover:text-white border border-unifeb-border dark:border-unifeb-dark-border'
              }`}
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span>Moderação</span>
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'avisos'}
            onClick={() => setAbaAtiva('avisos')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap min-h-[44px] ${
              abaAtiva === 'avisos'
                ? 'bg-unifeb-navy dark:bg-unifeb-cyan text-white dark:text-unifeb-navy shadow-sm'
                : 'bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-unifeb-dark-text hover:text-unifeb-navy dark:hover:text-white border border-unifeb-border dark:border-unifeb-dark-border'
            }`}
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            <span>Avisos</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'faq'}
            onClick={() => setAbaAtiva('faq')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap min-h-[44px] ${
              abaAtiva === 'faq'
                ? 'bg-unifeb-navy dark:bg-unifeb-cyan text-white dark:text-unifeb-navy shadow-sm'
                : 'bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-unifeb-dark-text hover:text-unifeb-navy dark:hover:text-white border border-unifeb-border dark:border-unifeb-dark-border'
            }`}
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>Gestão do FAQ</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'servicos'}
            onClick={() => setAbaAtiva('servicos')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap min-h-[44px] ${
              abaAtiva === 'servicos'
                ? 'bg-unifeb-navy dark:bg-unifeb-cyan text-white dark:text-unifeb-navy shadow-sm'
                : 'bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-unifeb-dark-text hover:text-unifeb-navy dark:hover:text-white border border-unifeb-border dark:border-unifeb-dark-border'
            }`}
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
            <span>Serviços</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'duvidas'}
            onClick={() => setAbaAtiva('duvidas')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap min-h-[44px] ${
              abaAtiva === 'duvidas'
                ? 'bg-unifeb-navy dark:bg-unifeb-cyan text-white dark:text-unifeb-navy shadow-sm'
                : 'bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-unifeb-dark-text hover:text-unifeb-navy dark:hover:text-white border border-unifeb-border dark:border-unifeb-dark-border'
            }`}
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span>Dúvidas</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              role="tab"
              aria-selected={abaAtiva === 'usuarios'}
              onClick={() => setAbaAtiva('usuarios')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap min-h-[44px] ${
                abaAtiva === 'usuarios'
                  ? 'bg-unifeb-navy dark:bg-unifeb-cyan text-white dark:text-unifeb-navy shadow-sm'
                  : 'bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-unifeb-dark-text hover:text-unifeb-navy dark:hover:text-white border border-unifeb-border dark:border-unifeb-dark-border'
              }`}
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Usuários</span>
            </button>
          )}
        </div>
      </div>

      {/* Notificação / Alerta */}
      {alerta && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-center justify-between p-4 rounded-xl border text-sm font-medium ${
            alerta.tipo === 'sucesso'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100 border-emerald-300 dark:border-emerald-700'
              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-100 border-rose-300 dark:border-rose-700'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {alerta.tipo === 'sucesso' ? (
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <span>{alerta.texto}</span>
          </div>
          <button
            type="button"
            onClick={() => setAlerta(null)}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Fechar notificação"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Conteúdo da Aba Selecionada com ErrorBoundary por aba */}
      {isAdmin && abaAtiva === 'moderacao' && (
        <AbaErrorBoundary key="moderacao" nome="SecaoModeracao">
          <SecaoModeracao onNotificar={exibirAlerta} />
        </AbaErrorBoundary>
      )}
      {abaAtiva === 'avisos' && (
        <AbaErrorBoundary key="avisos" nome="SecaoAvisosAdmin">
          <SecaoAvisosAdmin onNotificar={exibirAlerta} />
        </AbaErrorBoundary>
      )}
      {abaAtiva === 'faq' && (
        <AbaErrorBoundary key="faq" nome="SecaoFaq">
          <SecaoFaq onNotificar={exibirAlerta} />
        </AbaErrorBoundary>
      )}
      {abaAtiva === 'servicos' && (
        <AbaErrorBoundary key="servicos" nome="SecaoServicos">
          <SecaoServicos onNotificar={exibirAlerta} />
        </AbaErrorBoundary>
      )}
      {abaAtiva === 'duvidas' && (
        <AbaErrorBoundary key="duvidas" nome="SecaoDuvidasAdmin">
          <SecaoDuvidasAdmin onNotificar={exibirAlerta} />
        </AbaErrorBoundary>
      )}
      {isAdmin && abaAtiva === 'usuarios' && (
        <AbaErrorBoundary key="usuarios" nome="SecaoUsuarios">
          <SecaoUsuarios onNotificar={exibirAlerta} />
        </AbaErrorBoundary>
      )}
    </div>
  );
}

// =========================================================================
// 1. SEÇÃO DE MODERAÇÃO GERAL (EXCLUSIVA DO ADMIN)
// =========================================================================

function SecaoModeracao({ onNotificar }) {
  const [subAba, setSubAba] = useState('grupos'); // 'grupos' | 'recursos' | 'eventos' | 'avisos' | 'duvidas' | 'comentarios'
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [processandoId, setProcessandoId] = useState(null);

  const carregarItens = useCallback(async () => {
    setCarregando(true);
    try {
      const query = busca.trim() ? `?busca=${encodeURIComponent(busca.trim())}` : '';
      const dados = await apiFetch(`/api/admin/moderacao/${subAba}${query}`);
      const lista = Array.isArray(dados)
        ? dados
        : Array.isArray(dados?.itens)
          ? dados.itens
          : Array.isArray(dados?.[subAba])
            ? dados[subAba]
            : [];
      setItens(lista);
    } catch (err) {
      console.error(`Erro ao carregar itens de moderação (${subAba}):`, err);
      setItens([]);
      onNotificar(`Não foi possível carregar os itens de ${subAba}.`, 'erro');
    } finally {
      setCarregando(false);
    }
  }, [subAba, busca, onNotificar]);

  useEffect(() => {
    carregarItens();
  }, [carregarItens]);

  const toggleVisibilidade = async (item) => {
    const novoStatus = !item.oculto;
    setProcessandoId(item.id);

    try {
      const resp = await apiFetch(`/api/admin/moderacao/${subAba}/${item.id}/ocultar`, {
        method: 'PATCH',
        body: JSON.stringify({ oculto: novoStatus }),
      });

      setItens((prev) =>
        (Array.isArray(prev) ? prev : []).map((i) =>
          i.id === item.id ? { ...i, oculto: resp.oculto } : i
        )
      );
      onNotificar(resp.mensagem || 'Status atualizado com sucesso.', 'sucesso');
    } catch (err) {
      console.error(`Erro ao alternar visibilidade de ${subAba}:`, err);
      onNotificar(err.message || 'Erro ao modificar visibilidade do item.', 'erro');
    } finally {
      setProcessandoId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-abas de Moderação */}
      <div className="flex flex-wrap gap-2 border-b border-unifeb-border dark:border-unifeb-dark-border pb-3">
        {[
          { id: 'grupos', label: 'Grupos', icon: FolderOpen },
          { id: 'recursos', label: 'Recursos', icon: FileText },
          { id: 'eventos', label: 'Eventos', icon: Calendar },
          { id: 'avisos', label: 'Avisos', icon: Bell },
          { id: 'duvidas', label: 'Dúvidas', icon: HelpCircle },
          { id: 'comentarios', label: 'Comentários', icon: MessageSquare },
        ].map((sub) => {
          const Icone = sub.icon;
          const ativo = subAba === sub.id;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => {
                setSubAba(sub.id);
                setBusca('');
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors min-h-[44px] ${
                ativo
                  ? 'bg-unifeb-navy dark:bg-unifeb-cyan text-white dark:text-unifeb-navy font-bold'
                  : 'bg-unifeb-surface dark:bg-unifeb-dark-card text-unifeb-text dark:text-unifeb-dark-text-muted hover:text-unifeb-navy dark:hover:text-white border border-unifeb-border dark:border-unifeb-dark-border'
              }`}
            >
              <Icone className="w-4 h-4" aria-hidden="true" />
              <span>{sub.label}</span>
            </button>
          );
        })}
      </div>

      {/* Barra de Busca e Recarregar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-unifeb-text-muted dark:text-unifeb-dark-text-muted" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={`Buscar em ${subAba}...`}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
          />
        </div>
        <button
          type="button"
          onClick={carregarItens}
          disabled={carregando}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-white text-sm font-semibold hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-border/40 transition-colors min-h-[44px]"
          aria-label="Atualizar lista"
        >
          <RefreshCw className={`w-4 h-4 ${carregando ? 'animate-spin' : ''}`} />
          <span>Atualizar</span>
        </button>
      </div>

      {/* Listagem */}
      <AbaErrorBoundary key={subAba} nome={`Moderação (${subAba})`}>
        {carregando ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-unifeb-cyan mb-3" />
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
              Carregando itens para moderação...
            </p>
          </div>
        ) : itens.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-unifeb-dark-card rounded-2xl border border-unifeb-border dark:border-unifeb-dark-border">
            <Shield className="w-10 h-10 mx-auto text-unifeb-text-muted/50 dark:text-unifeb-dark-text-muted/50 mb-3" />
            <p className="text-base font-semibold text-unifeb-navy dark:text-white">
              Nenhum item encontrado
            </p>
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
              {busca ? 'Tente ajustar os termos da sua pesquisa.' : 'Não há registros nesta categoria no momento.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {itens.map((item) => {
              const isOculto = item.oculto;
              const emProcesso = processandoId === item.id;
              const dataRegistro = item.criado_em || item.criada_em;

              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isOculto
                      ? 'bg-amber-500/10 dark:bg-amber-500/15 border-amber-300 dark:border-amber-700/60'
                      : 'bg-white dark:bg-unifeb-dark-card border-unifeb-border dark:border-unifeb-dark-border'
                  }`}
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {isOculto ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-300/60 dark:border-amber-700/60">
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          Oculto para alunos
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-700/60">
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Visível
                        </span>
                      )}

                      {(subAba === 'grupos' || subAba === 'duvidas' || subAba === 'avisos') &&
                        item.curso?.nome && (
                          <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                            • {item.curso.nome}
                          </span>
                        )}
                      {subAba === 'recursos' && item.grupo?.nome && (
                        <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                          • Grupo: {item.grupo.nome}
                        </span>
                      )}
                      {subAba === 'eventos' && item.local && (
                        <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                          • Local: {item.local}
                        </span>
                      )}
                      {subAba === 'comentarios' && (
                        <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                          •{' '}
                          {item.grupo
                            ? `Grupo: ${item.grupo.nome}`
                            : item.evento
                              ? `Evento: ${item.evento.titulo}`
                              : item.duvida
                                ? `Dúvida: ${item.duvida.titulo}`
                                : 'Comentário'}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-unifeb-navy dark:text-white truncate">
                      {item.nome ||
                        item.titulo ||
                        (item.texto ? item.texto.substring(0, 100) : 'Item sem título')}
                    </h3>

                    {(item.descricao || item.texto) && (
                      <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text-muted line-clamp-2">
                        {item.descricao || item.texto}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted pt-1">
                      {item.criador?.nome && (
                        <span className="inline-flex items-center gap-1.5">
                          Criado por: {item.criador.nome}
                          <SeloPapel papel={item.criador.papel} />
                        </span>
                      )}
                      {item.autor?.nome && (
                        <span className="inline-flex items-center gap-1.5">
                          Autor: {item.autor.nome}
                          <SeloPapel papel={item.autor.papel} />
                        </span>
                      )}
                      {dataRegistro && (
                        <span>
                          em {new Date(dataRegistro).toLocaleDateString('pt-BR')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 md:self-center flex-shrink-0 pt-2 md:pt-0">
                    <button
                      type="button"
                      disabled={emProcesso}
                      onClick={() => toggleVisibilidade(item)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all min-h-[44px] ${
                        isOculto
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-amber-600 hover:bg-amber-700 text-white'
                      }`}
                    >
                      {emProcesso ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isOculto ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Reexibir para alunos</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Ocultar item</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AbaErrorBoundary>
    </div>
  );
}

// =========================================================================
// 2. SEÇÃO DE AVISOS (PROFESSOR E ADMIN)
// =========================================================================

function SecaoAvisosAdmin({ onNotificar }) {
  const { user, isAdmin } = useAuth();
  const [avisos, setAvisos] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // Campos de novo aviso
  const [titulo, setTitulo] = useState('');
  const [texto, setTexto] = useState('');
  const [cursoId, setCursoId] = useState(user?.curso_id ? String(user.curso_id) : '');
  const [semestre, setSemestre] = useState('');
  const [erroForm, setErroForm] = useState('');

  useEffect(() => {
    apiFetch('/api/cursos')
      .then((dados) => {
        const lista = Array.isArray(dados) ? dados : [];
        setCursos(lista);
        if (!cursoId && lista[0]?.id) {
          setCursoId(String(lista[0].id));
        }
      })
      .catch((err) => console.error('Erro ao carregar cursos:', err));
  }, [cursoId]);

  const carregarAvisos = useCallback(async () => {
    setCarregando(true);
    try {
      const query = busca.trim() ? `?busca=${encodeURIComponent(busca.trim())}` : '';
      const dados = await apiFetch(`/api/admin/moderacao/avisos${query}`);
      const lista = Array.isArray(dados) ? dados : [];
      // Alunos/professores veem os avisos não ocultos (admin vê todos)
      setAvisos(isAdmin ? lista : lista.filter((a) => !a.oculto));
    } catch (err) {
      onNotificar(err.message || 'Erro ao carregar avisos.', 'erro');
    } finally {
      setCarregando(false);
    }
  }, [busca, isAdmin, onNotificar]);

  useEffect(() => {
    carregarAvisos();
  }, [carregarAvisos]);

  const handlePublicarAviso = async (e) => {
    e.preventDefault();
    setErroForm('');

    if (titulo.trim().length < 3 || titulo.trim().length > 100) {
      setErroForm('O título deve ter entre 3 e 100 caracteres.');
      return;
    }
    if (texto.trim().length < 5 || texto.trim().length > 1000) {
      setErroForm('O texto deve ter entre 5 e 1000 caracteres.');
      return;
    }
    if (!cursoId) {
      setErroForm('Selecione o curso de destino.');
      return;
    }

    try {
      setSalvando(true);
      await apiFetch('/api/avisos', {
        method: 'POST',
        body: JSON.stringify({
          titulo: titulo.trim(),
          texto: texto.trim(),
          curso_id: Number(cursoId),
          semestre: semestre ? Number(semestre) : null,
        }),
      });
      setModalAberto(false);
      setTitulo('');
      setTexto('');
      setSemestre('');
      onNotificar('Aviso oficial publicado com sucesso.', 'sucesso');
      carregarAvisos();
    } catch (err) {
      setErroForm(err.message || 'Erro ao publicar aviso.');
    } finally {
      setSalvando(false);
    }
  };

  const handleApagarAviso = async (av) => {
    if (!window.confirm(`Deseja apagar o aviso "${av.titulo}"?`)) return;
    try {
      await apiFetch(`/api/avisos/${av.id}`, { method: 'DELETE' });
      onNotificar('Aviso removido com sucesso.', 'sucesso');
      carregarAvisos();
    } catch (err) {
      onNotificar(err.message || 'Não foi possível apagar este aviso.', 'erro');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-unifeb-text-muted dark:text-unifeb-dark-text-muted" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar avisos publicados..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setErroForm('');
            setModalAberto(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-unifeb-navy hover:bg-unifeb-navy-hover dark:bg-unifeb-cyan dark:hover:bg-unifeb-cyan-hover text-white dark:text-unifeb-navy text-sm font-semibold transition-all min-h-[44px] flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Publicar aviso oficial</span>
        </button>
      </div>

      {carregando ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-unifeb-cyan mb-3" />
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Carregando avisos...
          </p>
        </div>
      ) : avisos.length === 0 ? (
        <div className="p-8 text-center bg-white dark:bg-unifeb-dark-card rounded-2xl border border-unifeb-border dark:border-unifeb-dark-border">
          <Bell className="w-10 h-10 mx-auto text-unifeb-text-muted/50 mb-3" />
          <p className="text-base font-semibold text-unifeb-navy dark:text-white">
            Nenhum aviso encontrado
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {avisos.map((av) => {
            const podeApagar = av.autor?.id === user?.id || isAdmin;
            return (
              <div
                key={av.id}
                className="p-5 rounded-xl border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-card flex flex-col md:flex-row md:items-start justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-unifeb-cyan bg-unifeb-cyan/10 dark:bg-unifeb-cyan/20 px-2.5 py-0.5 rounded">
                      {av.curso?.nome}
                    </span>
                    <span className="font-semibold text-unifeb-navy dark:text-white bg-unifeb-surface dark:bg-unifeb-dark-bg px-2.5 py-0.5 rounded border border-unifeb-border dark:border-unifeb-dark-border">
                      {av.semestre ? `${av.semestre}º termo` : 'Todos os termos'}
                    </span>
                    <span className="text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                      • {formatarDataHora(av.criado_em)}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-unifeb-navy dark:text-white">
                    {av.titulo}
                  </h3>

                  <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text-muted whitespace-pre-line">
                    {av.texto}
                  </p>

                  <div className="flex items-center gap-2 pt-1 text-xs">
                    <span className="font-semibold text-unifeb-navy dark:text-white">
                      {av.autor?.nome}
                    </span>
                    <SeloPapel papel={av.autor?.papel} />
                  </div>
                </div>

                {podeApagar && (
                  <button
                    type="button"
                    onClick={() => handleApagarAviso(av)}
                    className="p-2 rounded-xl text-unifeb-error hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                    title="Apagar aviso"
                    aria-label={`Apagar aviso: ${av.titulo}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modalAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-aviso-admin"
        >
          <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-xl w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-unifeb-border dark:border-unifeb-dark-border">
              <h2
                id="titulo-modal-aviso-admin"
                className="text-lg font-bold text-unifeb-navy dark:text-white"
              >
                Publicar aviso oficial
              </h2>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="p-1.5 rounded-lg text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Fechar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {erroForm && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-sm">
                {erroForm}
              </div>
            )}

            <form onSubmit={handlePublicarAviso} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                    Curso de destino
                  </label>
                  <select
                    value={cursoId}
                    onChange={(e) => setCursoId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white min-h-[44px]"
                    required
                  >
                    {cursos.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                    Termo (opcional)
                  </label>
                  <select
                    value={semestre}
                    onChange={(e) => setSemestre(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white min-h-[44px]"
                  >
                    <option value="">Todos os termos</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => (
                      <option key={t} value={String(t)}>
                        {t}º termo
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                  Título do aviso
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white min-h-[44px]"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                  Mensagem completa
                </label>
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  className="w-full p-3 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white resize-y"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="px-4 py-2 text-sm font-semibold rounded-lg text-unifeb-text dark:text-unifeb-dark-text-muted min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-bold min-h-[44px]"
                >
                  {salvando && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Publicar aviso</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 3. SEÇÃO DE GESTÃO DO FAQ (PROFESSOR E ADMIN)
// =========================================================================

function SecaoFaq({ onNotificar }) {
  const [itens, setItens] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);

  const [modalAberto, setModalAberto] = useState(false);
  const [itemEdicao, setItemEdicao] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [itemExclusao, setItemExclusao] = useState(null);

  const carregarFaq = useCallback(async () => {
    setCarregando(true);
    try {
      const params = new URLSearchParams();
      if (busca.trim()) params.append('busca', busca.trim());
      if (categoriaFiltro !== 'todas') params.append('categoria', categoriaFiltro);

      const dados = await apiFetch(`/api/admin/faq?${params.toString()}`);

      const lista = Array.isArray(dados?.itens)
        ? dados.itens
        : Array.isArray(dados)
          ? dados
          : [];
      setItens(lista);

      if (Array.isArray(dados?.categorias) && dados.categorias.length > 0) {
        setCategorias(dados.categorias);
      } else {
        try {
          const dadosGuia = await apiFetch('/api/guia/faq');
          if (Array.isArray(dadosGuia?.categorias)) {
            setCategorias(dadosGuia.categorias);
          }
        } catch {
          // Mantém categorias anteriores caso falhe
        }
      }
    } catch (err) {
      console.error('Erro ao carregar FAQ para gestão:', err);
      setItens([]);
      onNotificar('Não foi possível carregar a lista do FAQ.', 'erro');
    } finally {
      setCarregando(false);
    }
  }, [busca, categoriaFiltro, onNotificar]);

  useEffect(() => {
    carregarFaq();
  }, [carregarFaq]);

  const abrirCriacao = () => {
    setItemEdicao(null);
    setModalAberto(true);
  };

  const abrirEdicao = (item) => {
    setItemEdicao(item);
    setModalAberto(true);
  };

  const salvarFaq = async (dadosForm) => {
    setSalvando(true);
    try {
      if (itemEdicao) {
        await apiFetch(`/api/admin/faq/${itemEdicao.id}`, {
          method: 'PUT',
          body: JSON.stringify(dadosForm),
        });
        onNotificar('Pergunta do FAQ atualizada com sucesso.', 'sucesso');
      } else {
        await apiFetch('/api/admin/faq', {
          method: 'POST',
          body: JSON.stringify(dadosForm),
        });
        onNotificar('Nova pergunta adicionada ao FAQ.', 'sucesso');
      }
      setModalAberto(false);
      carregarFaq();
    } catch (err) {
      console.error('Erro ao salvar FAQ:', err);
      onNotificar(err.message || 'Erro ao salvar pergunta do FAQ.', 'erro');
    } finally {
      setSalvando(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!itemExclusao) return;
    try {
      await apiFetch(`/api/admin/faq/${itemExclusao.id}`, {
        method: 'DELETE',
      });
      onNotificar('Pergunta removida do FAQ.', 'sucesso');
      setItemExclusao(null);
      carregarFaq();
    } catch (err) {
      console.error('Erro ao excluir FAQ:', err);
      onNotificar(err.message || 'Erro ao excluir pergunta.', 'erro');
    }
  };

  const moverOrdem = async (index, direcao) => {
    if (!Array.isArray(itens)) return;
    const novoIndex = direcao === 'up' ? index - 1 : index + 1;
    if (novoIndex < 0 || novoIndex >= itens.length) return;

    const novaLista = [...itens];
    const [movido] = novaLista.splice(index, 1);
    novaLista.splice(novoIndex, 0, movido);

    const itensReordenados = novaLista.map((it, idx) => ({
      id: it.id,
      ordem: idx + 1,
    }));

    setItens(
      novaLista.map((it, idx) => ({
        ...it,
        ordem: idx + 1,
      }))
    );

    try {
      await apiFetch('/api/admin/faq/reordenar', {
        method: 'PATCH',
        body: JSON.stringify({ itens: itensReordenados }),
      });
      onNotificar('Ordem das perguntas atualizada com sucesso.', 'sucesso');
    } catch (err) {
      console.error('Erro ao reordenar:', err);
      onNotificar('Erro ao salvar nova ordenação.', 'erro');
      carregarFaq();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-unifeb-text-muted dark:text-unifeb-dark-text-muted" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar perguntas ou respostas..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
          />
        </div>

        <button
          type="button"
          onClick={abrirCriacao}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-unifeb-navy hover:bg-unifeb-navy-hover dark:bg-unifeb-cyan dark:hover:bg-unifeb-cyan-hover text-white dark:text-unifeb-navy text-sm font-semibold transition-all min-h-[44px] flex-shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Nova pergunta</span>
        </button>
      </div>

      <div
        className="flex flex-wrap items-center gap-2 pb-1"
        role="group"
        aria-label="Filtrar por categoria do FAQ"
      >
        <button
          type="button"
          onClick={() => setCategoriaFiltro('todas')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors min-h-[44px] flex items-center ${
            categoriaFiltro === 'todas'
              ? 'bg-unifeb-navy dark:bg-unifeb-cyan text-white dark:text-unifeb-navy font-bold'
              : 'bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-unifeb-dark-text-muted hover:text-unifeb-navy dark:hover:text-white border border-unifeb-border dark:border-unifeb-dark-border'
          }`}
          aria-pressed={categoriaFiltro === 'todas'}
        >
          Todas as categorias
        </button>

        {categorias.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoriaFiltro(cat)}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors min-h-[44px] flex items-center ${
              categoriaFiltro === cat
                ? 'bg-unifeb-navy dark:bg-unifeb-cyan text-white dark:text-unifeb-navy font-bold'
                : 'bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-unifeb-dark-text-muted hover:text-unifeb-navy dark:hover:text-white border border-unifeb-border dark:border-unifeb-dark-border'
            }`}
            aria-pressed={categoriaFiltro === cat}
          >
            {cat}
          </button>
        ))}
      </div>

      {carregando ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-unifeb-cyan mb-3" />
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Carregando perguntas do FAQ...
          </p>
        </div>
      ) : itens.length === 0 ? (
        <div className="p-8 text-center bg-white dark:bg-unifeb-dark-card rounded-2xl border border-unifeb-border dark:border-unifeb-dark-border">
          <HelpCircle className="w-10 h-10 mx-auto text-unifeb-text-muted/50 dark:text-unifeb-dark-text-muted/50 mb-3" />
          <p className="text-base font-semibold text-unifeb-navy dark:text-white">
            Nenhuma pergunta encontrada
          </p>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
            Clique no botão acima para adicionar a primeira pergunta ao FAQ.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {itens.map((item, index) => (
            <div
              key={item.id}
              className="p-5 rounded-xl border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-card flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-unifeb-cyan/15 text-unifeb-navy dark:text-unifeb-cyan border border-unifeb-cyan/30">
                    {item.categoria}
                  </span>
                  <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    Ordem: {item.ordem}
                  </span>
                </div>

                <h3 className="text-base font-bold text-unifeb-navy dark:text-white">
                  {item.pergunta}
                </h3>

                <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text-muted leading-relaxed whitespace-pre-line">
                  {item.resposta}
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0 self-end md:self-start pt-2 md:pt-0">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moverOrdem(index, 'up')}
                  className="p-2 rounded-xl text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-border/40 disabled:opacity-30 disabled:pointer-events-none transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={`Mover pergunta "${item.pergunta}" para cima`}
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={index === itens.length - 1}
                  onClick={() => moverOrdem(index, 'down')}
                  className="p-2 rounded-xl text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-border/40 disabled:opacity-30 disabled:pointer-events-none transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={`Mover pergunta "${item.pergunta}" para baixo`}
                >
                  <ArrowDown className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => abrirEdicao(item)}
                  className="p-2 rounded-xl text-unifeb-cyan hover:bg-unifeb-cyan/15 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={`Editar pergunta: ${item.pergunta}`}
                >
                  <Pencil className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setItemExclusao(item)}
                  className="p-2 rounded-xl text-unifeb-error hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={`Excluir pergunta: ${item.pergunta}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalAberto && (
        <ModalFaq
          item={itemEdicao}
          categoriasDisponiveis={categorias}
          salvando={salvando}
          onSalvar={salvarFaq}
          onFechar={() => setModalAberto(false)}
        />
      )}

      {itemExclusao && (
        <ModalConfirmacao
          titulo="Confirmar exclusão"
          mensagem={`Tem certeza de que deseja remover permanentemente a pergunta "${itemExclusao.pergunta}" do FAQ?`}
          textoBotao="Excluir pergunta"
          onConfirmar={confirmarExclusao}
          onCancelar={() => setItemExclusao(null)}
        />
      )}
    </div>
  );
}

function ModalFaq({ item, categoriasDisponiveis, salvando, onSalvar, onFechar }) {
  const idPergunta = useId();
  const idResposta = useId();
  const idCategoria = useId();
  const idOrdem = useId();

  const [pergunta, setPergunta] = useState(item?.pergunta || '');
  const [resposta, setResposta] = useState(item?.resposta || '');
  const [categoria, setCategoria] = useState(item?.categoria || 'Primeiros passos');
  const [ordem, setOrdem] = useState(item?.ordem !== undefined ? item.ordem : 0);
  const [erro, setErro] = useState('');

  const categoriasSugeridas = Array.from(
    new Set([
      'Primeiros passos',
      'Secretaria e financeiro',
      'Vida universitária',
      'Biblioteca',
      'Sistemas de informação',
      ...(Array.isArray(categoriasDisponiveis) ? categoriasDisponiveis : []),
    ])
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setErro('');

    if (pergunta.trim().length < 3) {
      setErro('A pergunta deve conter no mínimo 3 caracteres.');
      return;
    }
    if (resposta.trim().length < 5) {
      setErro('A resposta deve conter no mínimo 5 caracteres.');
      return;
    }
    if (!categoria.trim()) {
      setErro('A categoria é obrigatória.');
      return;
    }

    onSalvar({
      pergunta: pergunta.trim(),
      resposta: resposta.trim(),
      categoria: categoria.trim(),
      ordem: Number(ordem) || 0,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-faq"
    >
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-xl w-full max-w-lg p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-unifeb-border dark:border-unifeb-dark-border">
          <h2 id="titulo-modal-faq" className="text-lg font-bold text-unifeb-navy dark:text-white">
            {item ? 'Editar pergunta do FAQ' : 'Nova pergunta para o FAQ'}
          </h2>
          <button
            type="button"
            onClick={onFechar}
            className="p-1.5 rounded-lg text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {erro && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor={idPergunta} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
              Pergunta *
            </label>
            <input
              id={idPergunta}
              type="text"
              required
              value={pergunta}
              onChange={(e) => setPergunta(e.target.value)}
              placeholder="Ex: Como funciona o empréstimo de livros?"
              className="w-full px-4 py-2.5 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor={idCategoria} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
              Categoria *
            </label>
            <select
              id={idCategoria}
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="w-full px-4 py-2.5 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
            >
              {categoriasSugeridas.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={idResposta} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
              Resposta *
            </label>
            <textarea
              id={idResposta}
              required
              rows={4}
              value={resposta}
              onChange={(e) => setResposta(e.target.value)}
              placeholder="Orientações e respostas completas para o aluno..."
              className="w-full p-3 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan resize-none"
            />
          </div>

          <div>
            <label htmlFor={idOrdem} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
              Ordem de exibição
            </label>
            <input
              id={idOrdem}
              type="number"
              min={0}
              value={ordem}
              onChange={(e) => setOrdem(e.target.value)}
              className="w-24 px-3 py-2 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border">
            <button
              type="button"
              onClick={onFechar}
              disabled={salvando}
              className="px-4 py-2 text-sm font-semibold rounded-lg text-unifeb-text dark:text-unifeb-dark-text-muted hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-border/40 transition-colors min-h-[44px]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-unifeb-navy hover:bg-unifeb-navy-hover dark:bg-unifeb-cyan dark:hover:bg-unifeb-cyan-hover text-white dark:text-unifeb-navy text-sm font-bold transition-all min-h-[44px]"
            >
              {salvando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <span>Salvar</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 4. SEÇÃO DE SERVIÇOS DO CAMPUS (COM REORDENAÇÃO PARA PROFESSOR E ADMIN)
// =========================================================================

function SecaoServicos({ onNotificar }) {
  const [servicos, setServicos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');

  const [modalAberto, setModalAberto] = useState(false);
  const [itemEdicao, setItemEdicao] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [itemExclusao, setItemExclusao] = useState(null);

  const carregarServicos = useCallback(async () => {
    setCarregando(true);
    try {
      const query = busca.trim() ? `?busca=${encodeURIComponent(busca.trim())}` : '';
      const dados = await apiFetch(`/api/admin/servicos${query}`);
      const lista = Array.isArray(dados)
        ? dados
        : Array.isArray(dados?.servicos)
          ? dados.servicos
          : Array.isArray(dados?.itens)
            ? dados.itens
            : [];
      setServicos(lista);
    } catch (err) {
      console.error('Erro ao carregar serviços para gestão:', err);
      setServicos([]);
      onNotificar('Não foi possível carregar a lista de serviços.', 'erro');
    } finally {
      setCarregando(false);
    }
  }, [busca, onNotificar]);

  useEffect(() => {
    carregarServicos();
  }, [carregarServicos]);

  const abrirCriacao = () => {
    setItemEdicao(null);
    setModalAberto(true);
  };

  const abrirEdicao = (item) => {
    setItemEdicao(item);
    setModalAberto(true);
  };

  const salvarServico = async (dadosForm) => {
    setSalvando(true);
    try {
      if (itemEdicao) {
        await apiFetch(`/api/admin/servicos/${itemEdicao.id}`, {
          method: 'PUT',
          body: JSON.stringify(dadosForm),
        });
        onNotificar('Serviço atualizado com sucesso.', 'sucesso');
      } else {
        await apiFetch('/api/admin/servicos', {
          method: 'POST',
          body: JSON.stringify(dadosForm),
        });
        onNotificar('Novo serviço cadastrado com sucesso.', 'sucesso');
      }
      setModalAberto(false);
      carregarServicos();
    } catch (err) {
      console.error('Erro ao salvar serviço:', err);
      onNotificar(err.message || 'Erro ao salvar serviço.', 'erro');
    } finally {
      setSalvando(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!itemExclusao) return;
    try {
      await apiFetch(`/api/admin/servicos/${itemExclusao.id}`, {
        method: 'DELETE',
      });
      onNotificar('Serviço removido com sucesso.', 'sucesso');
      setItemExclusao(null);
      carregarServicos();
    } catch (err) {
      console.error('Erro ao excluir serviço:', err);
      onNotificar(err.message || 'Erro ao remover serviço.', 'erro');
    }
  };

  const moverOrdemServico = async (index, direcao) => {
    if (!Array.isArray(servicos)) return;
    const novoIndex = direcao === 'up' ? index - 1 : index + 1;
    if (novoIndex < 0 || novoIndex >= servicos.length) return;

    const novaLista = [...servicos];
    const [movido] = novaLista.splice(index, 1);
    novaLista.splice(novoIndex, 0, movido);

    const itensReordenados = novaLista.map((it, idx) => ({
      id: it.id,
      ordem: idx + 1,
    }));

    setServicos(
      novaLista.map((it, idx) => ({
        ...it,
        ordem: idx + 1,
      }))
    );

    try {
      await apiFetch('/api/admin/servicos/reordenar', {
        method: 'PATCH',
        body: JSON.stringify({ itens: itensReordenados }),
      });
      onNotificar('Ordem dos serviços atualizada com sucesso.', 'sucesso');
    } catch (err) {
      console.error('Erro ao reordenar serviços:', err);
      onNotificar('Erro ao salvar nova ordenação dos serviços.', 'erro');
      carregarServicos();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-unifeb-text-muted dark:text-unifeb-dark-text-muted" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, bloco, sala ou descrição..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
          />
        </div>

        <button
          type="button"
          onClick={abrirCriacao}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-unifeb-navy hover:bg-unifeb-navy-hover dark:bg-unifeb-cyan dark:hover:bg-unifeb-cyan-hover text-white dark:text-unifeb-navy text-sm font-semibold transition-all min-h-[44px] flex-shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Novo serviço</span>
        </button>
      </div>

      {carregando ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-unifeb-cyan mb-3" />
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Carregando serviços do campus...
          </p>
        </div>
      ) : servicos.length === 0 ? (
        <div className="p-8 text-center bg-white dark:bg-unifeb-dark-card rounded-2xl border border-unifeb-border dark:border-unifeb-dark-border">
          <MapPin className="w-10 h-10 mx-auto text-unifeb-text-muted/50 dark:text-unifeb-dark-text-muted/50 mb-3" />
          <p className="text-base font-semibold text-unifeb-navy dark:text-white">
            Nenhum serviço encontrado
          </p>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
            Cadastre os setores de apoio aos estudantes no campus.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {servicos.map((servico, index) => (
            <div
              key={servico.id}
              className="p-5 rounded-xl border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-card flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-unifeb-navy dark:text-white bg-unifeb-surface dark:bg-unifeb-dark-bg px-2.5 py-0.5 rounded border border-unifeb-border dark:border-unifeb-dark-border">
                    {servico.bloco}
                    {servico.sala && servico.sala.trim() ? ` • ${servico.sala}` : ''}
                  </span>
                  {servico.bloco_mapa !== null && servico.bloco_mapa !== undefined && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded font-semibold bg-unifeb-cyan/15 text-unifeb-navy dark:text-unifeb-cyan border border-unifeb-cyan/30">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      Bloco no mapa: {servico.bloco_mapa}
                    </span>
                  )}
                  <span className="text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    Ordem: {servico.ordem ?? index + 1}
                  </span>
                </div>

                <h3 className="text-base font-bold text-unifeb-navy dark:text-white">
                  {servico.nome}
                </h3>

                <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text-muted leading-relaxed">
                  {servico.descricao}
                </p>

                {servico.horario && servico.horario.trim() && (
                  <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    Horário: {servico.horario}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0 self-end md:self-start pt-2 md:pt-0">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moverOrdemServico(index, 'up')}
                  className="p-2 rounded-xl text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-border/40 disabled:opacity-30 disabled:pointer-events-none transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={`Mover serviço "${servico.nome}" para cima`}
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={index === servicos.length - 1}
                  onClick={() => moverOrdemServico(index, 'down')}
                  className="p-2 rounded-xl text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-border/40 disabled:opacity-30 disabled:pointer-events-none transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={`Mover serviço "${servico.nome}" para baixo`}
                >
                  <ArrowDown className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => abrirEdicao(servico)}
                  className="p-2 rounded-xl text-unifeb-cyan hover:bg-unifeb-cyan/15 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={`Editar serviço: ${servico.nome}`}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setItemExclusao(servico)}
                  className="p-2 rounded-xl text-unifeb-error hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={`Excluir serviço: ${servico.nome}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalAberto && (
        <ModalServico
          item={itemEdicao}
          salvando={salvando}
          onSalvar={salvarServico}
          onFechar={() => setModalAberto(false)}
        />
      )}

      {itemExclusao && (
        <ModalConfirmacao
          titulo="Confirmar exclusão de serviço"
          mensagem={`Tem certeza de que deseja remover o serviço "${itemExclusao.nome}"? Esta ação removerá o registro das orientações aos alunos.`}
          textoBotao="Excluir serviço"
          onConfirmar={confirmarExclusao}
          onCancelar={() => setItemExclusao(null)}
        />
      )}
    </div>
  );
}

function ModalServico({ item, salvando, onSalvar, onFechar }) {
  const idNome = useId();
  const idDesc = useId();
  const idBloco = useId();
  const idSala = useId();
  const idBlocoMapa = useId();
  const idHorario = useId();
  const idOrdem = useId();

  const [nome, setNome] = useState(item?.nome || '');
  const [descricao, setDescricao] = useState(item?.descricao || '');
  const [bloco, setBloco] = useState(item?.bloco || '');
  const [sala, setSala] = useState(item?.sala || '');
  const [blocoMapa, setBlocoMapa] = useState(
    item?.bloco_mapa !== null && item?.bloco_mapa !== undefined ? String(item.bloco_mapa) : ''
  );
  const [horario, setHorario] = useState(item?.horario || '');
  const [ordem, setOrdem] = useState(item?.ordem !== undefined ? item.ordem : 0);
  const [erro, setErro] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErro('');

    if (nome.trim().length < 2) {
      setErro('O nome do serviço deve ter no mínimo 2 caracteres.');
      return;
    }
    if (descricao.trim().length < 5) {
      setErro('A descrição deve ter no mínimo 5 caracteres.');
      return;
    }
    if (!bloco.trim()) {
      setErro('O bloco é obrigatório.');
      return;
    }

    onSalvar({
      nome: nome.trim(),
      descricao: descricao.trim(),
      bloco: bloco.trim(),
      sala: sala.trim(),
      horario: horario.trim(),
      bloco_mapa: blocoMapa === '' ? null : Number(blocoMapa),
      ordem: Number(ordem) || 0,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-servico"
    >
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-xl w-full max-w-lg p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-unifeb-border dark:border-unifeb-dark-border">
          <h2 id="titulo-modal-servico" className="text-lg font-bold text-unifeb-navy dark:text-white">
            {item ? 'Editar serviço do campus' : 'Novo serviço do campus'}
          </h2>
          <button
            type="button"
            onClick={onFechar}
            className="p-1.5 rounded-lg text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {erro && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor={idNome} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
              Nome do serviço *
            </label>
            <input
              id={idNome}
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Biblioteca"
              className="w-full px-4 py-2.5 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor={idDesc} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
              Descrição das atividades *
            </label>
            <textarea
              id={idDesc}
              required
              rows={3}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descreva as orientações e atendimento oferecido ao estudante..."
              className="w-full p-3 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor={idBloco} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                Bloco *
              </label>
              <input
                id={idBloco}
                type="text"
                required
                value={bloco}
                onChange={(e) => setBloco(e.target.value)}
                placeholder="Ex: Bloco 2 – Monteiro Filho"
                className="w-full px-4 py-2.5 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
              />
            </div>

            <div>
              <label htmlFor={idSala} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                Sala ou pavimento
              </label>
              <input
                id={idSala}
                type="text"
                value={sala}
                onChange={(e) => setSala(e.target.value)}
                placeholder="Ex: Térreo"
                className="w-full px-4 py-2.5 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor={idBlocoMapa} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
              Bloco no mapa
            </label>
            <select
              id={idBlocoMapa}
              value={blocoMapa}
              onChange={(e) => setBlocoMapa(e.target.value)}
              className="w-full px-4 py-2.5 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
            >
              <option value="">Sem bloco numerado (vazio)</option>
              {MAPA_BLOCOS.map((b) => (
                <option key={b.numero} value={b.numero}>
                  {b.numero} – {b.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor={idHorario} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                Horário de funcionamento (opcional)
              </label>
              <input
                id={idHorario}
                type="text"
                value={horario}
                onChange={(e) => setHorario(e.target.value)}
                placeholder="Deixe em branco quando não informado"
                className="w-full px-4 py-2.5 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
              />
            </div>

            <div>
              <label htmlFor={idOrdem} className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                Ordem
              </label>
              <input
                id={idOrdem}
                type="number"
                min={0}
                value={ordem}
                onChange={(e) => setOrdem(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border">
            <button
              type="button"
              onClick={onFechar}
              disabled={salvando}
              className="px-4 py-2 text-sm font-semibold rounded-lg text-unifeb-text dark:text-unifeb-dark-text-muted hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-border/40 transition-colors min-h-[44px]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-unifeb-navy hover:bg-unifeb-navy-hover dark:bg-unifeb-cyan dark:hover:bg-unifeb-cyan-hover text-white dark:text-unifeb-navy text-sm font-bold transition-all min-h-[44px]"
            >
              {salvando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <span>Salvar</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 5. SEÇÃO DE DÚVIDAS DOS ALUNOS (PROFESSOR E ADMIN)
// =========================================================================

function SecaoDuvidasAdmin() {
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-xl p-4 text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
        Selecione uma dúvida abaixo para responder aos estudantes, marcar ou desmarcar a &ldquo;Melhor resposta&rdquo; ou ocultar comentários inadequados.
      </div>
      <DuvidasAlunos />
    </div>
  );
}

// =========================================================================
// 6. SEÇÃO DE GESTÃO DE USUÁRIOS E PAPÉIS (EXCLUSIVA DO ADMIN)
// =========================================================================

function SecaoUsuarios({ onNotificar }) {
  const [usuarios, setUsuarios] = useState([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [alterandoId, setAlterandoId] = useState(null);

  const carregarUsuarios = useCallback(async () => {
    setCarregando(true);
    try {
      const query = busca.trim() ? `?busca=${encodeURIComponent(busca.trim())}` : '';
      const dados = await apiFetch(`/api/admin/usuarios${query}`);
      setUsuarios(Array.isArray(dados) ? dados : []);
    } catch (err) {
      onNotificar(err.message || 'Não foi possível carregar a lista de usuários.', 'erro');
    } finally {
      setCarregando(false);
    }
  }, [busca, onNotificar]);

  useEffect(() => {
    carregarUsuarios();
  }, [carregarUsuarios]);

  const handleAlterarPapel = async (usuarioAlvo, novoPapel) => {
    if (usuarioAlvo.papel === novoPapel) return;
    try {
      setAlterandoId(usuarioAlvo.id);
      const resp = await apiFetch(`/api/admin/usuarios/${usuarioAlvo.id}/papel`, {
        method: 'PATCH',
        body: JSON.stringify({ papel: novoPapel }),
      });

      setUsuarios((prev) =>
        prev.map((u) => (u.id === usuarioAlvo.id ? { ...u, papel: resp.usuario.papel } : u))
      );
      onNotificar(resp.mensagem || 'Papel do usuário atualizado com sucesso.', 'sucesso');
    } catch (err) {
      onNotificar(err.message || 'Erro ao alterar papel do usuário.', 'erro');
    } finally {
      setAlterandoId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-unifeb-text-muted dark:text-unifeb-dark-text-muted" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar usuário por nome ou e-mail..."
            aria-label="Buscar usuário por nome ou e-mail"
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
          />
        </div>
      </div>

      {carregando ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-unifeb-cyan mb-3" />
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Carregando usuários...
          </p>
        </div>
      ) : usuarios.length === 0 ? (
        <div className="p-8 text-center bg-white dark:bg-unifeb-dark-card rounded-2xl border border-unifeb-border dark:border-unifeb-dark-border">
          <Users className="w-10 h-10 mx-auto text-unifeb-text-muted/50 mb-3" />
          <p className="text-base font-semibold text-unifeb-navy dark:text-white">
            Nenhum usuário encontrado
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {usuarios.map((u) => {
            const ehAdmin = u.papel === 'admin';
            const processando = alterandoId === u.id;

            return (
              <div
                key={u.id}
                className="p-4 rounded-xl border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar avatar={u.avatar} nome={u.nome} tamanho="md" />
                  <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="text-sm font-bold text-unifeb-navy dark:text-white truncate">
                        {u.nome}
                      </span>
                      <SeloPapel papel={u.papel} />
                    </div>
                    <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted truncate">
                      {u.email} • {u.curso?.nome || 'Sem curso'}
                      {u.semestre && u.papel === 'aluno' ? ` • ${u.semestre}º termo` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {ehAdmin ? (
                    <span className="text-xs font-semibold text-unifeb-text-muted dark:text-unifeb-dark-text-muted px-3 py-2">
                      Administrador fixo
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`select-papel-${u.id}`}
                        className="text-xs font-semibold text-unifeb-text-muted dark:text-unifeb-dark-text-muted"
                      >
                        Papel:
                      </label>
                      <select
                        id={`select-papel-${u.id}`}
                        disabled={processando}
                        value={u.papel}
                        onChange={(e) => handleAlterarPapel(u, e.target.value)}
                        className="px-3 py-2 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
                      >
                        <option value="aluno">Aluno</option>
                        <option value="professor">Professor</option>
                      </select>
                      {processando && (
                        <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 7. MODAL GENÉRICO DE CONFIRMAÇÃO DE EXCLUSÃO
// =========================================================================

function ModalConfirmacao({ titulo, mensagem, textoBotao, onConfirmar, onCancelar }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-confirmacao"
    >
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-xl w-full max-w-md p-6 shadow-xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-unifeb-error flex-shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 id="titulo-modal-confirmacao" className="text-base font-bold text-unifeb-navy dark:text-white">
              {titulo}
            </h3>
            <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text-muted mt-1 leading-relaxed">
              {mensagem}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border">
          <button
            type="button"
            onClick={onCancelar}
            className="px-4 py-2 text-sm font-semibold rounded-lg text-unifeb-text dark:text-unifeb-dark-text-muted hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-border/40 transition-colors min-h-[44px]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            className="px-4 py-2 text-sm font-bold rounded-lg bg-unifeb-error hover:bg-red-700 text-white transition-colors min-h-[44px]"
          >
            {textoBotao}
          </button>
        </div>
      </div>
    </div>
  );
}
