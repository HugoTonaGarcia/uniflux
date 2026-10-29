import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  MessageSquare,
  Send,
  Trash2,
  Loader2,
  AlertCircle,
  CornerDownRight,
  ChevronDown,
  ChevronRight,
  ThumbsUp,
  CheckCircle2,
  EyeOff,
} from 'lucide-react';
import { apiFetch } from '../../services/api.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import Avatar from './Avatar.jsx';
import SeloPapel from './SeloPapel.jsx';
import { formatarDataHora } from '../../utils/date.js';

/**
 * Função recursiva para calcular a quantidade total de comentários válidos
 * (todos os não removidos e não ocultos na árvore inteira).
 */
function contarComentariosValidos(lista) {
  if (!Array.isArray(lista)) return 0;
  let total = 0;
  for (const c of lista) {
    if (!c.removido && !c.oculto) {
      total += 1;
    }
    if (c.respostas && c.respostas.length > 0) {
      total += contarComentariosValidos(c.respostas);
    }
  }
  return total;
}

/**
 * Função recursiva para inserir uma nova resposta no local exato da árvore
 */
function inserirRespostaNaArvore(lista, paiId, novaResposta) {
  return lista.map((no) => {
    if (no.id === paiId) {
      return {
        ...no,
        total_respostas: (no.total_respostas || 0) + 1,
        respostas: [...(no.respostas || []), novaResposta],
      };
    }
    if (no.respostas && no.respostas.length > 0) {
      return {
        ...no,
        respostas: inserirRespostaNaArvore(no.respostas, paiId, novaResposta),
      };
    }
    return no;
  });
}

/**
 * Função recursiva para atualizar um comentário após exclusão (física ou lógica)
 */
function atualizarExclusaoNaArvore(lista, idAlvo, dadosExclusao) {
  if (dadosExclusao.apagado) {
    return lista
      .filter((no) => no.id !== idAlvo)
      .map((no) => ({
        ...no,
        respostas: no.respostas
          ? atualizarExclusaoNaArvore(no.respostas, idAlvo, dadosExclusao)
          : [],
      }));
  }

  return lista.map((no) => {
    if (no.id === idAlvo) {
      return {
        ...no,
        removido: true,
        texto: '',
        autor: null,
        pode_apagar: false,
      };
    }
    if (no.respostas && no.respostas.length > 0) {
      return {
        ...no,
        respostas: atualizarExclusaoNaArvore(no.respostas, idAlvo, dadosExclusao),
      };
    }
    return no;
  });
}

/**
 * Função recursiva para remover da árvore um comentário que foi ocultado pela moderação
 */
function removerOcultoDaArvore(lista, idAlvo) {
  if (!Array.isArray(lista)) return [];
  return lista
    .filter((no) => no.id !== idAlvo)
    .map((no) => ({
      ...no,
      respostas: no.respostas ? removerOcultoDaArvore(no.respostas, idAlvo) : [],
    }));
}

/**
 * Função recursiva para localizar um comentário específico na árvore
 */
function encontrarComentarioNaArvore(lista, idAlvo) {
  if (!Array.isArray(lista) || !idAlvo) return null;
  for (const no of lista) {
    if (no.id === idAlvo) return no;
    if (no.respostas && no.respostas.length > 0) {
      const achou = encontrarComentarioNaArvore(no.respostas, idAlvo);
      if (achou) return achou;
    }
  }
  return null;
}

/**
 * Função recursiva para atualizar o voto "Útil" de um comentário na árvore
 */
function atualizarVotoNaArvore(lista, idAlvo, novoUteis, novoVotei) {
  if (!Array.isArray(lista)) return [];
  return lista.map((no) => {
    if (no.id === idAlvo) {
      return {
        ...no,
        uteis: novoUteis,
        votei: novoVotei,
      };
    }
    if (no.respostas && no.respostas.length > 0) {
      return {
        ...no,
        respostas: atualizarVotoNaArvore(no.respostas, idAlvo, novoUteis, novoVotei),
      };
    }
    return no;
  });
}

/**
 * Função recursiva para ordenar todos os níveis da árvore de comentários
 * - Se melhorRespostaId estiver no nível raiz, fixa no topo
 * - 'recentes': mais novos primeiro em todos os níveis
 * - 'uteis': mais úteis primeiro; em caso de empate, mais antigo primeiro
 */
function ordenarArvore(nos, criterio, melhorRespostaId = null, isRaiz = true) {
  if (!Array.isArray(nos)) return [];
  const copia = nos.map((no) => ({
    ...no,
    respostas: ordenarArvore(no.respostas, criterio, melhorRespostaId, false),
  }));

  copia.sort((a, b) => {
    if (isRaiz && melhorRespostaId) {
      if (a.id === melhorRespostaId) return -1;
      if (b.id === melhorRespostaId) return 1;
    }
    if (criterio === 'uteis') {
      const diffUteis = (b.uteis || 0) - (a.uteis || 0);
      if (diffUteis !== 0) return diffUteis;
      return new Date(a.criado_em) - new Date(b.criado_em);
    }
    return new Date(b.criado_em) - new Date(a.criado_em);
  });

  return copia;
}

export default function Comentarios({
  grupoId,
  eventoId,
  duvidaId,
  ordemPadrao = 'recentes',
  melhorRespostaId = null,
  podeMarcarMelhorResposta = false,
  onAlternarMelhorResposta = null,
  onTotalRespostasChange = null,
}) {
  const { user } = useAuth();
  const [comentarios, setComentarios] = useState([]);
  const [ordenacao, setOrdenacao] = useState(ordemPadrao);
  const [carregando, setCarregando] = useState(true);
  const [enviandoPrincipal, setEnviandoPrincipal] = useState(false);
  const [textoPrincipal, setTextoPrincipal] = useState('');
  const [erroPrincipal, setErroPrincipal] = useState('');
  const [excluindoId, setExcluindoId] = useState(null);
  const [ocultandoId, setOcultandoId] = useState(null);
  const [marcandoMelhorId, setMarcandoMelhorId] = useState(null);

  // Controle de resposta aberta: id do comentário alvo
  const [respondendoId, setRespondendoId] = useState(null);

  // ID do comentário para receber foco após ser publicado
  const [idParaFoco, setIdParaFoco] = useState(null);

  const carregarComentarios = useCallback(async () => {
    try {
      setCarregando(true);
      setErroPrincipal('');
      const params = new URLSearchParams();
      if (grupoId) params.append('grupo_id', grupoId);
      if (eventoId) params.append('evento_id', eventoId);
      if (duvidaId) params.append('duvida_id', duvidaId);

      const dados = await apiFetch(`/api/comentarios?${params.toString()}`);
      setComentarios(Array.isArray(dados) ? dados : []);
    } catch (err) {
      setErroPrincipal(err.message || 'Não foi possível carregar os comentários.');
    } finally {
      setCarregando(false);
    }
  }, [grupoId, eventoId, duvidaId]);

  useEffect(() => {
    carregarComentarios();
  }, [carregarComentarios]);

  const totalComentariosValidos = contarComentariosValidos(comentarios);

  useEffect(() => {
    if (onTotalRespostasChange && !carregando) {
      onTotalRespostasChange(totalComentariosValidos);
    }
  }, [totalComentariosValidos, carregando, onTotalRespostasChange]);

  // Foco no comentário recém-criado
  useEffect(() => {
    if (idParaFoco) {
      const el = document.getElementById(`comentario-${idParaFoco}`);
      if (el) {
        el.focus();
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      setIdParaFoco(null);
    }
  }, [idParaFoco, comentarios]);

  const handleSubmitPrincipal = async (e) => {
    e.preventDefault();
    if (!textoPrincipal.trim()) return;

    if (textoPrincipal.trim().length > 500) {
      setErroPrincipal('O comentário deve ter no máximo 500 caracteres.');
      return;
    }

    try {
      setEnviandoPrincipal(true);
      setErroPrincipal('');

      const corpo = {
        texto: textoPrincipal.trim(),
        grupo_id: grupoId ? Number(grupoId) : null,
        evento_id: eventoId ? Number(eventoId) : null,
        duvida_id: duvidaId ? Number(duvidaId) : null,
      };

      const novo = await apiFetch('/api/comentarios', {
        method: 'POST',
        body: JSON.stringify(corpo),
      });

      setComentarios((prev) => [novo, ...prev]);
      setTextoPrincipal('');
      setIdParaFoco(novo.id);
    } catch (err) {
      setErroPrincipal(err.message || 'Erro ao publicar comentário.');
    } finally {
      setEnviandoPrincipal(false);
    }
  };

  const handlePublicarResposta = async (paiId, textoResposta) => {
    const corpo = {
      texto: textoResposta.trim(),
      grupo_id: grupoId ? Number(grupoId) : null,
      evento_id: eventoId ? Number(eventoId) : null,
      duvida_id: duvidaId ? Number(duvidaId) : null,
      comentario_pai_id: paiId,
    };

    const novaResposta = await apiFetch('/api/comentarios', {
      method: 'POST',
      body: JSON.stringify(corpo),
    });

    setComentarios((prev) => {
      const paiRealId = novaResposta.comentario_pai_id || paiId;
      return inserirRespostaNaArvore(prev, paiRealId, novaResposta);
    });

    setRespondendoId(null);
    setIdParaFoco(novaResposta.id);
  };

  const handleExcluirComentario = async (id) => {
    if (!window.confirm('Tem certeza de que deseja apagar este comentário?')) {
      return;
    }

    try {
      setExcluindoId(id);
      const resp = await apiFetch(`/api/comentarios/${id}`, { method: 'DELETE' });

      setComentarios((prev) => atualizarExclusaoNaArvore(prev, id, resp));
      if (melhorRespostaId === id && onAlternarMelhorResposta) {
        await onAlternarMelhorResposta(null, true);
      }
    } catch (err) {
      alert(err.message || 'Erro ao remover comentário.');
    } finally {
      setExcluindoId(null);
    }
  };

  const handleOcultarComentario = async (id) => {
    if (!window.confirm('Deseja ocultar este comentário e suas respostas para os alunos?')) {
      return;
    }

    try {
      setOcultandoId(id);
      await apiFetch(`/api/comentarios/${id}/ocultar`, { method: 'PATCH' });
      setComentarios((prev) => removerOcultoDaArvore(prev, id));
      if (melhorRespostaId === id && onAlternarMelhorResposta) {
        await onAlternarMelhorResposta(null, true);
      }
    } catch (err) {
      alert(err.message || 'Não foi possível ocultar o comentário.');
    } finally {
      setOcultandoId(null);
    }
  };

  const handleMarcarMelhor = async (id) => {
    if (!onAlternarMelhorResposta) return;
    try {
      setMarcandoMelhorId(id);
      const novoId = melhorRespostaId === id ? null : id;
      await onAlternarMelhorResposta(novoId, false);
    } finally {
      setMarcandoMelhorId(null);
    }
  };

  // Voto "Útil" com atualização otimista e rollback em caso de falha
  const handleToggleUtil = async (id) => {
    const comentario = encontrarComentarioNaArvore(comentarios, id);
    if (!comentario || comentario.removido || comentario.oculto) return;

    if (user && comentario.autor && comentario.autor.id === user.id) {
      alert('Você não pode votar como útil no seu próprio comentário.');
      return;
    }

    const prevVotei = Boolean(comentario.votei);
    const prevUteis = Number(comentario.uteis) || 0;
    const optimVotei = !prevVotei;
    const optimUteis = optimVotei ? prevUteis + 1 : Math.max(0, prevUteis - 1);

    setComentarios((prev) =>
      atualizarVotoNaArvore(prev, id, optimUteis, optimVotei)
    );

    try {
      const resp = await apiFetch(`/api/comentarios/${id}/util`, {
        method: 'POST',
      });
      setComentarios((prev) =>
        atualizarVotoNaArvore(prev, id, resp.uteis, resp.votei)
      );
    } catch (err) {
      setComentarios((prev) =>
        atualizarVotoNaArvore(prev, id, prevUteis, prevVotei)
      );
      alert(err.message || 'Não foi possível registrar o voto como útil.');
    }
  };

  const comentariosOrdenados = React.useMemo(
    () => ordenarArvore(comentarios, ordenacao, melhorRespostaId, true),
    [comentarios, ordenacao, melhorRespostaId]
  );

  // Verifica se a melhor resposta é um comentário aninhado (nível > 1) para exibi-la também fixada no topo
  const melhorRespostaNo = React.useMemo(
    () => encontrarComentarioNaArvore(comentarios, melhorRespostaId),
    [comentarios, melhorRespostaId]
  );
  const melhorRespostaEhAninhada =
    melhorRespostaNo &&
    !comentarios.some((c) => c.id === melhorRespostaId);

  const caracteresRestantesPrincipal = 500 - textoPrincipal.length;
  const rotuloSecao = duvidaId ? 'Respostas' : 'Comentários';

  return (
    <div className="space-y-6 text-left">
      {/* Formulário de publicação principal */}
      <form onSubmit={handleSubmitPrincipal} className="space-y-2">
        <label
          htmlFor="novo-comentario-principal"
          className="block text-sm font-semibold text-unifeb-navy dark:text-white"
        >
          {duvidaId ? 'Responder a esta dúvida' : 'Deixe uma mensagem ou dúvida'}
        </label>
        <div className="relative">
          <textarea
            id="novo-comentario-principal"
            rows={3}
            maxLength={500}
            value={textoPrincipal}
            onChange={(e) => setTextoPrincipal(e.target.value)}
            placeholder={
              duvidaId
                ? 'Escreva sua resposta aqui (máximo 500 caracteres)...'
                : 'Escreva seu comentário aqui (máximo 500 caracteres)...'
            }
            className="w-full p-3 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan transition-colors resize-none"
          />
        </div>

        <div className="flex items-center justify-between">
          <span
            className={`text-xs ${
              caracteresRestantesPrincipal < 50
                ? 'text-unifeb-error font-semibold'
                : 'text-unifeb-text-muted dark:text-unifeb-dark-text-muted'
            }`}
          >
            {textoPrincipal.length}/500 caracteres
          </span>

          <button
            type="submit"
            disabled={enviandoPrincipal || !textoPrincipal.trim()}
            className="px-4 py-2 text-sm font-semibold bg-unifeb-navy hover:bg-unifeb-navy-hover dark:bg-unifeb-cyan dark:hover:bg-unifeb-cyan-hover text-white dark:text-unifeb-navy rounded min-h-[44px] flex items-center space-x-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {enviandoPrincipal ? (
              <Loader2 className="w-4 h-4 animate-spin text-white dark:text-unifeb-navy" />
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>{duvidaId ? 'Publicar resposta' : 'Comentar'}</span>
              </>
            )}
          </button>
        </div>

        {erroPrincipal && (
          <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded text-sm text-unifeb-error flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{erroPrincipal}</span>
          </div>
        )}
      </form>

      {/* Cabeçalho da seção de comentários com seletor de ordenação */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-unifeb-border dark:border-unifeb-dark-border pb-2 gap-2">
          <h3 className="text-base font-bold text-unifeb-navy dark:text-white flex items-center space-x-2">
            <MessageSquare className="w-4 h-4 text-unifeb-cyan" />
            <span>
              {rotuloSecao} ({totalComentariosValidos})
            </span>
          </h3>

          <div className="flex items-center gap-2">
            <label
              htmlFor="ordenar-comentarios"
              className="text-xs sm:text-sm font-medium text-unifeb-text-muted dark:text-unifeb-dark-text-muted whitespace-nowrap"
            >
              Ordenar por
            </label>
            <select
              id="ordenar-comentarios"
              value={ordenacao}
              onChange={(e) => setOrdenacao(e.target.value)}
              className="px-2.5 py-1.5 text-xs sm:text-sm rounded border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
            >
              <option value="recentes">Mais recentes</option>
              <option value="uteis">Mais úteis</option>
            </select>
          </div>
        </div>

        {/* Se a melhor resposta for um comentário aninhado, exibe cartão fixado no topo */}
        {melhorRespostaEhAninhada && !melhorRespostaNo.removido && (
          <div className="p-4 rounded-xl border-2 border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-600 text-white">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Melhor resposta
              </span>
              {podeMarcarMelhorResposta && (
                <button
                  type="button"
                  disabled={marcandoMelhorId === melhorRespostaNo.id}
                  onClick={() => handleMarcarMelhor(melhorRespostaNo.id)}
                  className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:underline min-h-[36px] px-2"
                >
                  Desmarcar melhor resposta
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Avatar
                avatar={melhorRespostaNo.autor?.avatar}
                nome={melhorRespostaNo.autor?.nome}
                tamanho="xs"
              />
              <span className="font-semibold text-sm text-unifeb-navy dark:text-white">
                {melhorRespostaNo.autor?.nome}
              </span>
              <SeloPapel papel={melhorRespostaNo.autor?.papel} />
            </div>
            <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text whitespace-pre-line">
              {melhorRespostaNo.texto}
            </p>
          </div>
        )}

        {carregando ? (
          <div className="py-8 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            <Loader2 className="w-5 h-5 animate-spin text-unifeb-cyan mx-auto mb-2" />
            <span>Carregando {rotuloSecao.toLowerCase()}...</span>
          </div>
        ) : comentarios.length === 0 ? (
          <div className="py-8 text-center bg-unifeb-surface/50 dark:bg-unifeb-dark-card/50 rounded-lg border border-dashed border-unifeb-border dark:border-unifeb-dark-border">
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
              {duvidaId
                ? 'Nenhuma resposta publicada ainda. Seja o primeiro a ajudar!'
                : 'Nenhum comentário por enquanto. Seja o primeiro a interagir!'}
            </p>
          </div>
        ) : (
          <ul role="list" aria-label="Lista de conversas" className="space-y-4">
            {comentariosOrdenados.map((c) => (
              <ItemComentario
                key={c.id}
                comentario={c}
                nivel={1}
                excluindoId={excluindoId}
                ocultandoId={ocultandoId}
                marcandoMelhorId={marcandoMelhorId}
                respondendoId={respondendoId}
                setRespondendoId={setRespondendoId}
                onPublicarResposta={handlePublicarResposta}
                onApagar={handleExcluirComentario}
                onOcultar={handleOcultarComentario}
                onToggleUtil={handleToggleUtil}
                melhorRespostaId={melhorRespostaId}
                podeMarcarMelhorResposta={podeMarcarMelhorResposta}
                onMarcarMelhor={handleMarcarMelhor}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/**
 * Componente recursivo para cada nó de comentário (estilo Reddit com linha vertical)
 */
function ItemComentario({
  comentario,
  nivel,
  excluindoId,
  ocultandoId,
  marcandoMelhorId,
  respondendoId,
  setRespondendoId,
  onPublicarResposta,
  onApagar,
  onOcultar,
  onToggleUtil,
  melhorRespostaId,
  podeMarcarMelhorResposta,
  onMarcarMelhor,
}) {
  const [recolhido, setRecolhido] = useState(false);
  const [textoResposta, setTextoResposta] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erroResposta, setErroResposta] = useState('');
  const textareaRef = useRef(null);

  const temRespostas = comentario.respostas && comentario.respostas.length > 0;
  const estaRespondendo = respondendoId === comentario.id;
  const estaExcluindo = excluindoId === comentario.id;
  const estaOcultando = ocultandoId === comentario.id;
  const ehMelhorResposta = melhorRespostaId === comentario.id;

  // Foco no textarea ao abrir a caixa de resposta
  useEffect(() => {
    if (estaRespondendo && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [estaRespondendo]);

  const handleToggleRecolher = () => {
    setRecolhido((prev) => !prev);
  };

  const handleEnviarResposta = async (e) => {
    e.preventDefault();
    if (!textoResposta.trim()) return;

    if (textoResposta.trim().length > 500) {
      setErroResposta('A resposta deve ter no máximo 500 caracteres.');
      return;
    }

    try {
      setEnviando(true);
      setErroResposta('');
      await onPublicarResposta(comentario.id, textoResposta);
      setTextoResposta('');
      if (recolhido) {
        setRecolhido(false);
      }
    } catch (err) {
      setErroResposta(err.message || 'Erro ao publicar resposta.');
    } finally {
      setEnviando(false);
    }
  };

  // Regra de recuo: 24px no desktop e 12px no celular, parando de crescer no nível 5 (desktop) e 3 (celular)
  const recuoClasse =
    nivel === 1
      ? ''
      : `${nivel >= 3 ? 'pl-2' : 'pl-3'} ${nivel >= 5 ? 'sm:pl-3' : 'sm:pl-6'}`;

  return (
    <li
      id={`comentario-${comentario.id}`}
      tabIndex={-1}
      role="listitem"
      aria-level={nivel}
      className={`focus:outline-none focus:ring-2 focus:ring-unifeb-cyan rounded transition-colors ${
        nivel === 1
          ? ehMelhorResposta
            ? 'p-4 bg-emerald-50/40 dark:bg-emerald-950/20 border-2 border-emerald-500 rounded-xl'
            : 'p-4 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-xl'
          : `relative pt-2 ${recuoClasse}`
      }`}
    >
      <div className="relative">
        {/* Selo fixado de Melhor Resposta */}
        {ehMelhorResposta && !comentario.removido && (
          <div className="mb-2.5 flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-600 text-white">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Melhor resposta
            </span>
          </div>
        )}

        {/* Cabeçalho do comentário */}
        <div className="flex items-center justify-between gap-2">
          {comentario.removido ? (
            <div className="flex items-center gap-2 text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted italic">
              <span>[comentário removido]</span>
              <span>•</span>
              <span>{formatarDataHora(comentario.criado_em)}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Avatar
                avatar={comentario.autor?.avatar}
                nome={comentario.autor?.nome}
                tamanho={nivel === 1 ? 'sm' : 'xs'}
              />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold text-sm text-unifeb-navy dark:text-white">
                  {comentario.autor?.nome || 'Estudante'}
                </span>
                <SeloPapel papel={comentario.autor?.papel} />
                <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                  • {formatarDataHora(comentario.criado_em)}
                  {comentario.autor?.curso?.nome && ` • ${comentario.autor.curso.nome}`}
                  {comentario.autor?.semestre &&
                    comentario.autor?.papel !== 'professor' &&
                    comentario.autor?.papel !== 'admin' &&
                    ` • ${comentario.autor.semestre}º termo`}
                </span>
              </div>
            </div>
          )}

          {/* Ações do cabeçalho: ocultar (admin ou professor na dúvida) e apagar (autor ou admin) */}
          <div className="flex items-center gap-1 shrink-0">
            {comentario.pode_ocultar && !comentario.removido && (
              <button
                type="button"
                disabled={estaOcultando}
                onClick={() => onOcultar(comentario.id)}
                className="p-1.5 text-unifeb-text-muted hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 rounded min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
                title="Ocultar comentário"
                aria-label={`Ocultar comentário de ${comentario.autor?.nome || 'estudante'}`}
              >
                {estaOcultando ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <EyeOff className="w-4 h-4" />
                )}
              </button>
            )}

            {comentario.pode_apagar && !comentario.removido && (
              <button
                type="button"
                disabled={estaExcluindo}
                onClick={() => onApagar(comentario.id)}
                className="p-1.5 text-unifeb-text-muted hover:text-unifeb-error hover:bg-red-50 dark:hover:bg-red-950/30 rounded min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
                title="Apagar comentário"
                aria-label={`Apagar comentário de ${comentario.autor?.nome || 'estudante'}`}
              >
                {estaExcluindo ? (
                  <Loader2 className="w-4 h-4 animate-spin text-unifeb-error" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Corpo do comentário */}
        {!comentario.removido && (
          <p className="mt-1.5 text-sm text-unifeb-text dark:text-unifeb-dark-text leading-relaxed whitespace-pre-line pl-0 sm:pl-9">
            {comentario.texto}
          </p>
        )}

        {/* Barra de Ações: Útil, Responder, Melhor Resposta e Recolher */}
        <div className="flex flex-wrap items-center gap-2 mt-2 pl-0 sm:pl-9">
          {!comentario.removido && (
            <button
              type="button"
              onClick={() => onToggleUtil(comentario.id)}
              aria-pressed={!!comentario.votei}
              aria-label={`Marcar como útil o comentário de ${comentario.autor?.nome || 'estudante'}`}
              className={`inline-flex items-center space-x-1.5 text-xs font-semibold px-2 py-1.5 min-h-[44px] rounded transition-colors ${
                comentario.votei
                  ? 'text-unifeb-cyan bg-unifeb-cyan/15 hover:bg-unifeb-cyan/25'
                  : 'text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-border/40'
              }`}
            >
              <ThumbsUp
                className={`w-3.5 h-3.5 ${comentario.votei ? 'fill-current text-unifeb-cyan' : ''}`}
                aria-hidden="true"
              />
              <span>Útil</span>
              <span className="font-bold">({comentario.uteis || 0})</span>
            </button>
          )}

          {!comentario.removido && (
            <button
              type="button"
              onClick={() => {
                setRespondendoId(estaRespondendo ? null : comentario.id);
                setTextoResposta('');
                setErroResposta('');
              }}
              aria-label={`Responder ao comentário de ${comentario.autor?.nome || 'estudante'}`}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline p-1.5 min-h-[44px] rounded transition-colors"
            >
              <CornerDownRight className="w-3.5 h-3.5" />
              <span>Responder</span>
            </button>
          )}

          {!comentario.removido && podeMarcarMelhorResposta && (
            <button
              type="button"
              disabled={marcandoMelhorId === comentario.id}
              onClick={() => onMarcarMelhor(comentario.id)}
              className={`inline-flex items-center space-x-1.5 text-xs font-semibold px-2.5 py-1.5 min-h-[44px] rounded transition-colors ${
                ehMelhorResposta
                  ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700'
                  : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {ehMelhorResposta ? 'Desmarcar melhor resposta' : 'Marcar como melhor resposta'}
              </span>
            </button>
          )}

          {temRespostas && (
            <button
              type="button"
              onClick={handleToggleRecolher}
              aria-expanded={!recolhido}
              aria-label={
                recolhido
                  ? `Mostrar ${comentario.total_respostas || comentario.respostas.length} respostas`
                  : `Recolher respostas de ${comentario.autor?.nome || 'conversa'}`
              }
              className="inline-flex items-center space-x-1 text-xs font-medium text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white p-1.5 min-h-[44px] rounded transition-colors"
            >
              {recolhido ? (
                <>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>
                    Mostrar {comentario.total_respostas || comentario.respostas.length}{' '}
                    {(comentario.total_respostas || comentario.respostas.length) === 1
                      ? 'resposta'
                      : 'respostas'}
                  </span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Recolher</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Caixa de resposta inline */}
        {estaRespondendo && (
          <form
            onSubmit={handleEnviarResposta}
            className="mt-3 p-3 bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded-lg space-y-2 ml-0 sm:ml-9"
          >
            <label
              htmlFor={`resposta-a-${comentario.id}`}
              className="block text-xs font-semibold text-unifeb-navy dark:text-white"
            >
              Respondendo a {comentario.autor?.nome || 'estudante'}
            </label>
            <textarea
              id={`resposta-a-${comentario.id}`}
              ref={textareaRef}
              rows={2}
              maxLength={500}
              value={textoResposta}
              onChange={(e) => setTextoResposta(e.target.value)}
              placeholder="Escreva sua resposta (máximo 500 caracteres)..."
              className="w-full p-2.5 text-sm rounded border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan transition-colors resize-none"
            />
            <div className="flex items-center justify-between">
              <span
                className={`text-xs ${
                  500 - textoResposta.length < 50
                    ? 'text-unifeb-error font-semibold'
                    : 'text-unifeb-text-muted dark:text-unifeb-dark-text-muted'
                }`}
              >
                {textoResposta.length}/500 caracteres
              </span>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setRespondendoId(null);
                    setTextoResposta('');
                    setErroResposta('');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white rounded min-h-[44px] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={enviando || !textoResposta.trim()}
                  className="px-3.5 py-1.5 text-xs font-semibold bg-unifeb-navy hover:bg-unifeb-navy-hover dark:bg-unifeb-cyan dark:hover:bg-unifeb-cyan-hover text-white dark:text-unifeb-navy rounded min-h-[44px] flex items-center space-x-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {enviando ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white dark:text-unifeb-navy" />
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Publicar</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {erroResposta && (
              <div className="p-2 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded text-xs text-unifeb-error flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{erroResposta}</span>
              </div>
            )}
          </form>
        )}

        {/* Respostas recursivas com linha de conversa vertical clicável */}
        {temRespostas && !recolhido && (
          <div className="relative mt-2 ml-1 sm:ml-4">
            <div
              role="button"
              tabIndex={0}
              onClick={handleToggleRecolher}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleToggleRecolher();
                }
              }}
              title="Clique para recolher esta conversa"
              aria-label="Recolher conversa"
              className="absolute left-0 top-0 bottom-0 w-3 cursor-pointer group"
            >
              <div className="w-0.5 h-full bg-unifeb-border dark:bg-unifeb-dark-border group-hover:bg-unifeb-cyan transition-colors" />
            </div>

            <ul
              role="list"
              aria-label={`Respostas ao comentário de ${comentario.autor?.nome || 'estudante'}`}
              className="space-y-3 pl-2 sm:pl-3"
            >
              {comentario.respostas.map((filho) => (
                <ItemComentario
                  key={filho.id}
                  comentario={filho}
                  nivel={nivel + 1}
                  excluindoId={excluindoId}
                  ocultandoId={ocultandoId}
                  marcandoMelhorId={marcandoMelhorId}
                  respondendoId={respondendoId}
                  setRespondendoId={setRespondendoId}
                  onPublicarResposta={onPublicarResposta}
                  onApagar={onApagar}
                  onOcultar={onOcultar}
                  onToggleUtil={onToggleUtil}
                  melhorRespostaId={melhorRespostaId}
                  podeMarcarMelhorResposta={podeMarcarMelhorResposta}
                  onMarcarMelhor={onMarcarMelhor}
                />
              ))}
            </ul>
          </div>
        )}
      </div>
    </li>
  );
}
