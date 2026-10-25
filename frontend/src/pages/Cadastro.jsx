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

  const { cadastro } = useAuth();
  const navigate = useNavigate();

  // Carregar lista de cursos cadastrados no backend
  useEffect(() => {
    async function carregarCursos() {
      try {
        const dados = await apiFetch('/api/cursos');
        setCursos(dados);
        if (dados.length > 0) {
          // Seleciona Sistemas de Informação por padrão se existir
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
    <div className="max-w-lg mx-auto pt-4 md:pt-8">
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 sm:p-8">
        {/* Aviso de Demonstração exigido */}
        <div className="mb-5 px-3 py-2 bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
          <span className="font-semibold text-unifeb-gold mr-1">Aviso:</span>
          Versão de demonstração: use dados fictícios.
        </div>

        {/* Cabeçalho */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-left">
            <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white">
              Criar Conta Acadêmica
            </h1>
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
              Junte-se à comunidade estudantil da UNIFEB.
            </p>
          </div>
          {/* Prévia do Avatar gerado pelas iniciais */}
          <div className="text-center">
            <Avatar nome={nome || 'Seu Nome'} tamanho="lg" />
            <span className="block text-[10px] text-unifeb-text-muted mt-1">Prévia</span>
          </div>
        </div>

        {/* Mensagem de erro */}
        {erro && (
          <div
            role="alert"
            className="mb-5 p-3 rounded bg-unifeb-error-bg text-unifeb-error border border-red-200 text-sm flex items-start space-x-2"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{erro}</span>
          </div>
        )}

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="nome"
              className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
            >
              Nome Completo
            </label>
            <input
              id="nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="ex: João da Silva"
              required
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
            >
              E-mail Institucional
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ex: joao.silva@unifeb.edu.br"
              required
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="curso"
                className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
              >
                Curso de Graduação
              </label>
              {carregandoCursos ? (
                <div className="px-3 py-2 text-xs text-unifeb-text-muted border rounded flex items-center space-x-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Carregando cursos...</span>
                </div>
              ) : (
                <select
                  id="curso"
                  value={cursoId}
                  onChange={(e) => setCursoId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan"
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
                className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
              >
                Semestre Atual
              </label>
              <select
                id="semestre"
                value={semestre}
                onChange={(e) => setSemestre(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan"
              >
                {Array.from({ length: 10 }, (_, i) => i + 1).map((s) => (
                  <option key={s} value={s}>
                    {s}º Semestre {s === 1 ? '(Calouro)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="senha"
              className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
            >
              Criar Senha
            </label>
            <input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Mínimo de 6 caracteres"
              required
              minLength={6}
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan"
            />
          </div>

          <button
            type="submit"
            disabled={submetendo}
            className="w-full py-2.5 px-4 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white font-semibold text-sm rounded flex items-center justify-center space-x-2 transition-colors duration-150 min-h-[44px] disabled:opacity-70 mt-2"
          >
            {submetendo ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                <span>Criando conta...</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Concluir Cadastro</span>
              </>
            )}
          </button>
        </form>

        {/* Link para login */}
        <div className="mt-6 text-center text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
          Já possui cadastro?{' '}
          <Link
            to="/login"
            className="text-unifeb-cyan hover:underline font-bold"
          >
            Faça login aqui
          </Link>
        </div>
      </div>
    </div>
  );
}
