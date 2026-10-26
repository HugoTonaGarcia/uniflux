import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, AlertCircle, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (!email.trim() || !senha) {
      setErro('Por favor, preencha todos os campos.');
      return;
    }

    try {
      setCarregando(true);
      await login(email, senha);
      navigate('/');
    } catch (err) {
      setErro(err.message || 'Falha ao autenticar. Verifique seus dados.');
    } finally {
      setCarregando(false);
    }
  };

  const preencherDemo = (demoEmail, demoSenha) => {
    setEmail(demoEmail);
    setSenha(demoSenha);
    setErro('');
  };

  return (
    <div className="max-w-md mx-auto pt-4 md:pt-10">
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 sm:p-8">
        {/* Cabeçalho do formulário */}
        <div className="text-left mb-6">
          <h1 className="text-2xl font-bold text-unifeb-navy dark:text-white">
            Acessar o Uniflux
          </h1>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
            Entre com seu e-mail institucional e senha acadêmica.
          </p>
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
              htmlFor="email"
              className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
            >
              E-mail
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ex: aluno@uniflux.demo"
              required
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan"
            />
          </div>

          <div>
            <label
              htmlFor="senha"
              className="block text-xs font-bold text-unifeb-navy dark:text-unifeb-dark-text uppercase tracking-wider mb-1"
            >
              Senha
            </label>
            <input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Sua senha de acesso"
              required
              className="w-full px-3 py-2 text-sm border border-unifeb-border dark:border-unifeb-dark-border rounded bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white focus:outline-none focus:border-unifeb-cyan"
            />
          </div>

          <button
            type="submit"
            disabled={carregando}
            className="w-full py-2.5 px-4 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white font-semibold text-sm rounded flex items-center justify-center space-x-2 transition-colors duration-150 min-h-[44px] disabled:opacity-70"
          >
            {carregando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />
                <span>Entrando...</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Entrar no Uniflux</span>
              </>
            )}
          </button>
        </form>

        {/* Atalhos para a banca de avaliação do Hackathon (somente quando VITE_SHOW_DEMO_LOGIN === 'true') */}
        {import.meta.env.VITE_SHOW_DEMO_LOGIN === 'true' && (
          <div className="mt-6 pt-5 border-t border-unifeb-border dark:border-unifeb-dark-border">
            <div className="flex items-center space-x-1.5 text-xs font-semibold text-unifeb-gold mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Contas de Teste Rápido (Demonstração):</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => preencherDemo('calouro@uniflux.demo', 'calouro123')}
                className="px-2 py-1.5 text-xs text-left bg-unifeb-surface dark:bg-unifeb-dark-bg hover:bg-unifeb-cyan-subtle dark:hover:bg-unifeb-dark-bg/80 border border-unifeb-border dark:border-unifeb-dark-border rounded"
              >
                <span className="block font-bold text-unifeb-navy dark:text-white">Calouro SI</span>
                <span className="text-[10px] text-unifeb-text-muted">1º sem. (zerado)</span>
              </button>
              <button
                type="button"
                onClick={() => preencherDemo('mariana.duarte@uniflux.demo', 'senha123')}
                className="px-2 py-1.5 text-xs text-left bg-unifeb-surface dark:bg-unifeb-dark-bg hover:bg-unifeb-cyan-subtle dark:hover:bg-unifeb-dark-bg/80 border border-unifeb-border dark:border-unifeb-dark-border rounded"
              >
                <span className="block font-bold text-unifeb-navy dark:text-white">Veterana SI</span>
                <span className="text-[10px] text-unifeb-text-muted">5º sem. (em grupos)</span>
              </button>
              <button
                type="button"
                onClick={() => preencherDemo('admin@uniflux.demo', '')}
                className="px-2 py-1.5 text-xs text-left bg-unifeb-surface dark:bg-unifeb-dark-bg hover:bg-unifeb-cyan-subtle dark:hover:bg-unifeb-dark-bg/80 border border-unifeb-border dark:border-unifeb-dark-border rounded"
                title="Preenche o e-mail do admin; digite a senha configurada no SEED_ADMIN_PASSWORD"
              >
                <span className="block font-bold text-unifeb-navy dark:text-white">Administrador</span>
                <span className="text-[10px] text-unifeb-text-muted">Senha via SEED_ADMIN_PASSWORD</span>
              </button>
            </div>
          </div>
        )}

        {/* Link para cadastro */}
        <div className="mt-6 text-center text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
          Ainda não possui conta?{' '}
          <Link
            to="/cadastro"
            className="text-unifeb-cyan hover:underline font-bold"
          >
            Cadastre-se aqui
          </Link>
        </div>
      </div>
    </div>
  );
}
