import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Users,
  Calendar,
  Sun,
  Moon,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Sparkles,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useTheme } from '../contexts/ThemeContext.jsx';
import { apiFetch } from '../services/api.js';
import Avatar, { AVATARES_PREDEFINIDOS } from '../components/common/Avatar.jsx';
import SeloPapel from '../components/common/SeloPapel.jsx';

export default function Perfil() {
  const { user, atualizarUsuario, logout, isAdmin, isProfessor, isStaff } = useAuth();
  const navigate = useNavigate();
  const {
    tema,
    toggleTema,
    fontScale,
    aumentarFonte,
    diminuirFonte,
    restaurarPadrao,
  } = useTheme();

  const [cursos, setCursos] = useState([]);
  const [meusGrupos, setMeusGrupos] = useState([]);
  const [meusEventos, setMeusEventos] = useState([]);
  const [carregandoDados, setCarregandoDados] = useState(true);

  // Form states
  const [nome, setNome] = useState(user?.nome || '');
  const [cursoId, setCursoId] = useState(user?.curso_id || '');
  const [semestre, setSemestre] = useState(user?.semestre || 1);
  const [avatarEscolhido, setAvatarEscolhido] = useState(user?.avatar || null);

  // Feedback states
  const [salvando, setSalvando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState('');
  const [mensagemErro, setMensagemErro] = useState('');

  // Carregar cursos e listas curtas do perfil
  useEffect(() => {
    async function inicializarPerfil() {
      try {
        setCarregandoDados(true);
        const [dadosCursos, dadosPerfil] = await Promise.all([
          apiFetch('/api/cursos'),
          apiFetch('/api/perfil'),
        ]);

        setCursos(dadosCursos || []);
        if (dadosPerfil?.usuario) {
          setNome(dadosPerfil.usuario.nome || '');
          setCursoId(dadosPerfil.usuario.curso_id || '');
          setSemestre(dadosPerfil.usuario.semestre || 1);
          setAvatarEscolhido(dadosPerfil.usuario.avatar || null);
          atualizarUsuario(dadosPerfil.usuario);
        }
        setMeusGrupos(dadosPerfil?.meus_grupos || []);
        setMeusEventos(dadosPerfil?.meus_eventos || []);
      } catch (err) {
        console.error('Erro ao carregar dados do perfil:', err);
      } finally {
        setCarregandoDados(false);
      }
    }

    inicializarPerfil();
  }, []);

  // Salvar alterações de dados do aluno
  const handleSalvarPerfil = async (e) => {
    e.preventDefault();
    setMensagemSucesso('');
    setMensagemErro('');

    if (!nome.trim() || nome.trim().length < 2) {
      setMensagemErro('O nome deve ter no mínimo 2 caracteres.');
      return;
    }
    if (nome.trim().length > 100) {
      setMensagemErro('O nome deve ter no máximo 100 caracteres.');
      return;
    }
    if (!cursoId) {
      setMensagemErro('Por favor, selecione seu curso.');
      return;
    }

    try {
      setSalvando(true);
      const payload = {
        nome: nome.trim(),
        curso_id: parseInt(cursoId, 10),
        semestre: parseInt(semestre, 10),
        avatar: avatarEscolhido,
      };

      const resposta = await apiFetch('/api/perfil', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      atualizarUsuario(resposta.usuario);
      setMensagemSucesso('Perfil atualizado com sucesso! As sugestões do Início já refletem seus dados.');
      setTimeout(() => setMensagemSucesso(''), 6000);
    } catch (err) {
      console.error('Erro ao atualizar perfil:', err);
      setMensagemErro(err.message || 'Erro ao salvar alterações do perfil.');
    } finally {
      setSalvando(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="space-y-8 text-left max-w-4xl mx-auto">
      {/* Cabeçalho da página */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <Avatar avatar={avatarEscolhido} nome={nome} tamanho="xl" />
          <div>
            <div className="flex items-center flex-wrap gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-unifeb-navy dark:text-white">
                Minha conta
              </h1>
              <SeloPapel papel={user?.papel} />
            </div>
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
              {user?.email}{' '}
              {isAdmin
                ? '• Administrador'
                : isProfessor
                ? '• Docente'
                : `• ${semestre}º termo`}
            </p>
          </div>
        </div>

        {isStaff && (
          <Link
            to="/admin"
            className="inline-flex items-center space-x-2 px-4 py-2 bg-unifeb-cyan hover:bg-unifeb-cyan-hover text-white text-sm font-semibold rounded transition-colors min-h-[44px]"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Painel administrativo</span>
          </Link>
        )}
      </div>

      {/* Alertas de feedback */}
      {mensagemSucesso && (
        <div
          role="status"
          className="p-4 bg-unifeb-success-bg border border-green-300 dark:border-green-800 text-unifeb-success rounded-lg text-sm flex items-center space-x-2"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {mensagemErro && (
        <div
          role="alert"
          className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 rounded-lg text-sm flex items-center space-x-2"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{mensagemErro}</span>
        </div>
      )}

      {/* SEÇÃO 1: DADOS DO ALUNO E SELETOR DE AVATAR */}
      <form onSubmit={handleSalvarPerfil} className="space-y-6">
        {/* Bloco 1.1: Galeria de Avatares Predefinidos */}
        <section
          className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6 space-y-4"
          aria-labelledby="titulo-secao-avatar"
        >
          <div>
            <h2
              id="titulo-secao-avatar"
              className="text-lg font-bold text-unifeb-navy dark:text-white"
            >
              Avatar do perfil
            </h2>
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
              Escolha uma composição geométrica da paleta do UNIFEB ou utilize as iniciais do seu nome.
            </p>
          </div>

          <div
            className="grid grid-cols-4 sm:grid-cols-7 gap-3 pt-2"
            role="radiogroup"
            aria-label="Opções de avatar predefinido"
          >
            {/* Opção 1: Iniciais do nome */}
            <button
              type="button"
              role="radio"
              aria-checked={avatarEscolhido === null}
              aria-label="Usar iniciais do meu nome como avatar"
              onClick={() => setAvatarEscolhido(null)}
              className={`p-2 rounded-lg border-2 flex flex-col items-center justify-center space-y-1.5 transition-all min-h-[72px] focus:outline-none focus:ring-2 focus:ring-unifeb-cyan ${
                avatarEscolhido === null
                  ? 'border-unifeb-cyan bg-unifeb-cyan/10 dark:bg-unifeb-cyan/20 ring-1 ring-unifeb-cyan'
                  : 'border-unifeb-border dark:border-unifeb-dark-border hover:border-unifeb-cyan/60 bg-unifeb-surface/50 dark:bg-unifeb-dark-bg/50'
              }`}
            >
              <Avatar avatar={null} nome={nome || 'U'} tamanho="md" />
              <span className="text-[11px] font-semibold text-unifeb-navy dark:text-white">
                Iniciais
              </span>
            </button>

            {/* Opções 2 a 13: 12 Avatares Geométricos */}
            {AVATARES_PREDEFINIDOS.map((av, index) => {
              const selecionado = avatarEscolhido === av.id;

              return (
                <button
                  key={av.id}
                  type="button"
                  role="radio"
                  aria-checked={selecionado}
                  aria-label={av.nome}
                  onClick={() => setAvatarEscolhido(av.id)}
                  className={`p-2 rounded-lg border-2 flex flex-col items-center justify-center space-y-1.5 transition-all min-h-[72px] focus:outline-none focus:ring-2 focus:ring-unifeb-cyan ${
                    selecionado
                      ? 'border-unifeb-cyan bg-unifeb-cyan/10 dark:bg-unifeb-cyan/20 ring-1 ring-unifeb-cyan'
                      : 'border-unifeb-border dark:border-unifeb-dark-border hover:border-unifeb-cyan/60 bg-unifeb-surface/50 dark:bg-unifeb-dark-bg/50'
                  }`}
                >
                  <Avatar avatar={av.id} nome={nome} tamanho="md" />
                  <span className="text-[11px] font-medium text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                    {av.nome}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bloco 1.2: Dados Cadastrais */}
        <section
          className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6 space-y-4"
          aria-labelledby="titulo-secao-dados"
        >
          <div>
            <h2
              id="titulo-secao-dados"
              className="text-lg font-bold text-unifeb-navy dark:text-white"
            >
              Dados acadêmicos
            </h2>
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
              Ao alterar curso ou termo, as recomendações da página Início e do Mural passam a refletir os novos dados.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Nome */}
            <div className="sm:col-span-2">
              <label
                htmlFor="perfil-nome"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1"
              >
                Nome completo
              </label>
              <input
                id="perfil-nome"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
                required
              />
            </div>

            {/* E-mail (somente leitura) */}
            <div className="sm:col-span-2">
              <label
                htmlFor="perfil-email"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1"
              >
                E-mail
              </label>
              <input
                id="perfil-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-3 py-2 text-sm bg-unifeb-surface/70 dark:bg-unifeb-dark-bg/60 border border-unifeb-border dark:border-unifeb-dark-border rounded text-unifeb-text-muted dark:text-unifeb-dark-text-muted cursor-not-allowed min-h-[44px]"
              />
              <span className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1 block">
                O e-mail não pode ser alterado.
              </span>
            </div>

            {/* Curso */}
            <div>
              <label
                htmlFor="perfil-curso"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1"
              >
                Graduação / Curso
              </label>
              <select
                id="perfil-curso"
                value={cursoId}
                onChange={(e) => setCursoId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
              >
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>

            {/* Termo */}
            <div>
              <label
                htmlFor="perfil-termo"
                className="block text-sm font-semibold text-unifeb-navy dark:text-white mb-1"
              >
                Termo atual
              </label>
              <select
                id="perfil-termo"
                value={semestre}
                onChange={(e) => setSemestre(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px]"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => (
                  <option key={t} value={t}>
                    {t}º termo
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex justify-end">
            <button
              type="submit"
              disabled={salvando}
              className="px-5 py-2.5 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-sm font-semibold rounded flex items-center space-x-2 transition-colors min-h-[44px]"
            >
              {salvando && <Loader2 className="w-4 h-4 animate-spin text-unifeb-cyan" />}
              <span>Salvar alterações</span>
            </button>
          </div>
        </section>
      </form>

      {/* SEÇÃO 2: ATALHOS PARA MEUS GRUPOS E MEUS PRÓXIMOS EVENTOS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Meus Grupos */}
        <section
          className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 space-y-3"
          aria-labelledby="titulo-meus-grupos-perfil"
        >
          <div className="flex items-center justify-between">
            <h2
              id="titulo-meus-grupos-perfil"
              className="text-base font-bold text-unifeb-navy dark:text-white flex items-center space-x-2"
            >
              <Users className="w-4 h-4 text-unifeb-cyan" />
              <span>Meus grupos de estudo</span>
            </h2>
            <Link
              to="/grupos"
              className="text-xs font-semibold text-unifeb-cyan hover:underline min-h-[36px] flex items-center"
            >
              Ver todos
            </Link>
          </div>

          {meusGrupos.length > 0 ? (
            <ul className="divide-y divide-unifeb-border dark:divide-unifeb-dark-border">
              {meusGrupos.map((g) => (
                <li key={g.id} className="py-2.5 first:pt-0 last:pb-0">
                  <Link
                    to={`/grupos/${g.id}`}
                    className="flex items-center justify-between text-sm hover:text-unifeb-cyan transition-colors min-h-[44px]"
                  >
                    <div>
                      <p className="font-semibold text-unifeb-navy dark:text-white leading-tight">
                        {g.nome}
                      </p>
                      <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
                        {g.disciplina} • {g.total_membros} {g.total_membros === 1 ? 'membro' : 'membros'}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-unifeb-text-muted shrink-0 ml-2" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted py-2">
              Você ainda não entrou em nenhum grupo de estudo.
            </p>
          )}
        </section>

        {/* Meus Próximos Eventos */}
        <section
          className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 space-y-3"
          aria-labelledby="titulo-meus-eventos-perfil"
        >
          <div className="flex items-center justify-between">
            <h2
              id="titulo-meus-eventos-perfil"
              className="text-base font-bold text-unifeb-navy dark:text-white flex items-center space-x-2"
            >
              <Calendar className="w-4 h-4 text-unifeb-cyan" />
              <span>Meus próximos eventos</span>
            </h2>
            <Link
              to="/eventos"
              className="text-xs font-semibold text-unifeb-cyan hover:underline min-h-[36px] flex items-center"
            >
              Ver todos
            </Link>
          </div>

          {meusEventos.length > 0 ? (
            <ul className="divide-y divide-unifeb-border dark:divide-unifeb-dark-border">
              {meusEventos.map((ev) => (
                <li key={ev.id} className="py-2.5 first:pt-0 last:pb-0">
                  <Link
                    to={`/eventos/${ev.id}`}
                    className="flex items-center justify-between text-sm hover:text-unifeb-cyan transition-colors min-h-[44px]"
                  >
                    <div>
                      <p className="font-semibold text-unifeb-navy dark:text-white leading-tight">
                        {ev.titulo}
                      </p>
                      <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
                        {ev.local}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-unifeb-text-muted shrink-0 ml-2" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted py-2">
              Nenhuma presença confirmada em eventos futuros.
            </p>
          )}
        </section>
      </div>

      {/* SEÇÃO 3: PREFERÊNCIAS DE ACESSIBILIDADE */}
      <section
        className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6 space-y-5"
        aria-labelledby="titulo-secao-acessibilidade"
      >
        <div>
          <h2
            id="titulo-secao-acessibilidade"
            className="text-lg font-bold text-unifeb-navy dark:text-white"
          >
            Acessibilidade e exibição
          </h2>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
            Ajuste o contraste de cores e a escala do tamanho de texto para uma leitura mais confortável no Uniflux.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Alternador de Modo Escuro */}
          <div className="p-4 bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded-lg flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-unifeb-navy dark:text-white">
                Tema de cores
              </p>
              <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
                {tema === 'dark' ? 'Modo escuro ativado' : 'Modo claro ativado'}
              </p>
            </div>

            <button
              type="button"
              onClick={toggleTema}
              className="px-3.5 py-2 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded text-sm font-semibold text-unifeb-navy dark:text-white flex items-center space-x-2 hover:border-unifeb-cyan transition-colors min-h-[44px]"
            >
              {tema === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-unifeb-cyan" />
                  <span>Modo claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-unifeb-cyan" />
                  <span>Modo escuro</span>
                </>
              )}
            </button>
          </div>

          {/* Controle de Tamanho da Fonte */}
          <div className="p-4 bg-unifeb-surface dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded-lg flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-unifeb-navy dark:text-white">
                Tamanho da fonte
              </p>
              <p className="text-xs text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
                Escala atual: <strong className="text-unifeb-cyan">{fontScale}%</strong>
              </p>
            </div>

            <div className="flex items-center space-x-1.5" role="group" aria-label="Controle de tamanho de fonte">
              <button
                type="button"
                onClick={diminuirFonte}
                className="px-3 py-1.5 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded text-sm font-bold text-unifeb-navy dark:text-white hover:border-unifeb-cyan transition-colors min-h-[44px] min-w-[44px]"
                aria-label="Diminuir tamanho da fonte"
              >
                A-
              </button>
              <button
                type="button"
                onClick={aumentarFonte}
                className="px-3 py-1.5 bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded text-sm font-bold text-unifeb-navy dark:text-white hover:border-unifeb-cyan transition-colors min-h-[44px] min-w-[44px]"
                aria-label="Aumentar tamanho da fonte"
              >
                A+
              </button>
            </div>
          </div>
        </div>

        {/* Botão Restaurar Padrão */}
        <div className="pt-2 flex justify-start">
          <button
            type="button"
            onClick={restaurarPadrao}
            className="px-4 py-2 border border-unifeb-border dark:border-unifeb-dark-border hover:bg-unifeb-surface dark:hover:bg-unifeb-dark-bg rounded text-sm font-semibold text-unifeb-text dark:text-unifeb-dark-text flex items-center space-x-2 transition-colors min-h-[44px]"
          >
            <RotateCcw className="w-4 h-4 text-unifeb-cyan" />
            <span>Restaurar padrão</span>
          </button>
        </div>
      </section>

      {/* SEÇÃO 4: SESSÃO DA CONTA (Sair da conta visível em toda largura) */}
      <section
        className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6 space-y-4"
        aria-labelledby="titulo-secao-sessao"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2
              id="titulo-secao-sessao"
              className="text-lg font-bold text-unifeb-navy dark:text-white"
            >
              Sessão da conta
            </h2>
            <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-0.5">
              Encerre sua sessão no Uniflux com segurança neste dispositivo.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full sm:w-auto px-5 py-2.5 bg-red-50 hover:bg-red-100 text-unifeb-error dark:bg-red-950/40 dark:hover:bg-red-900/50 dark:text-red-300 border border-red-200 dark:border-red-900 font-semibold rounded text-sm min-h-[44px] flex items-center justify-center space-x-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da conta</span>
          </button>
        </div>
      </section>
    </div>
  );
}
