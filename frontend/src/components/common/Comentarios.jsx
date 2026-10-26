import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MessageSquare, Send, Trash2, Loader2, AlertCircle, CornerDownRight } from 'lucide-react';
import { apiFetch } from '../../services/api.js';
import Avatar from './Avatar.jsx';
import { formatarDataHora } from '../../utils/date.js';

export default function Comentarios({ grupoId, eventoId }) {
  const [comentarios, setComentarios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [excluindoId, setExcluindoId] = useState(null);

  // Estado para respostas
  const [respondendoA, setRespondendoA] = useState(null); // { id: number, paiId: number, autorNome: string } | null
  const [textoResposta, setTextoResposta] = useState('');
  const [enviandoResposta, setEnviandoResposta] = useState(false);
  const [erroResposta, setErroResposta] = useState('');
  const textareaRespostaRef = useRef(null);

  const carregarComentarios = useCallback(async () => {
    try {
      setCarregando(true);
      setErro('');
      const params = new URLSearchParams();
      if (grupoId) params.append('grupo_id', grupoId);
      if (eventoId) params.append('evento_id', eventoId);

      const dados = await apiFetch(`/api/comentarios?${params.toString()}`);
      setComentarios(dados || []);
    } catch (err) {
      setErro(err.message || 'Não foi possível carregar os comentários.');
    } finally {
      setCarregando(false);
    }
  }, [grupoId, eventoId]);

  useEffect(() => {
    carregarComentarios();
  }, [carregarComentarios]);

  // Foco automático ao abrir caixa de resposta
  useEffect(() => {
    if (respondendoA && textareaRespostaRef.current) {
      textareaRespostaRef.current.focus();
    }
  }, [respondendoA]);

  const handleSubmitPrincipal = async (e) => {
    e.preventDefault();
    if (!texto.trim()) return;

    if (texto.trim().length > 500) {
      setErro('O comentário deve ter no máximo 500 caracteres.');
      return;
    }

    try {
      setEnviando(true);
      setErro('');

      const corpo = {
        texto: texto.trim(),
        grupo_id: grupoId ? Number(grupoId) : null,
        evento_id: eventoId ? Number(eventoId) : null,
      };

      const novo = await apiFetch('/api/comentarios', {
        method: 'POST',
        body: JSON.stringify(corpo),
      });

      // Adiciona o novo comentário principal no topo (mais recentes primeiro)
      setComentarios((prev) => [{ ...novo, respostas: [] }, ...prev]);
      setTexto('');
    } catch (err) {
      setErro(err.message || 'Erro ao publicar comentário.');
    } finally {
      setEnviando(false);
    }
  };

  const handleAbrirResposta = (targetId, paiId, autorNome) => {
    setRespondendoA({ id: targetId, paiId, autorNome });
    setTextoResposta('');
    setErroResposta('');
  };

  const handleCancelarResposta = () => {
    setRespondendoA(null);
    setTextoResposta('');
    setErroResposta('');
  };

  const handleSubmitResposta = async (e) => {
    e.preventDefault();
    if (!respondendoA || !textoResposta.trim()) return;

    if (textoResposta.trim().length > 500) {
      setErroResposta('A resposta deve ter no máximo 500 caracteres.');
      return;
    }

    try {
      setEnviandoResposta(true);
      setErroResposta('');

      const corpo = {
        texto: textoResposta.trim(),
        grupo_id: grupoId ? Number(grupoId) : null,
        evento_id: eventoId ? Number(eventoId) : null,
        comentario_pai_id: respondendoA.paiId,
      };

      const novaResposta = await apiFetch('/api/comentarios', {
        method: 'POST',
        body: JSON.stringify(corpo),
      });

      // Adiciona a resposta ao final das respostas do comentário principal (ordem cronológica: mais antigas primeiro)
      setComentarios((prev) =>
        prev.map((c) => {
          if (c.id === respondendoA.paiId) {
            return {
              ...c,
              respostas: [...(c.respostas || []), novaResposta],
            };
          }
          return c;
        })
      );

      setTextoResposta('');
      setRespondendoA(null);
    } catch (err) {
      setErroResposta(err.message || 'Erro ao publicar resposta.');
    } finally {
      setEnviandoResposta(false);
    }
  };

  const handleExcluir = async (id, comentarioPaiId = null) => {
    const mensagemConfirmacao = comentarioPaiId
      ? 'Tem certeza de que deseja apagar esta resposta?'
      : 'Tem certeza de que deseja apagar este comentário? Todas as respostas a ele também serão apagadas.';

    if (!window.confirm(mensagemConfirmacao)) {
      return;
    }

    try {
      setExcluindoId(id);
      await apiFetch(`/api/comentarios/${id}`, { method: 'DELETE' });

      if (comentarioPaiId) {
        // Exclusão de resposta
        setComentarios((prev) =>
          prev.map((c) => {
            if (c.id === comentarioPaiId) {
              return {
                ...c,
                respostas: (c.respostas || []).filter((r) => r.id !== id),
              };
            }
            return c;
          })
        );
      } else {
        // Exclusão de comentário principal (cascateia no estado)
        setComentarios((prev) => prev.filter((c) => c.id !== id));
      }
    } catch (err) {
      alert(err.message || 'Erro ao remover comentário.');
    } finally {
      setExcluindoId(null);
    }
  };

  const caracteresRestantes = 500 - texto.length;
  const totalComentarios = comentarios.reduce(
    (acc, c) => acc + 1 + (c.respostas ? c.respostas.length : 0),
    0
  );

  return (
    <div className="space-y-6 text-left">
      {/* Formulário de publicação principal */}
      <form onSubmit={handleSubmitPrincipal} className="space-y-2">
        <label
          htmlFor="novo-comentario"
          className="block text-sm font-semibold text-unifeb-navy dark:text-white"
        >
          Deixe uma mensagem ou dúvida
        </label>
        <div className="relative">
          <textarea
            id="novo-comentario"
            rows={3}
            maxLength={500}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escreva seu comentário aqui (máximo 500 caracteres)..."
            className="w-full p-3 text-sm rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-card text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan transition-colors resize-none"
          />
        </div>

        <div className="flex items-center justify-between">
          <span
            className={`text-xs ${
              caracteresRestantes < 50
                ? 'text-unifeb-error font-semibold'
                : 'text-unifeb-text-muted dark:text-unifeb-dark-text-muted'
            }`}
          >
            {texto.length}/500 caracteres
          </span>

          <button
            type="submit"
            disabled={enviando || !texto.trim()}
            className="px-4 py-2 text-sm font-semibold bg-unifeb-navy hover:bg-unifeb-navy-hover text-white rounded min-h-[44px] flex items-center space-x-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {enviando ? (
              <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Comentar</span>
              </>
            )}
          </button>
        </div>

        {erro && (
          <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded text-sm text-unifeb-error flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{erro}</span>
          </div>
        )}
      </form>

      {/* Lista de comentários */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-unifeb-border dark:border-unifeb-dark-border pb-2">
          <h3 className="text-base font-bold text-unifeb-navy dark:text-white flex items-center space-x-2">
            <MessageSquare className="w-4 h-4 text-unifeb-cyan" />
            <span>Comentários ({totalComentarios})</span>
          </h3>
        </div>

        {carregando ? (
          <div className="py-8 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            <Loader2 className="w-5 h-5 animate-spin text-unifeb-cyan mx-auto mb-2" />
            Carregando comentários...
          </div>
        ) : comentarios.length === 0 ? (
          <div className="py-8 text-center bg-unifeb-surface/50 dark:bg-unifeb-dark-card/50 rounded-lg border border-dashed border-unifeb-border dark:border-unifeb-dark-border">
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
              Nenhum comentário por enquanto. Seja o primeiro a interagir!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {comentarios.map((c) => {
              const estaExcluindo = excluindoId === c.id;
              const estaRespondendoDiretoAoPai = respondendoA?.id === c.id;

              return (
                <div
                  key={c.id}
                  className="p-4 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg space-y-3 hover:border-unifeb-cyan/40 transition-colors"
                >
                  {/* Cabeçalho do comentário principal */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar nome={c.autor?.nome} tamanho="sm" />
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-sm text-unifeb-navy dark:text-white">
                            {c.autor?.nome}
                          </span>
                          {c.autor?.papel === 'admin' && (
                            <span className="text-[11px] font-bold text-unifeb-gold bg-unifeb-gold/10 px-1.5 py-0.2 rounded">
                              Admin
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                          {formatarDataHora(c.criado_em)}
                          {c.autor?.curso?.nome && ` • ${c.autor.curso.nome}`}
                          {c.autor?.semestre && ` • ${c.autor.semestre}º termo`}
                        </span>
                      </div>
                    </div>

                    {c.pode_apagar && (
                      <button
                        type="button"
                        disabled={estaExcluindo}
                        onClick={() => handleExcluir(c.id)}
                        className="p-2 text-unifeb-text-muted hover:text-unifeb-error hover:bg-red-50 dark:hover:bg-red-950/30 rounded min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
                        title="Apagar comentário"
                        aria-label={`Apagar comentário de ${c.autor?.nome || 'estudante'}`}
                      >
                        {estaExcluindo ? (
                          <Loader2 className="w-4 h-4 animate-spin text-unifeb-error" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Texto do comentário principal (estritamente texto puro) */}
                  <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text leading-relaxed whitespace-pre-line pl-11">
                    {c.texto}
                  </p>

                  {/* Ação de resposta ao comentário principal */}
                  <div className="pl-11 flex items-center space-x-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleAbrirResposta(c.id, c.id, c.autor?.nome)}
                      aria-label={`Responder ao comentário de ${c.autor?.nome || 'estudante'}`}
                      className="inline-flex items-center space-x-1.5 text-xs font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline p-2 min-h-[44px] rounded transition-colors"
                    >
                      <CornerDownRight className="w-3.5 h-3.5" />
                      <span>Responder</span>
                    </button>
                  </div>

                  {/* Caixa de resposta logo abaixo do comentário principal quando ativo */}
                  {estaRespondendoDiretoAoPai && (
                    <div className="pl-11 pt-1">
                      <form
                        onSubmit={handleSubmitResposta}
                        className="p-3 bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded-lg space-y-2"
                      >
                        <label
                          htmlFor={`resposta-comentario-${c.id}`}
                          className="block text-xs font-semibold text-unifeb-navy dark:text-white"
                        >
                          Respondendo a {respondendoA.autorNome}
                        </label>
                        <textarea
                          id={`resposta-comentario-${c.id}`}
                          ref={textareaRespostaRef}
                          rows={2}
                          maxLength={500}
                          value={textoResposta}
                          onChange={(e) => setTextoResposta(e.target.value)}
                          placeholder={`Escreva sua resposta (máximo 500 caracteres)...`}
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
                              onClick={handleCancelarResposta}
                              className="px-3 py-1.5 text-xs font-semibold text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white rounded min-h-[44px] transition-colors"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              disabled={enviandoResposta || !textoResposta.trim()}
                              className="px-3.5 py-1.5 text-xs font-semibold bg-unifeb-navy hover:bg-unifeb-navy-hover text-white rounded min-h-[44px] flex items-center space-x-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {enviandoResposta ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-unifeb-cyan" />
                              ) : (
                                <>
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Responder</span>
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
                    </div>
                  )}

                  {/* Respostas recuadas abaixo do comentário original (ordem cronológica: mais antigas primeiro) */}
                  {c.respostas && c.respostas.length > 0 && (
                    <div className="pl-4 sm:pl-10 border-l-2 border-unifeb-border dark:border-unifeb-dark-border space-y-2 mt-3 ml-4 sm:ml-5">
                      {c.respostas.map((r) => {
                        const estaExcluindoResposta = excluindoId === r.id;
                        const estaRespondendoAResposta = respondendoA?.id === r.id;

                        return (
                          <div
                            key={r.id}
                            className="p-3 bg-unifeb-surface/70 dark:bg-unifeb-dark-bg/60 border border-unifeb-border dark:border-unifeb-dark-border rounded-lg space-y-2 hover:border-unifeb-cyan/40 transition-colors"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-2.5">
                                <Avatar nome={r.autor?.nome} tamanho="sm" />
                                <div>
                                  <div className="flex items-center space-x-2">
                                    <span className="font-semibold text-sm text-unifeb-navy dark:text-white">
                                      {r.autor?.nome}
                                    </span>
                                    {r.autor?.papel === 'admin' && (
                                      <span className="text-[10px] font-bold text-unifeb-gold bg-unifeb-gold/10 px-1 py-0.2 rounded">
                                        Admin
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                                    {formatarDataHora(r.criado_em)}
                                    {r.autor?.curso?.nome && ` • ${r.autor.curso.nome}`}
                                    {r.autor?.semestre && ` • ${r.autor.semestre}º termo`}
                                  </span>
                                </div>
                              </div>

                              {r.pode_apagar && (
                                <button
                                  type="button"
                                  disabled={estaExcluindoResposta}
                                  onClick={() => handleExcluir(r.id, c.id)}
                                  className="p-2 text-unifeb-text-muted hover:text-unifeb-error hover:bg-red-50 dark:hover:bg-red-950/30 rounded min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
                                  title="Apagar resposta"
                                  aria-label={`Apagar resposta de ${r.autor?.nome || 'estudante'}`}
                                >
                                  {estaExcluindoResposta ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-unifeb-error" />
                                  ) : (
                                    <Trash2 className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                            </div>

                            {/* Texto da resposta */}
                            <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text leading-relaxed whitespace-pre-line pl-9">
                              {r.texto}
                            </p>

                            {/* Ação de responder a uma resposta (liga à conversa do comentário principal) */}
                            <div className="pl-9 flex items-center space-x-3 pt-0.5">
                              <button
                                type="button"
                                onClick={() => handleAbrirResposta(r.id, c.id, r.autor?.nome)}
                                aria-label={`Responder à resposta de ${r.autor?.nome || 'estudante'}`}
                                className="inline-flex items-center space-x-1 text-xs font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline p-2 min-h-[44px] rounded transition-colors"
                              >
                                <CornerDownRight className="w-3 h-3" />
                                <span>Responder</span>
                              </button>
                            </div>

                            {/* Caixa de resposta aberta logo abaixo da resposta selecionada */}
                            {estaRespondendoAResposta && (
                              <div className="pl-9 pt-1">
                                <form
                                  onSubmit={handleSubmitResposta}
                                  className="p-3 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg space-y-2"
                                >
                                  <label
                                    htmlFor={`resposta-sub-${r.id}`}
                                    className="block text-xs font-semibold text-unifeb-navy dark:text-white"
                                  >
                                    Respondendo a {respondendoA.autorNome}
                                  </label>
                                  <textarea
                                    id={`resposta-sub-${r.id}`}
                                    ref={textareaRespostaRef}
                                    rows={2}
                                    maxLength={500}
                                    value={textoResposta}
                                    onChange={(e) => setTextoResposta(e.target.value)}
                                    placeholder={`Escreva sua resposta (máximo 500 caracteres)...`}
                                    className="w-full p-2.5 text-sm rounded border border-unifeb-border dark:border-unifeb-dark-border bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan transition-colors resize-none"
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
                                        onClick={handleCancelarResposta}
                                        className="px-3 py-1.5 text-xs font-semibold text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white rounded min-h-[44px] transition-colors"
                                      >
                                        Cancelar
                                      </button>
                                      <button
                                        type="submit"
                                        disabled={enviandoResposta || !textoResposta.trim()}
                                        className="px-3.5 py-1.5 text-xs font-semibold bg-unifeb-navy hover:bg-unifeb-navy-hover text-white rounded min-h-[44px] flex items-center space-x-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                      >
                                        {enviandoResposta ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin text-unifeb-cyan" />
                                        ) : (
                                          <>
                                            <Send className="w-3.5 h-3.5" />
                                            <span>Responder</span>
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
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
