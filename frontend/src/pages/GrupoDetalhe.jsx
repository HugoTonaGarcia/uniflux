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
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';
import Avatar from '../components/common/Avatar.jsx';
import { formatarData } from '../utils/date.js';

export default function GrupoDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [grupo, setGrupo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [abaAtiva, setAbaAtiva] = useState('membros'); // 'membros' | 'recursos' | 'comentarios'

  // Estados de ação
  const [acaoCarregando, setAcaoCarregando] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  const carregarGrupo = useCallback(async () => {
    try {
      setCarregando(true);
      setErro('');
      const dados = await apiFetch(`/api/grupos/${id}`);
      setGrupo(dados);
    } catch (err) {
      setErro(err.message || 'Não foi possível carregar os dados deste grupo.');
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useEffect(() => {
    carregarGrupo();
  }, [carregarGrupo]);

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
      // Recarrega dados completos e lista de membros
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
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-8 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-unifeb-error mx-auto" />
        <h1 className="text-xl font-bold text-unifeb-navy dark:text-white">
          Grupo de Estudo Não Encontrado
        </h1>
        <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted max-w-md mx-auto">
          {erro || 'O grupo solicitado pode ter sido excluído ou está indisponível no momento.'}
        </p>
        <Link
          to="/grupos"
          className="inline-flex items-center space-x-1.5 px-4 py-2 bg-unifeb-navy text-white text-xs font-semibold rounded hover:bg-unifeb-navy-hover transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para Grupos</span>
        </Link>
      </div>
    );
  }

  const podeExcluir =
    isAuthenticated && (grupo.is_criador || user?.papel === 'admin');

  return (
    <div className="space-y-6 text-left">
      {/* Botão de Retorno */}
      <Link
        to="/grupos"
        className="inline-flex items-center space-x-1.5 text-xs font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline min-h-[36px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar para Grupos de Estudo</span>
      </Link>

      {/* Cabeçalho do Grupo */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            {/* Badges de Curso e Semestre */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-block px-2.5 py-0.5 text-xs font-semibold bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-white border border-unifeb-border dark:border-unifeb-dark-border rounded">
                {grupo.curso?.nome}
              </span>
              <span className="inline-block px-2.5 py-0.5 text-xs font-semibold bg-unifeb-cyan-subtle dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-unifeb-cyan border border-unifeb-cyan/20 rounded">
                {grupo.semestre ? `${grupo.semestre}º Semestre` : 'Geral (Todos os semestres)'}
              </span>
              {grupo.is_membro && (
                <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-unifeb-success-bg text-unifeb-success border border-green-200 rounded">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                  Você é Membro
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-unifeb-navy dark:text-white">
              {grupo.nome}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted pt-1">
              <span className="inline-flex items-center space-x-1">
                <BookOpen className="w-3.5 h-3.5 text-unifeb-cyan" />
                <span>Disciplina: <strong>{grupo.disciplina}</strong></span>
              </span>
              <span className="inline-flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-unifeb-cyan" />
                <span>Criado em: {formatarData(grupo.criado_em)}</span>
              </span>
              <span className="inline-flex items-center space-x-1">
                <Users className="w-3.5 h-3.5 text-unifeb-cyan" />
                <span>{grupo.total_membros} {grupo.total_membros === 1 ? 'membro participante' : 'membros participantes'}</span>
              </span>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-0 shrink-0">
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
                    <span>Sair do Grupo</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Entrar no Grupo</span>
                  </>
                )}
              </button>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded transition-colors min-h-[44px] flex items-center"
              >
                Faça Login para Participar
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

        {/* Modal/Alerta de Confirmação de Exclusão */}
        {confirmarExclusao && (
          <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg text-xs space-y-3">
            <div className="flex items-start space-x-2 text-unifeb-error font-semibold">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Tem certeza de que deseja excluir este grupo de estudos?</span>
            </div>
            <p className="text-unifeb-text dark:text-unifeb-dark-text pl-6">
              Esta ação removerá o grupo e todas as associações de membros. Não será possível recuperá-lo.
            </p>
            <div className="pl-6 flex items-center space-x-3">
              <button
                type="button"
                disabled={excluindo}
                onClick={handleExcluirGrupo}
                className="px-3 py-1.5 bg-unifeb-error hover:bg-red-700 text-white font-semibold rounded min-h-[36px]"
              >
                {excluindo ? 'Excluindo...' : 'Sim, excluir grupo'}
              </button>
              <button
                type="button"
                disabled={excluindo}
                onClick={() => setConfirmarExclusao(false)}
                className="px-3 py-1.5 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white font-semibold min-h-[36px]"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Descrição Detalhada */}
        <div className="pt-2 border-t border-unifeb-border dark:border-unifeb-dark-border">
          <h2 className="text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1.5">
            Sobre o Grupo
          </h2>
          <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text leading-relaxed whitespace-pre-line">
            {grupo.descricao}
          </p>
        </div>
      </div>

      {/* Abas de Navegação Interna do Grupo */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg">
        <div className="flex border-b border-unifeb-border dark:border-unifeb-dark-border px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setAbaAtiva('membros')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors min-h-[44px] flex items-center space-x-2 ${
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
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors min-h-[44px] flex items-center space-x-2 ${
              abaAtiva === 'recursos'
                ? 'border-unifeb-navy dark:border-unifeb-cyan text-unifeb-navy dark:text-white font-bold'
                : 'border-transparent text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Recursos de Estudo</span>
            <span className="text-[10px] uppercase font-bold text-unifeb-gold bg-unifeb-gold/10 px-1.5 py-0.5 rounded">
              Etapa 3
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva('comentarios')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors min-h-[44px] flex items-center space-x-2 ${
              abaAtiva === 'comentarios'
                ? 'border-unifeb-navy dark:border-unifeb-cyan text-unifeb-navy dark:text-white font-bold'
                : 'border-transparent text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Dúvidas & Recados</span>
            <span className="text-[10px] uppercase font-bold text-unifeb-gold bg-unifeb-gold/10 px-1.5 py-0.5 rounded">
              Etapa 3
            </span>
          </button>
        </div>

        {/* Conteúdo das Abas */}
        <div className="p-5 sm:p-6">
          {abaAtiva === 'membros' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-unifeb-border dark:border-unifeb-dark-border">
                <span className="text-xs font-bold uppercase tracking-wider text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                  Integrantes Ativos ({grupo.membros.length})
                </span>
                <span className="text-xs text-unifeb-text-muted">
                  Ordem de adesão
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {grupo.membros.map((membro) => (
                  <div
                    key={membro.usuario_id}
                    className="p-3 bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded-lg flex items-center space-x-3"
                  >
                    <Avatar nome={membro.nome} tamanho="md" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-sm font-bold text-unifeb-navy dark:text-white truncate">
                          {membro.nome}
                        </span>
                        {membro.is_criador && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold bg-unifeb-cyan-subtle dark:bg-unifeb-dark-card text-unifeb-cyan border border-unifeb-cyan/30 rounded shrink-0">
                            Criador
                          </span>
                        )}
                        {membro.usuario_id === user?.id && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold bg-green-50 dark:bg-green-950/30 text-unifeb-success border border-green-200 rounded shrink-0">
                            Você
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted truncate mt-0.5">
                        {membro.curso} • {membro.semestre}º Semestre
                      </p>

                      <p className="text-[11px] text-unifeb-text-muted/80 mt-1">
                        Entrou em: {formatarData(membro.entrou_em)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {abaAtiva === 'recursos' && (
            <div className="p-8 text-center space-y-3 bg-unifeb-surface dark:bg-unifeb-dark-bg rounded-lg border border-dashed border-unifeb-border dark:border-unifeb-dark-border">
              <FileText className="w-10 h-10 text-unifeb-gold mx-auto stroke-1" />
              <h3 className="text-base font-bold text-unifeb-navy dark:text-white">
                Compartilhamento de Recursos (Etapa 3)
              </h3>
              <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted max-w-md mx-auto leading-relaxed">
                Neste espaço, membros do grupo poderão anexar e consultar links de apostilas, exercícios resolvidos e resumos acadêmicos com validação de segurança.
              </p>
            </div>
          )}

          {abaAtiva === 'comentarios' && (
            <div className="p-8 text-center space-y-3 bg-unifeb-surface dark:bg-unifeb-dark-bg rounded-lg border border-dashed border-unifeb-border dark:border-unifeb-dark-border">
              <MessageSquare className="w-10 h-10 text-unifeb-gold mx-auto stroke-1" />
              <h3 className="text-base font-bold text-unifeb-navy dark:text-white">
                Fórum de Dúvidas & Discussão (Etapa 3)
              </h3>
              <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted max-w-md mx-auto leading-relaxed">
                Aqui os integrantes poderão trocar mensagens rápidas, agendar horários de estudo na biblioteca e responder perguntas sobre os conteúdos da aula.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
