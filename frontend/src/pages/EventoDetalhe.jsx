import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  Trash2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';
import Avatar from '../components/common/Avatar.jsx';
import SeloPapel from '../components/common/SeloPapel.jsx';
import Comentarios from '../components/common/Comentarios.jsx';
import { formatarDataHora, formatarData } from '../utils/date.js';

export default function EventoDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [evento, setEvento] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // Ação de alternar presença
  const [acaoCarregando, setAcaoCarregando] = useState(false);

  // Ação de excluir evento
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  const carregarEvento = useCallback(async () => {
    try {
      setCarregando(true);
      setErro('');
      const dados = await apiFetch(`/api/eventos/${id}`);
      setEvento(dados);
    } catch (err) {
      setErro(err.message || 'Não foi possível carregar os dados deste evento.');
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useEffect(() => {
    carregarEvento();
  }, [carregarEvento]);

  const handleAlternarPresenca = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      setAcaoCarregando(true);
      const resposta = await apiFetch(`/api/eventos/${id}/presenca`, {
        method: 'POST',
      });

      // Recarrega os dados completos para atualizar a lista de confirmados
      await carregarEvento();
    } catch (err) {
      alert(err.message || 'Erro ao alterar presença no evento.');
    } finally {
      setAcaoCarregando(false);
    }
  };

  const handleExcluirEvento = async () => {
    try {
      setExcluindo(true);
      await apiFetch(`/api/eventos/${id}`, { method: 'DELETE' });
      navigate('/eventos');
    } catch (err) {
      alert(err.message || 'Erro ao excluir o evento.');
      setExcluindo(false);
    }
  };

  if (carregando) {
    return (
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-12 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-unifeb-cyan mx-auto mb-2" />
        <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
          Carregando informações do evento...
        </p>
      </div>
    );
  }

  if (erro || !evento) {
    return (
      <div className="space-y-4 text-left">
        <Link
          to="/eventos"
          className="inline-flex items-center space-x-1.5 text-sm font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para eventos e palestras</span>
        </Link>
        <div className="p-6 bg-white dark:bg-unifeb-dark-card border border-red-200 dark:border-red-900 rounded-lg text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-unifeb-error mx-auto stroke-1" />
          <h2 className="text-lg font-bold text-unifeb-navy dark:text-white">
            Evento não disponível
          </h2>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted max-w-md mx-auto">
            {erro || 'O evento solicitado não foi encontrado ou está indisponível.'}
          </p>
        </div>
      </div>
    );
  }

  const podeExcluir = evento.is_criador || user?.papel === 'admin';

  return (
    <div className="space-y-6 text-left">
      <Link
        to="/eventos"
        className="inline-flex items-center space-x-1.5 text-sm font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar para eventos e palestras</span>
      </Link>

      {/* Cartão principal do evento */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-block px-2 py-0.5 text-xs font-semibold bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-white border border-unifeb-border dark:border-unifeb-dark-border rounded">
                {evento.curso?.nome || 'Geral (Todos os cursos)'}
              </span>
              {evento.grupo && (
                <Link
                  to={`/grupos/${evento.grupo.id}`}
                  className="inline-block px-2 py-0.5 text-xs font-semibold bg-unifeb-cyan-subtle dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-unifeb-cyan border border-unifeb-cyan/20 rounded hover:underline"
                >
                  Grupo: {evento.grupo.nome}
                </Link>
              )}
              {evento.is_confirmado && (
                <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-unifeb-success-bg text-unifeb-success border border-green-200 rounded">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                  Presença confirmada
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white leading-tight">
              {evento.titulo}
            </h1>

            <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted font-medium pt-1">
              <div className="flex items-center space-x-1.5 text-unifeb-navy dark:text-unifeb-cyan font-semibold">
                <Clock className="w-4 h-4" />
                <span>{formatarDataHora(evento.data_hora)}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <MapPin className="w-4 h-4 text-unifeb-text-muted" />
                <span>{evento.local}</span>
              </div>
            </div>

            <div className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted flex items-center flex-wrap gap-1.5">
              <span>Organizado por</span>
              <strong className="text-unifeb-navy dark:text-white font-semibold">
                {evento.criador?.nome}
              </strong>
              <SeloPapel papel={evento.criador?.papel} />
              <span>em {formatarData(evento.criado_em)}</span>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                disabled={acaoCarregando}
                onClick={handleAlternarPresenca}
                className={`px-4 py-2 text-sm font-semibold rounded flex items-center space-x-1.5 transition-colors min-h-[44px] ${
                  evento.is_confirmado
                    ? 'bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-text border border-unifeb-border dark:border-unifeb-dark-border hover:text-unifeb-error hover:border-red-300'
                    : 'bg-unifeb-navy hover:bg-unifeb-navy-hover text-white'
                }`}
              >
                {acaoCarregando ? (
                  <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                ) : evento.is_confirmado ? (
                  <span>Cancelar presença</span>
                ) : (
                  <span>Confirmar presença</span>
                )}
              </button>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded transition-colors min-h-[44px] flex items-center"
              >
                Faça login para confirmar
              </Link>
            )}

            {podeExcluir && !confirmarExclusao && (
              <button
                type="button"
                onClick={() => setConfirmarExclusao(true)}
                className="p-2.5 text-unifeb-text-muted hover:text-unifeb-error hover:bg-red-50 dark:hover:bg-red-950/30 border border-unifeb-border dark:border-unifeb-dark-border rounded min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
                title="Excluir este evento"
                aria-label="Excluir este evento"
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
              <span>Tem certeza de que deseja excluir este evento?</span>
            </div>
            <p className="text-unifeb-text dark:text-unifeb-dark-text pl-6">
              Esta ação removerá o evento e todas as presenças confirmadas e comentários.
            </p>
            <div className="pl-6 flex items-center space-x-3">
              <button
                type="button"
                disabled={excluindo}
                onClick={handleExcluirEvento}
                className="px-4 py-2 bg-unifeb-error hover:bg-red-700 text-white font-semibold rounded min-h-[44px] text-sm"
              >
                {excluindo ? 'Excluindo...' : 'Sim, excluir evento'}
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
            Sobre o evento
          </h2>
          <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text leading-relaxed whitespace-pre-line">
            {evento.descricao}
          </p>
        </div>
      </div>

      {/* Lista de presença confirmada com avatares */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-unifeb-border dark:border-unifeb-dark-border pb-3">
          <h3 className="text-base font-bold text-unifeb-navy dark:text-white flex items-center space-x-2">
            <Users className="w-4 h-4 text-unifeb-cyan" />
            <span>Presenças confirmadas ({evento.total_confirmados})</span>
          </h3>
        </div>

        {evento.confirmados?.length === 0 ? (
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted py-2">
            Nenhuma presença confirmada ainda. Seja o primeiro a confirmar!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {evento.confirmados.map((aluno) => (
              <div
                key={aluno.id}
                className="p-3 bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded flex items-center space-x-3"
              >
                <Avatar avatar={aluno.avatar} nome={aluno.nome} tamanho="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span className="font-semibold text-sm text-unifeb-navy dark:text-white truncate">
                      {aluno.nome}
                    </span>
                    <SeloPapel papel={aluno.papel} />
                  </div>
                  <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted truncate block">
                    {aluno.curso?.nome}{' '}
                    {aluno.semestre && aluno.papel === 'aluno'
                      ? `• ${aluno.semestre}º termo`
                      : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Seção de comentários reutilizável (Etapa 3 - Requisito B) */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6">
        <Comentarios eventoId={evento.id} />
      </div>
    </div>
  );
}
