import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiFetch } from '../services/api.js';
import Avatar from '../components/common/Avatar.jsx';

export default function Cadastro() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [cursoId, setCursoId] = useState('');
  const [semestre, setSemestre] = useState('1');

  const [cursos, setCursos] = useState([]);
  const [carregandoCursos, setCarregandoCursos] = useState(true);
  const [erro, setErro] = useState('');
  const [submetendo, setSubmetendo] = useState(false);

  const { cadastro, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    async function carregarCursos() {
      try {
        const dados = await apiFetch('/api/cursos');
        setCursos(dados || []);
        if (dados?.length > 0) {
          const cursoSI = dados.find((c) => c.nome.includes('Sistemas'));
          setCursoId(cursoSI ? cursoSI.id.toString() : dados[0].id.toString());
        }
      } catch (err) {
        setErro('Não foi possível carregar a lista de cursos. Verifique se o servidor está ativo.');
      } finally {
        setCarregandoCursos(false);
      }
    }

    carregarCursos();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (!nome.trim() || !email.trim() || !senha || !cursoId || !semestre) {
      setErro('Por favor, preencha todos os campos do formulário.');
      return;
    }

    if (senha.length < 6) {
      setErro('A senha deve ter no mínimo 6 caracteres.');
      return;
    }

    try {
      setSubmetendo(true);
      await cadastro({
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        senha,
        curso_id: parseInt(cursoId, 10),
        semestre: parseInt(semestre, 10),
      });
      navigate('/');
    } catch (err) {
      setErro(err.message || 'Falha ao realizar cadastro. Tente novamente.');
    } finally {
      setSubmetendo(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto pt-4 md:pt-8 text-left">
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 sm:p-8">
        {/* Aviso de demonstração exigido */}
        <div className="mb-5 px-3.5 py-2.5 bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
          <span className="font-semibold text-unifeb-gold mr-1">Aviso:</span>
          Versão de demonstração: use dados fictícios.
        </div>

        {/* Cabeçalho */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white">
              Criar conta acadêmica
            </h1>
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
              Junte-se à comunidade estudantil da UNIFEB.
            </p>
          </div>
          <div className="text-center">
            <Avatar nome={nome || 'Seu Nome'} tamanho="lg" />
            <span className="block text-xs text-unifeb-text-muted mt-1">Prévia</span>
          </div>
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
              Nome completo
            </label>
            <input
              id="nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Lucas Souza"
              required
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
            >
              E-mail institucional
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ex.: lucas.souza@uniflux.demo"
              required
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="curso"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
              >
                Curso de graduação
              </label>
              {carregandoCursos ? (
                <div className="px-3 py-2 text-sm text-unifeb-text-muted border rounded flex items-center space-x-2 min-h-[44px]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Carregando...</span>
                </div>
              ) : (
                <select
                  id="curso"
                  value={cursoId}
                  onChange={(e) => setCursoId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
                >
                  {cursos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label
                htmlFor="semestre"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
              >
                Termo
              </label>
              <select
                id="semestre"
                value={semestre}
                onChange={(e) => setSemestre(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
              >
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
              htmlFor="senha"
              className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1.5"
            >
              Senha de acesso
            </label>
            <input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              required
              minLength={6}
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:ring-2 focus:ring-unifeb-cyan min-h-[44px]"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submetendo}
              className="w-full py-2.5 px-4 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center justify-center space-x-2 transition-colors min-h-[44px] disabled:opacity-50"
            >
              {submetendo ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                  <span>Cadastrando...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Cadastrar minha conta</span>
                </>
              )}
            </button>
          </div>
        </form>

        <div className="mt-6 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
          Já possui cadastro?{' '}
          <Link to="/login" className="text-unifeb-cyan hover:underline font-bold">
            Faça login aqui
          </Link>
        </div>
      </div>
    </div>
  );
}
