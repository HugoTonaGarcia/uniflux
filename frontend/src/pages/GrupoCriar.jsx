import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, AlertCircle, Loader2, Info } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';

export default function GrupoCriar() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [cursos, setCursos] = useState([]);
  const [nome, setNome] = useState('');
  const [disciplina, setDisciplina] = useState('');
  const [cursoId, setCursoId] = useState('');
  const [semestre, setSemestre] = useState('');
  const [descricao, setDescricao] = useState('');

  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [carregandoCursos, setCarregandoCursos] = useState(true);

  // Redireciona se não estiver logado
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  // Carregar cursos disponíveis
  useEffect(() => {
    async function carregarCursos() {
      try {
        setCarregandoCursos(true);
        const dados = await apiFetch('/api/cursos');
        setCursos(dados || []);
        // Pré-seleciona o curso do aluno logado
        if (user?.curso_id) {
          setCursoId(String(user.curso_id));
        } else if (dados?.length > 0) {
          setCursoId(String(dados[0].id));
        }
        // Pré-seleciona o semestre do aluno logado
        if (user?.semestre) {
          setSemestre(String(user.semestre));
        }
      } catch (err) {
        console.error('Erro ao carregar cursos:', err);
        setErro('Não foi possível carregar a lista de cursos.');
      } finally {
        setCarregandoCursos(false);
      }
    }

    if (isAuthenticated) {
      carregarCursos();
    }
  }, [isAuthenticated, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (!nome.trim() || !disciplina.trim() || !cursoId || !descricao.trim()) {
      setErro('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    try {
      setCarregando(true);

      const payload = {
        nome: nome.trim(),
        disciplina: disciplina.trim(),
        curso_id: Number(cursoId),
        semestre: semestre ? Number(semestre) : null,
        descricao: descricao.trim(),
      };

      const grupoCriado = await apiFetch('/api/grupos', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      navigate(`/grupos/${grupoCriado.id}`);
    } catch (err) {
      setErro(err.message || 'Erro ao criar o grupo de estudo.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-left">
      {/* Botão Voltar */}
      <Link
        to="/grupos"
        className="inline-flex items-center space-x-1.5 text-xs font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline min-h-[36px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar para Grupos de Estudo</span>
      </Link>

      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white">
            Criar Grupo de Estudo
          </h1>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
            Preencha os dados abaixo para formar uma nova comunidade de estudos para a sua disciplina.
          </p>
        </div>

        {/* Aviso de Regra de Negócio */}
        <div className="mb-6 p-3.5 bg-unifeb-cyan-subtle dark:bg-unifeb-dark-bg border border-unifeb-cyan/30 rounded flex items-start space-x-2.5 text-xs text-unifeb-text dark:text-unifeb-dark-text">
          <Info className="w-4 h-4 text-unifeb-cyan shrink-0 mt-0.5" />
          <span>
            Ao criar o grupo, você será vinculado automaticamente como membro e criador.
          </span>
        </div>

        {/* Mensagem de Erro */}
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
          {/* Nome do Grupo */}
          <div>
            <label
              htmlFor="nome"
              className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
            >
              Nome do Grupo *
            </label>
            <input
              id="nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="ex: Algoritmos e Estrutura de Dados I"
              maxLength={100}
              required
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan min-h-[44px]"
            />
          </div>

          {/* Disciplina */}
          <div>
            <label
              htmlFor="disciplina"
              className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
            >
              Disciplina Relacionada *
            </label>
            <input
              id="disciplina"
              type="text"
              value={disciplina}
              onChange={(e) => setDisciplina(e.target.value)}
              placeholder="ex: Algoritmos I"
              maxLength={80}
              required
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Curso */}
            <div>
              <label
                htmlFor="curso"
                className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
              >
                Curso *
              </label>
              <select
                id="curso"
                value={cursoId}
                onChange={(e) => setCursoId(e.target.value)}
                disabled={carregandoCursos}
                required
                className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan min-h-[44px]"
              >
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>

            {/* Semestre Recomendado */}
            <div>
              <label
                htmlFor="semestre"
                className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
              >
                Semestre Recomendado
              </label>
              <select
                id="semestre"
                value={semestre}
                onChange={(e) => setSemestre(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan min-h-[44px]"
              >
                <option value="">Livre (todos os semestres)</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
                  <option key={s} value={s}>
                    {s}º Semestre
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Descrição */}
          <div>
            <label
              htmlFor="descricao"
              className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
            >
              Descrição do Grupo *
            </label>
            <textarea
              id="descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Explique os objetivos do grupo, horários habituais de estudo e matérias que serão revisadas..."
              rows={4}
              maxLength={500}
              required
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan"
            />
            <p className="text-[11px] text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1 text-right">
              {descricao.length}/500 caracteres
            </p>
          </div>

          {/* Ações */}
          <div className="pt-4 flex items-center justify-end space-x-3">
            <Link
              to="/grupos"
              className="px-4 py-2 border border-unifeb-border dark:border-unifeb-dark-border rounded text-sm font-semibold text-unifeb-text-muted dark:text-unifeb-dark-text-muted hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-bg transition-colors min-h-[44px] flex items-center"
            >
              Cancelar
            </Link>

            <button
              type="submit"
              disabled={carregando}
              className="px-5 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center space-x-2 transition-colors min-h-[44px] disabled:opacity-70"
            >
              {carregando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                  <span>Cadastrando grupo...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Criar Grupo</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
