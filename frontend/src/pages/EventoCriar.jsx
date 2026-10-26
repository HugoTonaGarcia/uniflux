import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, AlertCircle, Loader2, Info } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';

export default function EventoCriar() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const grupoParam = searchParams.get('grupo_id');

  const [cursos, setCursos] = useState([]);
  const [meusGrupos, setMeusGrupos] = useState([]);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [dataHora, setDataHora] = useState('');
  const [local, setLocal] = useState('');
  const [cursoId, setCursoId] = useState('');
  const [grupoId, setGrupoId] = useState(grupoParam || '');

  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [carregandoDados, setCarregandoDados] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    async function carregarDadosIniciais() {
      try {
        setCarregandoDados(true);
        const [dadosCursos, dadosGrupos] = await Promise.all([
          apiFetch('/api/cursos'),
          apiFetch('/api/grupos?apenas_meus=true'),
        ]);

        setCursos(dadosCursos || []);
        setMeusGrupos(dadosGrupos || []);

        if (user?.curso_id) {
          setCursoId(String(user.curso_id));
        }

        if (grupoParam) {
          setGrupoId(grupoParam);
        }
      } catch (err) {
        console.error('Erro ao carregar dados:', err);
        setErro('Não foi possível carregar os cursos e grupos disponíveis.');
      } finally {
        setCarregandoDados(false);
      }
    }

    if (isAuthenticated) {
      carregarDadosIniciais();
    }
  }, [isAuthenticated, user, grupoParam]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (!titulo.trim() || !descricao.trim() || !dataHora || !local.trim()) {
      setErro('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    const dataObj = new Date(dataHora);
    if (isNaN(dataObj.getTime()) || dataObj <= new Date()) {
      setErro('A data e hora do evento devem estar no futuro.');
      return;
    }

    try {
      setCarregando(true);

      const payload = {
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        data_hora: dataObj.toISOString(),
        local: local.trim(),
        curso_id: cursoId ? Number(cursoId) : null,
        grupo_id: grupoId ? Number(grupoId) : null,
      };

      const eventoCriado = await apiFetch('/api/eventos', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      navigate(`/eventos/${eventoCriado.id}`);
    } catch (err) {
      setErro(err.message || 'Erro ao publicar o evento.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-left">
      <Link
        to="/eventos"
        className="inline-flex items-center space-x-1.5 text-sm font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar para eventos e palestras</span>
      </Link>

      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white">
            Criar evento
          </h1>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
            Cadastre um workshop, palestra, encontro de estudos ou atividade acadêmica.
          </p>
        </div>

        <div className="mb-6 p-3.5 bg-unifeb-cyan-subtle dark:bg-unifeb-dark-bg border border-unifeb-cyan/30 rounded flex items-start space-x-2.5 text-sm text-unifeb-text dark:text-unifeb-dark-text">
          <Info className="w-4 h-4 text-unifeb-cyan shrink-0 mt-0.5" />
          <span>
            Ao publicar o evento, sua presença como organizador será confirmada automaticamente. Se vincular a um grupo, você deve ser membro dele.
          </span>
        </div>

        {erro && (
          <div
            role="alert"
            className="mb-5 p-3 rounded bg-unifeb-error-bg text-unifeb-error border border-red-200 text-sm flex items-start space-x-2"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="titulo"
              className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
            >
              Título do evento *
            </label>
            <input
              id="titulo"
              type="text"
              required
              minLength={3}
              maxLength={100}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex.: Workshop prático de Git e GitHub"
              className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="data-hora"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
              >
                Data e hora (futura) *
              </label>
              <input
                id="data-hora"
                type="datetime-local"
                required
                value={dataHora}
                onChange={(e) => setDataHora(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
              />
            </div>

            <div>
              <label
                htmlFor="local"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
              >
                Local *
              </label>
              <input
                id="local"
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={local}
                onChange={(e) => setLocal(e.target.value)}
                placeholder="Ex.: Laboratório 2 - Bloco B"
                className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="curso"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
              >
                Curso (opcional)
              </label>
              <select
                id="curso"
                disabled={carregandoDados}
                value={cursoId}
                onChange={(e) => setCursoId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
              >
                <option value="">Geral (todos os cursos)</option>
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="grupo"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
              >
                Grupo de estudo (opcional)
              </label>
              <select
                id="grupo"
                disabled={carregandoDados}
                value={grupoId}
                onChange={(e) => setGrupoId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
              >
                <option value="">Nenhum (evento avulso)</option>
                {meusGrupos.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nome}
                  </option>
                ))}
              </select>
              <span className="block text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
                Apenas grupos em que você é membro.
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="descricao"
              className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
            >
              Descrição do evento *
            </label>
            <textarea
              id="descricao"
              rows={4}
              required
              minLength={5}
              maxLength={1000}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Explique os tópicos a serem abordados, se é necessário levar notebook ou materiais..."
              className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none resize-none"
            />
            <span className="block text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted text-right mt-1">
              {descricao.length}/1000 caracteres
            </span>
          </div>

          <div className="pt-4 border-t border-unifeb-border dark:border-unifeb-dark-border flex flex-col sm:flex-row items-center justify-end space-y-2 sm:space-y-0 sm:space-x-3">
            <Link
              to="/eventos"
              className="w-full sm:w-auto px-4 py-2 text-sm font-semibold text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white text-center min-h-[44px] flex items-center justify-center"
            >
              Cancelar
            </Link>

            <button
              type="submit"
              disabled={carregando}
              className="w-full sm:w-auto px-6 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center justify-center space-x-2 transition-colors min-h-[44px] disabled:opacity-50"
            >
              {carregando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                  <span>Publicando...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Publicar evento</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
