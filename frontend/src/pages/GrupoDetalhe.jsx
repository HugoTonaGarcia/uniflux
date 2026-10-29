import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Users,
  BookOpen,
  Calendar,
  ArrowLeft,
  UserPlus,
  UserMinus,
  Trash2,
  AlertCircle,
  Loader2,
  CheckCircle2,
  FileText,
  MessageSquare,
  ShieldAlert,
  ExternalLink,
  Plus,
  MapPin,
  Clock,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';
import Avatar from '../components/common/Avatar.jsx';
import SeloPapel from '../components/common/SeloPapel.jsx';
import Comentarios from '../components/common/Comentarios.jsx';
import { formatarData, formatarDataHora } from '../utils/date.js';

export default function GrupoDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [grupo, setGrupo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [abaAtiva, setAbaAtiva] = useState('membros'); // 'membros' | 'recursos' | 'encontros' | 'comentarios'

  // Estados de ação do grupo
  const [acaoCarregando, setAcaoCarregando] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  // Estados da aba Recursos
  const [recursos, setRecursos] = useState([]);
  const [carregandoRecursos, setCarregandoRecursos] = useState(false);
  const [mostrarFormRecurso, setMostrarFormRecurso] = useState(false);
  const [novoRecursoTitulo, setNovoRecursoTitulo] = useState('');
  const [novoRecursoUrl, setNovoRecursoUrl] = useState('');
  const [novoRecursoDescricao, setNovoRecursoDescricao] = useState('');
  const [salvandoRecurso, setSalvandoRecurso] = useState(false);
  const [erroRecurso, setErroRecurso] = useState('');

  // Estados da aba Encontros
  const [encontros, setEncontros] = useState([]);
  const [carregandoEncontros, setCarregandoEncontros] = useState(false);

  const carregarGrupo = useCallback(async () => {
    try {
      setCarregando(true);
      setErro('');
      const dados = await apiFetch(`/api/grupos/${id}`);
      setGrupo(dados);
    } catch (err) {
      setErro(err.message || 'Não foi possível carregar os dados deste grupo de estudo.');
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useEffect(() => {
    carregarGrupo();
  }, [carregarGrupo]);

  // Carregar recursos quando a aba for ativada
  const carregarRecursos = useCallback(async () => {
    try {
      setCarregandoRecursos(true);
      const dados = await apiFetch(`/api/grupos/${id}/recursos`);
      setRecursos(dados || []);
    } catch (err) {
      console.error('Erro ao carregar recursos:', err);
    } finally {
      setCarregandoRecursos(false);
    }
  }, [id]);

  // Carregar encontros quando a aba for ativada
  const carregarEncontros = useCallback(async () => {
    try {
      setCarregandoEncontros(true);
      const dados = await apiFetch(`/api/grupos/${id}/eventos`);
      setEncontros(dados || []);
    } catch (err) {
      console.error('Erro ao carregar encontros do grupo:', err);
    } finally {
      setCarregandoEncontros(false);
    }
  }, [id]);

  useEffect(() => {
    if (abaAtiva === 'recursos') {
      carregarRecursos();
    } else if (abaAtiva === 'encontros') {
      carregarEncontros();
    }
  }, [abaAtiva, carregarRecursos, carregarEncontros]);

  // Entrar ou sair do grupo
  const handleAlternarMembro = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      setAcaoCarregando(true);
      const endpoint = grupo.is_membro
        ? `/api/grupos/${id}/sair`
        : `/api/grupos/${id}/entrar`;

      await apiFetch(endpoint, { method: 'POST' });
      await carregarGrupo();
    } catch (err) {
      alert(err.message || 'Erro ao processar ação no grupo.');
    } finally {
      setAcaoCarregando(false);
    }
  };

  // Excluir grupo
  const handleExcluirGrupo = async () => {
    try {
      setExcluindo(true);
      await apiFetch(`/api/grupos/${id}`, { method: 'DELETE' });
      navigate('/grupos');
    } catch (err) {
      alert(err.message || 'Erro ao excluir o grupo.');
      setExcluindo(false);
    }
  };

  // Adicionar recurso (só membros)
  const handleAdicionarRecurso = async (e) => {
    e.preventDefault();
    setErroRecurso('');

    if (!novoRecursoTitulo.trim() || !novoRecursoUrl.trim()) {
      setErroRecurso('Título e URL são obrigatórios.');
      return;
    }

    const urlTrim = novoRecursoUrl.trim();
    if (!urlTrim.startsWith('http://') && !urlTrim.startsWith('https://')) {
      setErroRecurso('A URL do recurso deve começar obrigatoriamente com http:// ou https://');
      return;
    }

    try {
      setSalvandoRecurso(true);
      const novo = await apiFetch(`/api/grupos/${id}/recursos`, {
        method: 'POST',
        body: JSON.stringify({
          titulo: novoRecursoTitulo.trim(),
          url: urlTrim,
          descricao: novoRecursoDescricao.trim() || null,
        }),
      });

      setRecursos((prev) => [novo, ...prev]);
      setNovoRecursoTitulo('');
      setNovoRecursoUrl('');
      setNovoRecursoDescricao('');
      setMostrarFormRecurso(false);
    } catch (err) {
      setErroRecurso(err.message || 'Erro ao adicionar recurso.');
    } finally {
      setSalvandoRecurso(false);
    }
  };

  // Remover recurso (autor, criador do grupo ou admin)
  const handleRemoverRecurso = async (recursoId) => {
    if (!window.confirm('Tem certeza de que deseja remover este recurso?')) return;

    try {
      await apiFetch(`/api/grupos/${id}/recursos/${recursoId}`, {
        method: 'DELETE',
      });
      setRecursos((prev) => prev.filter((r) => r.id !== recursoId));
    } catch (err) {
      alert(err.message || 'Erro ao remover recurso.');
    }
  };

  if (carregando) {
    return (
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-12 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-unifeb-cyan mx-auto mb-2" />
        <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
          Carregando informações do grupo de estudo...
        </p>
      </div>
    );
  }

  if (erro || !grupo) {
    return (
      <div className="space-y-4 text-left">
        <Link
          to="/grupos"
          className="inline-flex items-center space-x-1.5 text-sm font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para grupos de estudo</span>
        </Link>
        <div className="p-6 bg-white dark:bg-unifeb-dark-card border border-red-200 dark:border-red-900 rounded-lg text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-unifeb-error mx-auto stroke-1" />
          <h2 className="text-lg font-bold text-unifeb-navy dark:text-white">
            Grupo não disponível
          </h2>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted max-w-md mx-auto">
            {erro || 'O grupo solicitado não foi encontrado ou está temporariamente indisponível.'}
          </p>
        </div>
      </div>
    );
  }

  const podeExcluir = grupo.is_criador || user?.papel === 'admin';

  return (
    <div className="space-y-6 text-left">
      <Link
        to="/grupos"
        className="inline-flex items-center space-x-1.5 text-sm font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar para grupos de estudo</span>
      </Link>

      {/* Cartão principal de cabeçalho do grupo */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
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
                  Você é membro
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white leading-tight">
              {grupo.nome}
            </h1>

            <div className="flex items-center space-x-1.5 text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-2 font-medium">
              <BookOpen className="w-4 h-4 text-unifeb-cyan shrink-0" />
              <span>Disciplina: {grupo.disciplina}</span>
            </div>

            <div className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-2 flex items-center flex-wrap gap-1.5">
              <span>Criado em {formatarData(grupo.criado_em)} por</span>
              <strong className="text-unifeb-navy dark:text-white font-semibold">
                {grupo.criador?.nome}
              </strong>
              <SeloPapel papel={grupo.criador?.papel} />
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                disabled={acaoCarregando}
                onClick={handleAlternarMembro}
                className={`px-4 py-2 text-sm font-semibold rounded flex items-center space-x-1.5 transition-colors min-h-[44px] ${
                  grupo.is_membro
                    ? 'bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-text border border-unifeb-border dark:border-unifeb-dark-border hover:text-unifeb-error hover:border-red-300'
                    : 'bg-unifeb-navy hover:bg-unifeb-navy-hover text-white'
                }`}
              >
                {acaoCarregando ? (
                  <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                ) : grupo.is_membro ? (
                  <>
                    <UserMinus className="w-4 h-4 text-unifeb-error" />
                    <span>Sair do grupo</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Entrar no grupo</span>
                  </>
                )}
              </button>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded transition-colors min-h-[44px] flex items-center"
              >
                Faça login para participar
              </Link>
            )}

            {podeExcluir && !confirmarExclusao && (
              <button
                type="button"
                onClick={() => setConfirmarExclusao(true)}
                className="p-2.5 text-unifeb-text-muted hover:text-unifeb-error hover:bg-red-50 dark:hover:bg-red-950/30 border border-unifeb-border dark:border-unifeb-dark-border rounded min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
                title="Excluir este grupo"
                aria-label="Excluir este grupo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {confirmarExclusao && (
          <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg text-sm space-y-3">
            <div className="flex items-start space-x-2 text-unifeb-error font-semibold">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Tem certeza de que deseja excluir este grupo de estudo?</span>
            </div>
            <p className="text-unifeb-text dark:text-unifeb-dark-text pl-6">
              Esta ação removerá o grupo e todas as associações de membros e recursos. Não será possível recuperá-lo.
            </p>
            <div className="pl-6 flex items-center space-x-3">
              <button
                type="button"
                disabled={excluindo}
                onClick={handleExcluirGrupo}
                className="px-4 py-2 bg-unifeb-error hover:bg-red-700 text-white font-semibold rounded min-h-[44px] text-sm"
              >
                {excluindo ? 'Excluindo...' : 'Sim, excluir grupo'}
              </button>
              <button
                type="button"
                disabled={excluindo}
                onClick={() => setConfirmarExclusao(false)}
                className="px-4 py-2 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white font-semibold min-h-[44px] text-sm"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border">
          <h2 className="text-sm font-bold text-unifeb-navy dark:text-white mb-1.5">
            Sobre o grupo
          </h2>
          <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text leading-relaxed whitespace-pre-line">
            {grupo.descricao}
          </p>
        </div>
      </div>

      {/* Abas internas do grupo */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg">
        <div className="flex border-b border-unifeb-border dark:border-unifeb-dark-border px-4 sm:px-6 overflow-x-auto">
          <button
            type="button"
            onClick={() => setAbaAtiva('membros')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors min-h-[44px] flex items-center space-x-2 shrink-0 ${
              abaAtiva === 'membros'
                ? 'border-unifeb-navy dark:border-unifeb-cyan text-unifeb-navy dark:text-white font-bold'
                : 'border-transparent text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Membros ({grupo.total_membros})</span>
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva('recursos')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors min-h-[44px] flex items-center space-x-2 shrink-0 ${
              abaAtiva === 'recursos'
                ? 'border-unifeb-navy dark:border-unifeb-cyan text-unifeb-navy dark:text-white font-bold'
                : 'border-transparent text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Recursos de estudo</span>
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva('encontros')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors min-h-[44px] flex items-center space-x-2 shrink-0 ${
              abaAtiva === 'encontros'
                ? 'border-unifeb-navy dark:border-unifeb-cyan text-unifeb-navy dark:text-white font-bold'
                : 'border-transparent text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Encontros</span>
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva('comentarios')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors min-h-[44px] flex items-center space-x-2 shrink-0 ${
              abaAtiva === 'comentarios'
                ? 'border-unifeb-navy dark:border-unifeb-cyan text-unifeb-navy dark:text-white font-bold'
                : 'border-transparent text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Comentários</span>
          </button>
        </div>

        {/* Conteúdo das abas */}
        <div className="p-5 sm:p-6">
          {/* Aba Membros */}
          {abaAtiva === 'membros' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {grupo.membros.map((membro) => (
                  <div
                    key={membro.usuario_id}
                    className="p-3.5 bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded flex items-center space-x-3"
                  >
                    <Avatar avatar={membro.avatar} nome={membro.nome} tamanho="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span className="font-semibold text-sm text-unifeb-navy dark:text-white truncate">
                          {membro.nome}
                        </span>
                        <SeloPapel papel={membro.papel} />
                        {membro.is_criador && (
                          <span className="text-xs font-bold text-unifeb-cyan bg-unifeb-cyan/10 px-1.5 py-0.5 rounded shrink-0">
                            Criador
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5 truncate">
                        {membro.curso}{' '}
                        {membro.semestre && membro.papel === 'aluno'
                          ? `• ${membro.semestre}º termo`
                          : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Aba Recursos (Etapa 3 - Requisito A) */}
          {abaAtiva === 'recursos' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-unifeb-border dark:border-unifeb-dark-border">
                <div>
                  <h3 className="text-base font-bold text-unifeb-navy dark:text-white">
                    Recursos e materiais compartilhados
                  </h3>
                  <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
                    Apostilas, resumos e links úteis adicionados pelos membros da turma.
                  </p>
                </div>

                {grupo.is_membro ? (
                  <button
                    type="button"
                    onClick={() => setMostrarFormRecurso(!mostrarFormRecurso)}
                    className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center space-x-1.5 min-h-[44px] transition-colors shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{mostrarFormRecurso ? 'Fechar formulário' : 'Compartilhar recurso'}</span>
                  </button>
                ) : (
                  <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted italic">
                    Apenas membros do grupo podem adicionar novos materiais.
                  </span>
                )}
              </div>

              {/* Formulário para adicionar recurso */}
              {mostrarFormRecurso && (
                <form
                  onSubmit={handleAdicionarRecurso}
                  className="p-5 bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded-lg space-y-3"
                >
                  <h4 className="text-sm font-bold text-unifeb-navy dark:text-white">
                    Novo recurso de estudo
                  </h4>

                  {erroRecurso && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded text-sm text-unifeb-error flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{erroRecurso}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                      Título do recurso *
                    </label>
                    <input
                      type="text"
                      required
                      value={novoRecursoTitulo}
                      onChange={(e) => setNovoRecursoTitulo(e.target.value)}
                      placeholder="Ex.: Resumo da aula 3 de ponteiros e matrizes"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                      URL do recurso (deve começar com http:// ou https://) *
                    </label>
                    <input
                      type="url"
                      required
                      value={novoRecursoUrl}
                      onChange={(e) => setNovoRecursoUrl(e.target.value)}
                      placeholder="https://exemplo.com/material.pdf"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1">
                      Descrição ou instruções (opcional)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={300}
                      value={novoRecursoDescricao}
                      onChange={(e) => setNovoRecursoDescricao(e.target.value)}
                      placeholder="Comentário breve sobre o que este link contém..."
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-end space-x-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setMostrarFormRecurso(false)}
                      className="px-3.5 py-2 text-sm font-semibold text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white min-h-[44px]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={salvandoRecurso}
                      className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded min-h-[44px] flex items-center space-x-2"
                    >
                      {salvandoRecurso ? (
                        <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                      ) : (
                        <span>Salvar recurso</span>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* Lista de Recursos */}
              {carregandoRecursos ? (
                <div className="py-8 text-center text-sm text-unifeb-text-muted">
                  <Loader2 className="w-5 h-5 animate-spin text-unifeb-cyan mx-auto mb-2" />
                  Carregando recursos...
                </div>
              ) : recursos.length === 0 ? (
                <div className="p-8 text-center bg-unifeb-surface/50 dark:bg-unifeb-dark-card/50 rounded-lg border border-dashed border-unifeb-border dark:border-unifeb-dark-border">
                  <FileText className="w-8 h-8 text-unifeb-text-muted mx-auto mb-2 stroke-1" />
                  <p className="text-sm font-semibold text-unifeb-navy dark:text-white">
                    Nenhum recurso compartilhado ainda
                  </p>
                  <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
                    {grupo.is_membro
                      ? 'Clique no botão acima para adicionar a primeira apostila, slide ou link útil!'
                      : 'Entre no grupo para poder compartilhar links e materiais acadêmicos.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recursos.map((rec) => (
                    <div
                      key={rec.id}
                      className="p-4 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-unifeb-cyan/40 transition-colors"
                    >
                      <div className="space-y-1">
                        <a
                          href={rec.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-base text-unifeb-navy dark:text-white hover:text-unifeb-cyan flex items-center space-x-1.5 transition-colors"
                        >
                          <span>{rec.titulo}</span>
                          <ExternalLink className="w-4 h-4 text-unifeb-cyan shrink-0" />
                        </a>

                        {rec.descricao && (
                          <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text leading-relaxed">
                            {rec.descricao}
                          </p>
                        )}

                        <div className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted flex items-center flex-wrap gap-1.5">
                          <span>Compartilhado por {rec.autor?.nome}</span>
                          <SeloPapel papel={rec.autor?.papel} />
                          <span>em {formatarData(rec.criado_em)}</span>
                        </div>
                      </div>

                      {rec.pode_apagar && (
                        <button
                          type="button"
                          onClick={() => handleRemoverRecurso(rec.id)}
                          className="p-2 text-unifeb-text-muted hover:text-unifeb-error hover:bg-red-50 dark:hover:bg-red-950/30 rounded min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors shrink-0"
                          title="Remover recurso"
                          aria-label="Remover recurso"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Aba Encontros (Etapa 3 - Requisito C) */}
          {abaAtiva === 'encontros' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-unifeb-border dark:border-unifeb-dark-border">
                <div>
                  <h3 className="text-base font-bold text-unifeb-navy dark:text-white">
                    Encontros deste grupo
                  </h3>
                  <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
                    Plantões de dúvidas, workshops e sessões presenciais de estudo da turma.
                  </p>
                </div>

                {grupo.is_membro && (
                  <Link
                    to={`/eventos/novo?grupo_id=${grupo.id}`}
                    className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center space-x-1.5 min-h-[44px] transition-colors shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Agendar encontro</span>
                  </Link>
                )}
              </div>

              {carregandoEncontros ? (
                <div className="py-8 text-center text-sm text-unifeb-text-muted">
                  <Loader2 className="w-5 h-5 animate-spin text-unifeb-cyan mx-auto mb-2" />
                  Carregando encontros...
                </div>
              ) : encontros.length === 0 ? (
                <div className="p-8 text-center bg-unifeb-surface/50 dark:bg-unifeb-dark-card/50 rounded-lg border border-dashed border-unifeb-border dark:border-unifeb-dark-border">
                  <Calendar className="w-8 h-8 text-unifeb-text-muted mx-auto mb-2 stroke-1" />
                  <p className="text-sm font-semibold text-unifeb-navy dark:text-white">
                    Nenhum encontro agendado por enquanto
                  </p>
                  <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
                    {grupo.is_membro
                      ? 'Clique no botão acima para agendar o próximo encontro do grupo!'
                      : 'Entre no grupo para participar dos encontros presenciais e remotos.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {encontros.map((enc) => (
                    <div
                      key={enc.id}
                      onClick={() => navigate(`/eventos/${enc.id}`)}
                      className="p-4 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg hover:border-unifeb-cyan cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') navigate(`/eventos/${enc.id}`);
                      }}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2 text-xs font-semibold text-unifeb-cyan">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{formatarDataHora(enc.data_hora)}</span>
                        </div>
                        <h4 className="font-bold text-base text-unifeb-navy dark:text-white">
                          {enc.titulo}
                        </h4>
                        <div className="flex items-center space-x-1.5 text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                          <MapPin className="w-4 h-4 shrink-0 text-unifeb-text-muted" />
                          <span>{enc.local}</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3 text-sm shrink-0">
                        <span className="text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                          {enc.total_confirmados} confirmados
                        </span>
                        <span className="text-unifeb-cyan font-semibold hover:underline">
                          Ver detalhes →
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Aba Comentários (Etapa 3 - Requisito B) */}
          {abaAtiva === 'comentarios' && (
            <Comentarios grupoId={grupo.id} />
          )}
        </div>
      </div>
    </div>
  );
}
