import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Plus,
  MessageSquare,
  ThumbsUp,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Trash2,
  EyeOff,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react';
import { apiFetch } from '../../services/api.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import Avatar from '../common/Avatar.jsx';
import SeloPapel from '../common/SeloPapel.jsx';
import Comentarios from '../common/Comentarios.jsx';
import { formatarDataHora } from '../../utils/date.js';

export default function DuvidasAlunos({ duvidaInicialId = null, onLimparDuvidaInicial = null }) {
  const { user, isAdmin } = useAuth();

  const [cursos, setCursos] = useState([]);
  const [duvidas, setDuvidas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  // Filtros da listagem (padrão de curso: curso do aluno logado)
  const [busca, setBusca] = useState('');
  const [cursoFiltro, setCursoFiltro] = useState(() =>
    user?.curso_id ? String(user.curso_id) : 'todos'
  );
  const [estadoFiltro, setEstadoFiltro] = useState('todas'); // 'todas' | 'sem_resposta' | 'resolvidas'
  const [ordemFiltro, setOrdemFiltro] = useState('recentes'); // 'recentes' | 'uteis'

  // Detalhe da dúvida selecionada
  const [duvidaAbertaId, setDuvidaAbertaId] = useState(duvidaInicialId);
  const [duvidaDetalhe, setDuvidaDetalhe] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [erroDetalhe, setErroDetalhe] = useState('');
  const [apagandoDuvida, setApagandoDuvida] = useState(false);
  const [ocultandoDuvida, setOcultandoDuvida] = useState(false);

  // Modal "Fazer uma pergunta"
  const [modalAberto, setModalAberto] = useState(false);
  const [formTitulo, setFormTitulo] = useState('');
  const [formTexto, setFormTexto] = useState('');
  const [formCursoId, setFormCursoId] = useState(user?.curso_id ? String(user.curso_id) : '');
  const [formSemestre, setFormSemestre] = useState('');
  const [salvandoDuvida, setSalvandoDuvida] = useState(false);
  const [erroForm, setErroForm] = useState('');

  useEffect(() => {
    apiFetch('/api/cursos')
      .then((dados) => setCursos(dados || []))
      .catch((err) => console.error('Erro ao carregar cursos:', err));
  }, []);

  useEffect(() => {
    if (duvidaInicialId) {
      setDuvidaAbertaId(duvidaInicialId);
    }
  }, [duvidaInicialId]);

  const carregarDuvidas = useCallback(async () => {
    try {
      setCarregando(true);
      setErro('');
      const params = new URLSearchParams();
      if (busca.trim()) params.append('busca', busca.trim());
      if (cursoFiltro && cursoFiltro !== 'todos') params.append('curso_id', cursoFiltro);
      if (estadoFiltro) params.append('estado', estadoFiltro);
      if (ordemFiltro) params.append('ordem', ordemFiltro);

      const dados = await apiFetch(`/api/duvidas?${params.toString()}`);
      setDuvidas(Array.isArray(dados) ? dados : []);
    } catch (err) {
      setErro(err.message || 'Erro ao carregar dúvidas dos alunos.');
    } finally {
      setCarregando(false);
    }
  }, [busca, cursoFiltro, estadoFiltro, ordemFiltro]);

  useEffect(() => {
    if (!duvidaAbertaId) {
      carregarDuvidas();
    }
  }, [carregarDuvidas, duvidaAbertaId]);

  const carregarDetalhe = useCallback(async (id) => {
    if (!id) return;
    try {
      setCarregandoDetalhe(true);
      setErroDetalhe('');
      const dados = await apiFetch(`/api/duvidas/${id}`);
      setDuvidaDetalhe(dados);
    } catch (err) {
      setErroDetalhe(err.message || 'Não foi possível carregar os detalhes desta dúvida.');
    } finally {
      setCarregandoDetalhe(false);
    }
  }, []);

  useEffect(() => {
    if (duvidaAbertaId) {
      carregarDetalhe(duvidaAbertaId);
    } else {
      setDuvidaDetalhe(null);
    }
  }, [duvidaAbertaId, carregarDetalhe]);

  const handleVoltarParaLista = () => {
    setDuvidaAbertaId(null);
    setDuvidaDetalhe(null);
    if (onLimparDuvidaInicial) onLimparDuvidaInicial();
  };

  // Abrir modal "Fazer uma pergunta"
  const handleAbrirModalPergunta = () => {
    setFormTitulo('');
    setFormTexto('');
    setFormCursoId(user?.curso_id ? String(user.curso_id) : cursos[0]?.id ? String(cursos[0].id) : '');
    setFormSemestre('');
    setErroForm('');
    setModalAberto(true);
  };

  const handleCriarDuvida = async (e) => {
    e.preventDefault();
    setErroForm('');

    if (!formTitulo.trim() || formTitulo.trim().length < 5) {
      setErroForm('O título deve ter entre 5 e 120 caracteres.');
      return;
    }
    if (formTitulo.trim().length > 120) {
      setErroForm('O título deve ter no máximo 120 caracteres.');
      return;
    }
    if (!formTexto.trim() || formTexto.trim().length < 10) {
      setErroForm('Os detalhes da pergunta devem ter entre 10 e 1000 caracteres.');
      return;
    }
    if (formTexto.trim().length > 1000) {
      setErroForm('Os detalhes da pergunta devem ter no máximo 1000 caracteres.');
      return;
    }
    if (!formCursoId) {
      setErroForm('Selecione o curso da dúvida.');
      return;
    }

    try {
      setSalvandoDuvida(true);
      const nova = await apiFetch('/api/duvidas', {
        method: 'POST',
        body: JSON.stringify({
          titulo: formTitulo.trim(),
          texto: formTexto.trim(),
          curso_id: Number(formCursoId),
          semestre: formSemestre ? Number(formSemestre) : null,
        }),
      });

      setModalAberto(false);
      setSucesso('Sua pergunta foi publicada com sucesso!');
      setTimeout(() => setSucesso(''), 4000);
      setDuvidaAbertaId(nova.id);
    } catch (err) {
      setErroForm(err.message || 'Erro ao publicar dúvida.');
    } finally {
      setSalvandoDuvida(false);
    }
  };

  // Votar "Útil" na dúvida (no detalhe)
  const handleToggleUtilDuvida = async () => {
    if (!duvidaDetalhe) return;

    if (user && duvidaDetalhe.autor?.id === user.id) {
      alert('Você não pode votar como útil na sua própria dúvida.');
      return;
    }

    const prevVotei = Boolean(duvidaDetalhe.votei);
    const prevUteis = Number(duvidaDetalhe.uteis) || 0;
    const optimVotei = !prevVotei;
    const optimUteis = optimVotei ? prevUteis + 1 : Math.max(0, prevUteis - 1);

    setDuvidaDetalhe((prev) => ({
      ...prev,
      votei: optimVotei,
      uteis: optimUteis,
    }));

    try {
      const resp = await apiFetch(`/api/duvidas/${duvidaDetalhe.id}/util`, {
        method: 'POST',
      });
      setDuvidaDetalhe((prev) => ({
        ...prev,
        votei: resp.votei,
        uteis: resp.uteis,
      }));
    } catch (err) {
      setDuvidaDetalhe((prev) => ({
        ...prev,
        votei: prevVotei,
        uteis: prevUteis,
      }));
      alert(err.message || 'Não foi possível registrar o voto na dúvida.');
    }
  };

  // Marcar ou desmarcar "Melhor resposta"
  const handleAlternarMelhorResposta = async (comentarioId, silencioso = false) => {
    if (!duvidaDetalhe) return;
    if (silencioso) {
      await carregarDetalhe(duvidaDetalhe.id);
      return;
    }

    try {
      const resp = await apiFetch(`/api/duvidas/${duvidaDetalhe.id}/melhor-resposta`, {
        method: 'PATCH',
        body: JSON.stringify({ comentario_id: comentarioId }),
      });

      setDuvidaDetalhe((prev) => ({
        ...prev,
        melhor_resposta_id: resp.melhor_resposta_id,
        resolvida: resp.resolvida,
        estado: resp.estado,
      }));
    } catch (err) {
      alert(err.message || 'Não foi possível atualizar a melhor resposta.');
    }
  };

  // Apagar dúvida (autor ou admin)
  const handleApagarDuvida = async () => {
    if (!duvidaDetalhe) return;
    if (!window.confirm('Tem certeza de que deseja apagar esta dúvida permanentemente?')) {
      return;
    }

    try {
      setApagandoDuvida(true);
      await apiFetch(`/api/duvidas/${duvidaDetalhe.id}`, { method: 'DELETE' });
      setSucesso('Dúvida removida com sucesso.');
      setTimeout(() => setSucesso(''), 4000);
      handleVoltarParaLista();
    } catch (err) {
      alert(err.message || 'Não foi possível apagar a dúvida.');
    } finally {
      setApagandoDuvida(false);
    }
  };

  // Ocultar dúvida (admin)
  const handleOcultarDuvidaAdmin = async () => {
    if (!duvidaDetalhe || !isAdmin) return;
    if (!window.confirm('Deseja ocultar esta dúvida para os alunos?')) {
      return;
    }

    try {
      setOcultandoDuvida(true);
      await apiFetch(`/api/admin/moderacao/duvidas/${duvidaDetalhe.id}/ocultar`, {
        method: 'PATCH',
      });
      setSucesso('Dúvida ocultada com sucesso.');
      setTimeout(() => setSucesso(''), 4000);
      handleVoltarParaLista();
    } catch (err) {
      alert(err.message || 'Erro ao ocultar dúvida.');
    } finally {
      setOcultandoDuvida(false);
    }
  };

  const handleTotalRespostasChange = useCallback((novoTotal) => {
    setDuvidaDetalhe((prev) =>
      prev ? { ...prev, total_respostas: novoTotal } : prev
    );
  }, []);

  // VISÃO DE DETALHE DA DÚVIDA
  if (duvidaAbertaId) {
    return (
      <div className="space-y-6 text-left">
        <button
          type="button"
          onClick={handleVoltarParaLista}
          className="inline-flex items-center space-x-1.5 text-sm font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para dúvidas dos alunos</span>
        </button>

        {carregandoDetalhe ? (
          <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-12 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-unifeb-cyan mx-auto mb-2" />
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
              Carregando pergunta e respostas...
            </p>
          </div>
        ) : erroDetalhe || !duvidaDetalhe ? (
          <div className="bg-white dark:bg-unifeb-dark-card border border-red-200 dark:border-red-900 rounded-lg p-6 text-center text-sm text-red-600 dark:text-red-400">
            <AlertCircle className="w-6 h-6 mx-auto mb-2" />
            <p>{erroDetalhe || 'Dúvida não encontrada.'}</p>
          </div>
        ) : (
          <>
            {/* Cartão da Pergunta Completa */}
            <article className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6 space-y-4">
              {/* Topo: Curso, Termo, Estado e Ações de Autor/Admin */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center flex-wrap gap-2 text-xs">
                  <span className="font-semibold text-unifeb-cyan bg-unifeb-cyan/10 dark:bg-unifeb-cyan/20 px-2.5 py-1 rounded">
                    {duvidaDetalhe.curso?.nome}
                  </span>
                  <span className="font-semibold text-unifeb-navy dark:text-white bg-unifeb-surface dark:bg-unifeb-dark-bg px-2.5 py-1 rounded border border-unifeb-border dark:border-unifeb-dark-border">
                    {duvidaDetalhe.semestre
                      ? `${duvidaDetalhe.semestre}º termo`
                      : 'Todos os termos'}
                  </span>
                  {duvidaDetalhe.resolvida ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Resolvida
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 px-2.5 py-1 rounded-full">
                      <Clock className="w-3.5 h-3.5" />
                      Sem resposta
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {isAdmin && (
                    <button
                      type="button"
                      disabled={ocultandoDuvida}
                      onClick={handleOcultarDuvidaAdmin}
                      className="p-2 text-unifeb-text-muted hover:text-amber-700 dark:hover:text-amber-300 rounded min-h-[40px] min-w-[40px] flex items-center justify-center transition-colors"
                      title="Ocultar esta dúvida"
                      aria-label="Ocultar esta dúvida"
                    >
                      {ocultandoDuvida ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                  )}

                  {duvidaDetalhe.pode_apagar && (
                    <button
                      type="button"
                      disabled={apagandoDuvida}
                      onClick={handleApagarDuvida}
                      className="p-2 text-unifeb-text-muted hover:text-red-600 rounded min-h-[40px] min-w-[40px] flex items-center justify-center transition-colors"
                      title="Apagar esta dúvida"
                      aria-label="Apagar esta dúvida"
                    >
                      {apagandoDuvida ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Título */}
              <h2 className="text-lg sm:text-xl font-bold text-unifeb-navy dark:text-white leading-snug">
                {duvidaDetalhe.titulo}
              </h2>

              {/* Texto completo */}
              <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text leading-relaxed whitespace-pre-line">
                {duvidaDetalhe.texto}
              </p>

              {/* Rodapé da pergunta: Autor + Botão Útil */}
              <div className="pt-4 border-t border-unifeb-border dark:border-unifeb-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Avatar
                    avatar={duvidaDetalhe.autor?.avatar}
                    nome={duvidaDetalhe.autor?.nome}
                    tamanho="sm"
                  />
                  <div className="flex items-center flex-wrap gap-2 text-xs">
                    <span className="font-semibold text-sm text-unifeb-navy dark:text-white">
                      {duvidaDetalhe.autor?.nome}
                    </span>
                    <SeloPapel papel={duvidaDetalhe.autor?.papel} />
                    <span className="text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                      • {formatarDataHora(duvidaDetalhe.criada_em)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleUtilDuvida}
                    aria-pressed={!!duvidaDetalhe.votei}
                    className={`inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-2 min-h-[44px] rounded border transition-colors ${
                      duvidaDetalhe.votei
                        ? 'text-unifeb-cyan bg-unifeb-cyan/15 border-unifeb-cyan'
                        : 'text-unifeb-text dark:text-white bg-unifeb-surface dark:bg-unifeb-dark-bg border-unifeb-border dark:border-unifeb-dark-border hover:border-unifeb-cyan'
                    }`}
                  >
                    <ThumbsUp
                      className={`w-4 h-4 ${
                        duvidaDetalhe.votei ? 'fill-current text-unifeb-cyan' : ''
                      }`}
                    />
                    <span>Útil</span>
                    <span className="font-bold">({duvidaDetalhe.uteis || 0})</span>
                  </button>
                </div>
              </div>
            </article>

            {/* Seção de Respostas reutilizando Comentarios em árvore (padrão "Mais úteis") */}
            <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6">
              <Comentarios
                duvidaId={duvidaDetalhe.id}
                ordemPadrao="uteis"
                melhorRespostaId={duvidaDetalhe.melhor_resposta_id}
                podeMarcarMelhorResposta={duvidaDetalhe.pode_marcar_melhor_resposta}
                onAlternarMelhorResposta={handleAlternarMelhorResposta}
                onTotalRespostasChange={handleTotalRespostasChange}
              />
            </div>
          </>
        )}
      </div>
    );
  }

  // VISÃO DE LISTA DE DÚVIDAS DOS ALUNOS
  return (
    <div className="space-y-4 text-left">
      {sucesso && (
        <div
          role="status"
          className="p-4 bg-unifeb-success-bg border border-green-300 dark:border-green-800 text-unifeb-success rounded-lg text-sm flex items-center space-x-2"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{sucesso}</span>
        </div>
      )}

      {/* Barra de busca, filtros e botão "Fazer uma pergunta" */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-unifeb-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar dúvida por título ou assunto..."
              className="w-full pl-9 pr-9 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px] text-unifeb-text dark:text-white"
              aria-label="Buscar nas dúvidas dos alunos"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white p-1"
                aria-label="Limpar busca de dúvidas"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleAbrirModalPergunta}
            className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center justify-center space-x-2 transition-colors min-h-[44px] shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Fazer uma pergunta</span>
          </button>
        </div>

        {/* Filtros de Curso, Estado e Ordenação */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label
              htmlFor="filtro-curso-duvidas"
              className="block text-xs font-semibold text-unifeb-text-muted dark:text-unifeb-dark-text-muted mb-1"
            >
              Curso
            </label>
            <select
              id="filtro-curso-duvidas"
              value={cursoFiltro}
              onChange={(e) => setCursoFiltro(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px] text-unifeb-text dark:text-white"
            >
              <option value="todos">Todos os cursos</option>
              {cursos.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filtro-estado-duvidas"
              className="block text-xs font-semibold text-unifeb-text-muted dark:text-unifeb-dark-text-muted mb-1"
            >
              Estado
            </label>
            <select
              id="filtro-estado-duvidas"
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px] text-unifeb-text dark:text-white"
            >
              <option value="todas">Todas</option>
              <option value="sem_resposta">Sem resposta</option>
              <option value="resolvidas">Resolvidas</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filtro-ordem-duvidas"
              className="block text-xs font-semibold text-unifeb-text-muted dark:text-unifeb-dark-text-muted mb-1"
            >
              Ordenar por
            </label>
            <select
              id="filtro-ordem-duvidas"
              value={ordemFiltro}
              onChange={(e) => setOrdemFiltro(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px] text-unifeb-text dark:text-white"
            >
              <option value="recentes">Mais recentes</option>
              <option value="uteis">Mais úteis</option>
            </select>
          </div>
        </div>
      </div>

      {/* Lista de Dúvidas */}
      {carregando ? (
        <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-12 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-unifeb-cyan mx-auto mb-2" />
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Carregando dúvidas dos alunos...
          </p>
        </div>
      ) : erro ? (
        <div className="bg-white dark:bg-unifeb-dark-card border border-red-200 dark:border-red-900 rounded-lg p-6 text-center text-sm text-red-600 dark:text-red-400">
          <AlertCircle className="w-6 h-6 mx-auto mb-2" />
          <p>{erro}</p>
        </div>
      ) : duvidas.length > 0 ? (
        <div className="space-y-3">
          {duvidas.map((d) => (
            <article
              key={d.id}
              onClick={() => setDuvidaAbertaId(d.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setDuvidaAbertaId(d.id);
                }
              }}
              role="button"
              tabIndex={0}
              className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 hover:border-unifeb-cyan transition-colors cursor-pointer space-y-3"
            >
              {/* Topo: Curso, Termo e Estado ("Sem resposta" ou "Resolvida") */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center flex-wrap gap-2 text-xs">
                  <span className="font-semibold text-unifeb-cyan bg-unifeb-cyan/10 dark:bg-unifeb-cyan/20 px-2 py-0.5 rounded">
                    {d.curso?.nome}
                  </span>
                  <span className="font-semibold text-unifeb-navy dark:text-white bg-unifeb-surface dark:bg-unifeb-dark-bg px-2 py-0.5 rounded border border-unifeb-border dark:border-unifeb-dark-border">
                    {d.semestre ? `${d.semestre}º termo` : 'Todos os termos'}
                  </span>
                </div>

                {d.resolvida ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Resolvida
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 px-2.5 py-0.5 rounded-full">
                    <Clock className="w-3.5 h-3.5" />
                    Sem resposta
                  </span>
                )}
              </div>

              {/* Título e Trecho */}
              <div>
                <h2 className="text-base font-bold text-unifeb-navy dark:text-white leading-snug">
                  {d.titulo}
                </h2>
                <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text mt-1 line-clamp-2 leading-relaxed">
                  {d.texto}
                </p>
              </div>

              {/* Rodapé: Autor com Avatar e Selo + Contagens de Respostas e Útil */}
              <div className="pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Avatar avatar={d.autor?.avatar} nome={d.autor?.nome} tamanho="sm" />
                  <div className="flex items-center flex-wrap gap-1.5 text-xs">
                    <span className="font-semibold text-unifeb-navy dark:text-white">
                      {d.autor?.nome}
                    </span>
                    <SeloPapel papel={d.autor?.papel} />
                    <span className="text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                      • {formatarDataHora(d.criada_em)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-semibold text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5 text-unifeb-cyan" />
                    {d.total_respostas || 0}{' '}
                    {(d.total_respostas || 0) === 1 ? 'resposta' : 'respostas'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="w-3.5 h-3.5 text-unifeb-cyan" />
                    {d.uteis || 0} Útil
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-8 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted space-y-2">
          <p className="font-semibold text-unifeb-navy dark:text-white">
            Nenhuma dúvida encontrada com os filtros selecionados.
          </p>
          <p>
            Experimente selecionar &ldquo;Todos os cursos&rdquo; ou clique em &ldquo;Fazer uma pergunta&rdquo; para publicar a sua dúvida.
          </p>
        </div>
      )}

      {/* Modal "Fazer uma pergunta" */}
      {modalAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-duvida"
        >
          <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg max-w-lg w-full p-6 space-y-5 text-left relative shadow-lg">
            <div className="flex items-center justify-between pb-3 border-b border-unifeb-border dark:border-unifeb-dark-border">
              <h2
                id="titulo-modal-duvida"
                className="text-lg font-bold text-unifeb-navy dark:text-white"
              >
                Fazer uma pergunta
              </h2>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="p-1.5 text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white rounded min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Fechar formulário"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {erroForm && (
              <div
                role="alert"
                className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 rounded text-sm"
              >
                {erroForm}
              </div>
            )}

            <form onSubmit={handleCriarDuvida} className="space-y-4">
              {/* Título */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="duvida-titulo"
                    className="block text-sm font-semibold text-unifeb-navy dark:text-white"
                  >
                    Título da pergunta
                  </label>
                  <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    {formTitulo.length}/120
                  </span>
                </div>
                <input
                  id="duvida-titulo"
                  type="text"
                  maxLength={120}
                  value={formTitulo}
                  onChange={(e) => setFormTitulo(e.target.value)}
                  placeholder="Ex.: Como configurar o ambiente para Algoritmos I?"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px] text-unifeb-text dark:text-white"
                  required
                />
              </div>

              {/* Detalhes */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="duvida-texto"
                    className="block text-sm font-semibold text-unifeb-navy dark:text-white"
                  >
                    Detalhes da pergunta
                  </label>
                  <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    {formTexto.length}/1000
                  </span>
                </div>
                <textarea
                  id="duvida-texto"
                  rows={4}
                  maxLength={1000}
                  value={formTexto}
                  onChange={(e) => setFormTexto(e.target.value)}
                  placeholder="Descreva sua dúvida com clareza para que colegas e professores possam ajudar..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none resize-y min-h-[100px] text-unifeb-text dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Curso (padrão do aluno) */}
                <div>
                  <label
                    htmlFor="duvida-curso"
                    className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1"
                  >
                    Curso
                  </label>
                  <select
                    id="duvida-curso"
                    value={formCursoId}
                    onChange={(e) => setFormCursoId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px] text-unifeb-text dark:text-white"
                    required
                  >
                    {cursos.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Termo opcional */}
                <div>
                  <label
                    htmlFor="duvida-termo"
                    className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1"
                  >
                    Termo (opcional)
                  </label>
                  <select
                    id="duvida-termo"
                    value={formSemestre}
                    onChange={(e) => setFormSemestre(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px] text-unifeb-text dark:text-white"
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

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="px-4 py-2 text-sm font-semibold text-unifeb-text hover:bg-unifeb-surface dark:text-unifeb-dark-text dark:hover:bg-unifeb-dark-bg rounded transition-colors min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoDuvida}
                  className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center space-x-2 transition-colors min-h-[44px]"
                >
                  {salvandoDuvida && <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />}
                  <span>Publicar pergunta</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

