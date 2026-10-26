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

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    async function carregarCursos() {
      try {
        setCarregandoCursos(true);
        const dados = await apiFetch('/api/cursos');
        setCursos(dados || []);
        if (user?.curso_id) {
          setCursoId(String(user.curso_id));
        } else if (dados?.length > 0) {
          setCursoId(String(dados[0].id));
        }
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
      <Link
        to="/grupos"
        className="inline-flex items-center space-x-1.5 text-sm font-semibold text-unifeb-navy dark:text-unifeb-cyan hover:underline min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar para grupos de estudo</span>
      </Link>

      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white">
            Criar grupo de estudo
          </h1>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
            Preencha os dados abaixo para formar uma nova comunidade de estudos para a sua disciplina.
          </p>
        </div>

        <div className="mb-6 p-3.5 bg-unifeb-cyan-subtle dark:bg-unifeb-dark-bg border border-unifeb-cyan/30 rounded flex items-start space-x-2.5 text-sm text-unifeb-text dark:text-unifeb-dark-text">
          <Info className="w-4 h-4 text-unifeb-cyan shrink-0 mt-0.5" />
          <span>
            Ao criar o grupo, você será vinculado automaticamente como membro e criador.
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
              htmlFor="nome"
              className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
            >
              Nome do grupo *
            </label>
            <input
              id="nome"
              type="text"
              required
              minLength={3}
              maxLength={100}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Cálculo I – estudo semanal"
              className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
            />
          </div>

          <div>
            <label
              htmlFor="disciplina"
              className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
            >
              Disciplina *
            </label>
            <input
              id="disciplina"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={disciplina}
              onChange={(e) => setDisciplina(e.target.value)}
              placeholder="Ex.: Algoritmos I, Cálculo Diferencial, etc."
              className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="curso"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
              >
                Curso *
              </label>
              <select
                id="curso"
                required
                disabled={carregandoCursos}
                value={cursoId}
                onChange={(e) => setCursoId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
              >
                <option value="">Selecione o curso</option>
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="semestre"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
              >
                Termo (opcional)
              </label>
              <select
                id="semestre"
                value={semestre}
                onChange={(e) => setSemestre(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
              >
                <option value="">Geral (todos os termos)</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}º termo
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="descricao"
              className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
            >
              Descrição do grupo *
            </label>
            <textarea
              id="descricao"
              rows={4}
              required
              minLength={5}
              maxLength={500}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Explique os objetivos do grupo, horários habituais de encontro e como os membros se organizam..."
              className="w-full px-3 py-2 text-sm bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text dark:text-white focus:ring-2 focus:ring-unifeb-cyan focus:outline-none resize-none"
            />
            <span className="block text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted text-right mt-1">
              {descricao.length}/500 caracteres
            </span>
          </div>

          <div className="pt-4 border-t border-unifeb-border dark:border-unifeb-dark-border flex flex-col sm:flex-row items-center justify-end space-y-2 sm:space-y-0 sm:space-x-3">
            <Link
              to="/grupos"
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
                  <span>Cadastrando...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Cadastrar grupo</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
