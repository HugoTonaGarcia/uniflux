import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  Plus,
  Trash2,
  Calendar,
  BookOpen,
  Filter,
  Loader2,
  AlertCircle,
  X,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';
import Avatar from '../components/common/Avatar.jsx';
import SeloPapel from '../components/common/SeloPapel.jsx';
import { formatarDataHora } from '../utils/date.js';

export default function Mural() {
  const { user, isStaff } = useAuth();

  const [avisos, setAvisos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [sucesso, setSucesso] = useState(null);

  // Filtro
  const [verTodosTermos, setVerTodosTermos] = useState(false);

  // Modal / Formulário de criação
  const [modalAberto, setModalAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState('');
  const [cursos, setCursos] = useState([]);

  // Campos do formulário
  const [formTitulo, setFormTitulo] = useState('');
  const [formTexto, setFormTexto] = useState('');
  const [formSemestre, setFormSemestre] = useState('');
  const [formCursoId, setFormCursoId] = useState(user?.curso_id || '');

  // Confirmação de exclusão
  const [avisoParaApagar, setAvisoParaApagar] = useState(null);
  const [apagando, setApagando] = useState(false);

  // Carregar lista de avisos
  const carregarAvisos = useCallback(async () => {
    try {
      setCarregando(true);
      setErro(null);
      const query = verTodosTermos ? '?todos_termos=true' : '';
      const dados = await apiFetch(`/api/avisos${query}`);
      setAvisos(dados);
    } catch (err) {
      console.error('Erro ao carregar mural de avisos:', err);
      setErro(err.message || 'Erro ao carregar mural de avisos.');
    } finally {
      setCarregando(false);
    }
  }, [verTodosTermos]);

  useEffect(() => {
    carregarAvisos();
  }, [carregarAvisos]);

  // Carregar cursos para professores e admins criarem avisos para qualquer curso
  useEffect(() => {
    if (isStaff) {
      apiFetch('/api/cursos')
        .then((dados) => setCursos(dados))
        .catch((err) => console.error('Erro ao carregar cursos:', err));
    }
  }, [isStaff]);

  // Abrir modal de criação
  const handleAbrirCriar = () => {
    setFormTitulo('');
    setFormTexto('');
    setFormSemestre('');
    setFormCursoId(user?.curso_id || '');
    setErroForm('');
    setModalAberto(true);
  };

  // Submeter novo aviso
  const handleCriarAviso = async (e) => {
    e.preventDefault();
    setErroForm('');

    if (!formTitulo.trim() || formTitulo.trim().length < 3) {
      setErroForm('O título deve ter no mínimo 3 caracteres.');
      return;
    }
    if (formTitulo.trim().length > 100) {
      setErroForm('O título deve ter no máximo 100 caracteres.');
      return;
    }
    if (!formTexto.trim() || formTexto.trim().length < 5) {
      setErroForm('O texto deve ter no mínimo 5 caracteres.');
      return;
    }
    if (formTexto.trim().length > 1000) {
      setErroForm('O texto deve ter no máximo 1000 caracteres.');
      return;
    }

    try {
      setSalvando(true);
      const payload = {
        titulo: formTitulo.trim(),
        texto: formTexto.trim(),
        semestre: formSemestre ? parseInt(formSemestre, 10) : null,
      };

      if (isStaff && formCursoId) {
        payload.curso_id = parseInt(formCursoId, 10);
      }

      await apiFetch('/api/avisos', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setModalAberto(false);
      setSucesso('Aviso publicado com sucesso no mural!');
      setTimeout(() => setSucesso(null), 4000);
      await carregarAvisos();
    } catch (err) {
      console.error('Erro ao publicar aviso:', err);
      setErroForm(err.message || 'Erro ao publicar aviso.');
    } finally {
      setSalvando(false);
    }
  };

  // Excluir aviso
  const handleConfirmarExclusao = async () => {
    if (!avisoParaApagar) return;

    try {
      setApagando(true);
      await apiFetch(`/api/avisos/${avisoParaApagar.id}`, { method: 'DELETE' });
      setAvisoParaApagar(null);
      setSucesso('Aviso removido com sucesso.');
      setTimeout(() => setSucesso(null), 4000);
      await carregarAvisos();
    } catch (err) {
      alert(err.message || 'Erro ao apagar aviso.');
    } finally {
      setApagando(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Cabeçalho da página */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-unifeb-navy dark:text-white">
            Mural de avisos
          </h1>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
            Comunicados e recados entre turmas e cursos do UNIFEB.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAbrirCriar}
          className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center justify-center space-x-2 transition-colors min-h-[44px] shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Criar aviso</span>
        </button>
      </div>

      {/* Alerta de sucesso */}
      {sucesso && (
        <div
          role="status"
          className="p-4 bg-unifeb-success-bg border border-green-300 dark:border-green-800 text-unifeb-success rounded-lg text-sm flex items-center space-x-2"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{sucesso}</span>
        </div>
      )}

      {/* Barra de filtros e opções */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 text-sm text-unifeb-navy dark:text-white font-medium">
          <Filter className="w-4 h-4 text-unifeb-cyan shrink-0" />
          <span>Filtro de visualização:</span>
        </div>

        <label className="flex items-center space-x-2.5 text-sm text-unifeb-text dark:text-unifeb-dark-text cursor-pointer select-none min-h-[44px]">
          <input
            type="checkbox"
            checked={verTodosTermos}
            onChange={(e) => setVerTodosTermos(e.target.checked)}
            className="w-4 h-4 rounded border-unifeb-border text-unifeb-cyan focus:ring-unifeb-cyan cursor-pointer"
          />
          <span className="font-medium">Ver todos os avisos do meu curso</span>
        </label>
      </div>

      {/* Lista de avisos */}
      {carregando ? (
        <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-12 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-unifeb-cyan mx-auto mb-2" />
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Carregando avisos do mural...
          </p>
        </div>
      ) : erro ? (
        <div className="bg-white dark:bg-unifeb-dark-card border border-red-200 dark:border-red-900 rounded-lg p-6 text-center text-sm text-red-600 dark:text-red-400">
          <AlertCircle className="w-6 h-6 mx-auto mb-2" />
          <p>{erro}</p>
        </div>
      ) : avisos.length > 0 ? (
        <div className="space-y-4" role="feed" aria-label="Avisos do mural">
          {avisos.map((av) => (
            <article
              key={av.id}
              className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 hover:border-unifeb-cyan/50 transition-colors space-y-3"
            >
              {/* Topo do cartão: Tags de curso e termo + Ação de excluir */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center space-x-2 text-xs">
                  <span className="font-semibold text-unifeb-cyan bg-unifeb-cyan/10 dark:bg-unifeb-cyan/20 px-2 py-0.5 rounded">
                    {av.curso?.nome}
                  </span>
                  <span className="font-semibold text-unifeb-navy dark:text-white bg-unifeb-surface dark:bg-unifeb-dark-bg px-2 py-0.5 rounded border border-unifeb-border dark:border-unifeb-dark-border">
                    {av.semestre ? `${av.semestre}º termo` : 'Todos os termos'}
                  </span>
                </div>

                <div className="flex items-center space-x-2 text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5 text-unifeb-text-muted" />
                    <span>{formatarDataHora(av.criado_em)}</span>
                  </div>

                  {av.pode_apagar && (
                    <button
                      type="button"
                      onClick={() => setAvisoParaApagar(av)}
                      className="p-1.5 text-unifeb-text-muted hover:text-red-600 rounded transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
                      title="Apagar este aviso"
                      aria-label={`Apagar aviso: ${av.titulo}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Título do aviso */}
              <h2 className="text-base font-bold text-unifeb-navy dark:text-white leading-snug">
                {av.titulo}
              </h2>

              {/* Conteúdo textual do aviso */}
              <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text leading-relaxed whitespace-pre-line">
                {av.texto}
              </p>

              {/* Rodapé do cartão: Autor com Avatar e Selo */}
              <div className="pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex items-center space-x-2.5">
                <Avatar avatar={av.autor?.avatar} nome={av.autor?.nome} tamanho="sm" />
                <div className="flex items-center flex-wrap gap-2 text-xs">
                  <span className="font-semibold text-unifeb-navy dark:text-white">
                    {av.autor?.nome}
                  </span>
                  <SeloPapel papel={av.autor?.papel} />
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-8 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted space-y-2">
          <Bell className="w-8 h-8 mx-auto text-unifeb-cyan/60" />
          <p className="font-semibold text-unifeb-navy dark:text-white">
            Nenhum aviso encontrado para o seu curso e termo.
          </p>
          <p>
            {verTodosTermos
              ? 'Não há comunicados postados para o seu curso até o momento.'
              : 'Marque a opção "Ver todos os avisos do meu curso" acima ou publique o primeiro comunicado.'}
          </p>
        </div>
      )}

      {/* Modal Acessível de Criação de Aviso */}
      {modalAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-aviso"
        >
          <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg max-w-lg w-full p-6 space-y-5 text-left relative shadow-lg">
            <div className="flex items-center justify-between pb-3 border-b border-unifeb-border dark:border-unifeb-dark-border">
              <h2
                id="titulo-modal-aviso"
                className="text-lg font-bold text-unifeb-navy dark:text-white"
              >
                Publicar aviso no mural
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

            <form onSubmit={handleCriarAviso} className="space-y-4">
              {/* Curso (se professor ou admin puder escolher) */}
              {isStaff && (
                <div>
                  <label
                    htmlFor="aviso-curso"
                    className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1"
                  >
                    Curso de destino
                  </label>
                  <select
                    id="aviso-curso"
                    value={formCursoId}
                    onChange={(e) => setFormCursoId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
                  >
                    {cursos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Termo opcional */}
              <div>
                <label
                  htmlFor="aviso-termo"
                  className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1"
                >
                  Termo alvo (opcional)
                </label>
                <select
                  id="aviso-termo"
                  value={formSemestre}
                  onChange={(e) => setFormSemestre(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
                >
                  <option value="">Todos os termos (geral para o curso)</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => (
                    <option key={t} value={t}>
                      {t}º termo
                    </option>
                  ))}
                </select>
                <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
                  Deixe em branco para exibir a todos os alunos do curso.
                </p>
              </div>

              {/* Título */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="aviso-titulo"
                    className="block text-sm font-semibold text-unifeb-navy dark:text-white"
                  >
                    Título do aviso
                  </label>
                  <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    {formTitulo.length}/100
                  </span>
                </div>
                <input
                  id="aviso-titulo"
                  type="text"
                  maxLength={100}
                  value={formTitulo}
                  onChange={(e) => setFormTitulo(e.target.value)}
                  placeholder="Ex.: Horário de atendimento da coordenação nesta semana"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
                  required
                />
              </div>

              {/* Texto */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="aviso-texto"
                    className="block text-sm font-semibold text-unifeb-navy dark:text-white"
                  >
                    Mensagem completa
                  </label>
                  <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    {formTexto.length}/1000
                  </span>
                </div>
                <textarea
                  id="aviso-texto"
                  rows={5}
                  maxLength={1000}
                  value={formTexto}
                  onChange={(e) => setFormTexto(e.target.value)}
                  placeholder="Escreva as orientações, datas, links ou avisos detalhados para a turma..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none resize-y min-h-[100px]"
                  required
                />
              </div>

              {/* Ações do formulário */}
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
                  disabled={salvando}
                  className="px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center space-x-2 transition-colors min-h-[44px]"
                >
                  {salvando && <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />}
                  <span>Publicar aviso</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmação de exclusão */}
      {avisoParaApagar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="alertdialog"
          aria-labelledby="titulo-apagar-aviso"
          aria-describedby="desc-apagar-aviso"
        >
          <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg max-w-md w-full p-6 space-y-4 text-left shadow-lg">
            <h2
              id="titulo-apagar-aviso"
              className="text-lg font-bold text-unifeb-navy dark:text-white"
            >
              Apagar aviso?
            </h2>
            <p
              id="desc-apagar-aviso"
              className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted"
            >
              Tem certeza de que deseja apagar o aviso &ldquo;{avisoParaApagar.titulo}&rdquo;? Esta ação não pode ser desfeita.
            </p>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setAvisoParaApagar(null)}
                className="px-4 py-2 text-sm font-semibold text-unifeb-text hover:bg-unifeb-surface dark:text-unifeb-dark-text dark:hover:bg-unifeb-dark-bg rounded transition-colors min-h-[44px]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={apagando}
                onClick={handleConfirmarExclusao}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded flex items-center space-x-2 transition-colors min-h-[44px]"
              >
                {apagando && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Apagar aviso</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
