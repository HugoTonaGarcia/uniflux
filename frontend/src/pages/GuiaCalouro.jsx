import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  Building,
  Clock,
  Loader2,
  HelpCircle,
  MessageSquare,
  MapPin,
  X,
} from 'lucide-react';
import { apiFetch } from '../services/api.js';
import DuvidasAlunos from '../components/guia/DuvidasAlunos.jsx';
import MapaCampus from '../components/guia/MapaCampus.jsx';

export default function GuiaCalouro() {
  const [searchParams, setSearchParams] = useSearchParams();
  const abaQuery = searchParams.get('aba');
  const duvidaQueryId = searchParams.get('duvida') ? Number(searchParams.get('duvida')) : null;

  const [abaAtiva, setAbaAtiva] = useState(() => {
    if (abaQuery === 'duvidas' || duvidaQueryId) return 'duvidas';
    if (abaQuery === 'servicos') return 'servicos';
    return 'faq';
  });

  useEffect(() => {
    if (abaQuery === 'duvidas' || duvidaQueryId) {
      setAbaAtiva('duvidas');
    } else if (abaQuery === 'servicos') {
      setAbaAtiva('servicos');
    } else if (abaQuery === 'faq') {
      setAbaAtiva('faq');
    }
  }, [abaQuery, duvidaQueryId]);

  // FAQ state
  const [faqItens, setFaqItens] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('todas');
  const [buscaFaq, setBuscaFaq] = useState('');
  const [itensAbertos, setItensAbertos] = useState({});
  const [carregandoFaq, setCarregandoFaq] = useState(true);

  // Serviços e mapa state
  const [servicos, setServicos] = useState([]);
  const [buscaServicos, setBuscaServicos] = useState('');
  const [carregandoServicos, setCarregandoServicos] = useState(true);
  const [marcadorAtivoId, setMarcadorAtivoId] = useState(null);
  const [focoMapaContador, setFocoMapaContador] = useState(0);
  const mapaContainerRef = useRef(null);

  const obterMarcadorDoServico = (serv) => {
    if (serv.bloco_mapa !== null && serv.bloco_mapa !== undefined && serv.bloco_mapa !== '') {
      return String(serv.bloco_mapa);
    }
    const texto = `${serv.nome || ''} ${serv.bloco || ''}`.toLowerCase();
    if (texto.includes('portaria 2')) return 'P2';
    if (texto.includes('portaria 3')) return 'P3';
    if (texto.includes('portaria')) return 'P1';
    return null;
  };

  const handleVerNoMapa = (serv) => {
    const idMarcador = obterMarcadorDoServico(serv);
    if (idMarcador) {
      setMarcadorAtivoId(idMarcador);
      setFocoMapaContador((c) => c + 1);
    }
    if (mapaContainerRef.current) {
      mapaContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Carregar dados de FAQ
  useEffect(() => {
    async function carregarFaq() {
      try {
        setCarregandoFaq(true);
        const dados = await apiFetch('/api/guia/faq');
        setFaqItens(dados.itens || []);
        setCategorias(dados.categorias || []);
      } catch (err) {
        console.error('Erro ao carregar FAQ:', err);
      } finally {
        setCarregandoFaq(false);
      }
    }
    carregarFaq();
  }, []);

  // Carregar dados de Serviços
  useEffect(() => {
    async function carregarServicos() {
      try {
        setCarregandoServicos(true);
        const dados = await apiFetch('/api/guia/servicos');
        setServicos(dados || []);
      } catch (err) {
        console.error('Erro ao carregar serviços:', err);
      } finally {
        setCarregandoServicos(false);
      }
    }
    carregarServicos();
  }, []);

  const handleTrocarAba = (novaAba) => {
    setAbaAtiva(novaAba);
    if (searchParams.has('aba') || searchParams.has('duvida')) {
      setSearchParams({});
    }
  };

  // Alternar acordeão do FAQ
  const toggleAcordeao = (id) => {
    setItensAbertos((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Filtragem no cliente para resposta instantânea
  const faqFiltrados = faqItens.filter((item) => {
    const correspondeCategoria =
      categoriaSelecionada === 'todas' || item.categoria === categoriaSelecionada;

    const termo = buscaFaq.toLowerCase().trim();
    const correspondeBusca =
      !termo ||
      item.pergunta.toLowerCase().includes(termo) ||
      item.resposta.toLowerCase().includes(termo);

    return correspondeCategoria && correspondeBusca;
  });

  const servicosFiltrados = servicos.filter((serv) => {
    const termo = buscaServicos.toLowerCase().trim();
    if (!termo) return true;

    return (
      serv.nome.toLowerCase().includes(termo) ||
      serv.descricao.toLowerCase().includes(termo) ||
      serv.bloco.toLowerCase().includes(termo) ||
      serv.sala.toLowerCase().includes(termo)
    );
  });

  return (
    <div className="space-y-6 text-left">
      {/* Cabeçalho da página (sóbrio, funcional, sem marketing) */}
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-5 sm:p-6">
        <h1 className="text-xl sm:text-2xl font-bold text-unifeb-navy dark:text-white">
          Guia do aluno
        </h1>
        <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-1">
          Orientações essenciais, perguntas oficiais, dúvidas dos alunos e localização dos serviços do campus.
        </p>

        {/* Alternador de 3 abas acessível */}
        <div
          className="flex flex-wrap items-center gap-2 mt-5 border-b border-unifeb-border dark:border-unifeb-dark-border"
          role="tablist"
          aria-label="Seções do guia do aluno"
        >
          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'faq'}
            aria-controls="painel-faq"
            id="aba-faq"
            onClick={() => handleTrocarAba('faq')}
            className={`pb-3 px-3 text-sm font-semibold transition-colors border-b-2 min-h-[44px] flex items-center space-x-2 ${
              abaAtiva === 'faq'
                ? 'border-unifeb-cyan text-unifeb-navy dark:text-white'
                : 'border-transparent text-unifeb-text-muted hover:text-unifeb-navy dark:text-unifeb-dark-text-muted dark:hover:text-white'
            }`}
          >
            <HelpCircle className="w-4 h-4 text-unifeb-cyan" />
            <span>Perguntas oficiais</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'duvidas'}
            aria-controls="painel-duvidas"
            id="aba-duvidas"
            onClick={() => handleTrocarAba('duvidas')}
            className={`pb-3 px-3 text-sm font-semibold transition-colors border-b-2 min-h-[44px] flex items-center space-x-2 ${
              abaAtiva === 'duvidas'
                ? 'border-unifeb-cyan text-unifeb-navy dark:text-white'
                : 'border-transparent text-unifeb-text-muted hover:text-unifeb-navy dark:text-unifeb-dark-text-muted dark:hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-unifeb-cyan" />
            <span>Dúvidas dos alunos</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'servicos'}
            aria-controls="painel-servicos"
            id="aba-servicos"
            onClick={() => handleTrocarAba('servicos')}
            className={`pb-3 px-3 text-sm font-semibold transition-colors border-b-2 min-h-[44px] flex items-center space-x-2 ${
              abaAtiva === 'servicos'
                ? 'border-unifeb-cyan text-unifeb-navy dark:text-white'
                : 'border-transparent text-unifeb-text-muted hover:text-unifeb-navy dark:text-unifeb-dark-text-muted dark:hover:text-white'
            }`}
          >
            <Building className="w-4 h-4 text-unifeb-cyan" />
            <span>Serviços e mapa</span>
          </button>
        </div>
      </div>

      {/* ABA 1: PERGUNTAS OFICIAIS (FAQ com Acordeão Acessível) */}
      {abaAtiva === 'faq' && (
        <section
          id="painel-faq"
          role="tabpanel"
          aria-labelledby="aba-faq"
          className="space-y-4"
        >
          {/* Barra de busca e filtros */}
          <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-unifeb-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={buscaFaq}
                onChange={(e) => setBuscaFaq(e.target.value)}
                placeholder="Buscar por assunto, carteirinha, wi-fi, notas, biblioteca..."
                className="w-full pl-9 pr-9 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px] text-unifeb-text dark:text-white"
                aria-label="Buscar nas perguntas oficiais"
              />
              {buscaFaq && (
                <button
                  type="button"
                  onClick={() => setBuscaFaq('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white p-1"
                  aria-label="Limpar busca de FAQ"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {categorias.length > 0 && (
              <div
                className="flex flex-wrap items-center gap-2 pb-1 pt-1"
                role="group"
                aria-label="Filtrar por categoria"
              >
                <button
                  type="button"
                  onClick={() => setCategoriaSelecionada('todas')}
                  className={`px-3.5 py-2 text-sm font-semibold rounded-xl transition-colors min-h-[44px] flex items-center ${
                    categoriaSelecionada === 'todas'
                      ? 'bg-unifeb-navy text-white dark:bg-unifeb-cyan dark:text-unifeb-navy font-bold'
                      : 'bg-unifeb-surface text-unifeb-text dark:bg-unifeb-dark-card dark:text-unifeb-dark-text border border-unifeb-border dark:border-unifeb-dark-border hover:bg-unifeb-surface/80'
                  }`}
                  aria-pressed={categoriaSelecionada === 'todas'}
                >
                  Todas as categorias
                </button>

                {categorias.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoriaSelecionada(cat)}
                    className={`px-3.5 py-2 text-sm font-semibold rounded-xl transition-colors min-h-[44px] flex items-center ${
                      categoriaSelecionada === cat
                        ? 'bg-unifeb-navy text-white dark:bg-unifeb-cyan dark:text-unifeb-navy font-bold'
                        : 'bg-unifeb-surface text-unifeb-text dark:bg-unifeb-dark-card dark:text-unifeb-dark-text border border-unifeb-border dark:border-unifeb-dark-border hover:bg-unifeb-surface/80'
                    }`}
                    aria-pressed={categoriaSelecionada === cat}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Acordeão de Perguntas */}
          {carregandoFaq ? (
            <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-12 text-center">
              <Loader2 className="w-6 h-6 animate-spin text-unifeb-cyan mx-auto mb-2" />
              <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                Carregando perguntas oficiais...
              </p>
            </div>
          ) : faqFiltrados.length > 0 ? (
            <div className="space-y-3">
              {faqFiltrados.map((item) => {
                const aberto = !!itensAbertos[item.id];
                const conteudoId = `faq-resposta-${item.id}`;

                return (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg overflow-hidden transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => toggleAcordeao(item.id)}
                      aria-expanded={aberto}
                      aria-controls={conteudoId}
                      className="w-full p-4 flex items-center justify-between text-left hover:bg-unifeb-surface/50 dark:hover:bg-unifeb-dark-bg/40 transition-colors min-h-[48px] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-unifeb-cyan"
                    >
                      <div className="flex-1 pr-3">
                        <span className="text-xs font-semibold text-unifeb-cyan mb-1 block">
                          {item.categoria}
                        </span>
                        <h2 className="text-sm sm:text-base font-bold text-unifeb-navy dark:text-white leading-snug">
                          {item.pergunta}
                        </h2>
                      </div>
                      <ChevronDown
                        className={`w-5 h-5 text-unifeb-text-muted shrink-0 transition-transform duration-200 ${
                          aberto ? 'rotate-180 text-unifeb-cyan' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {aberto && (
                      <div
                        id={conteudoId}
                        role="region"
                        aria-label={item.pergunta}
                        className="px-4 pb-4 pt-1 text-sm text-unifeb-text dark:text-unifeb-dark-text border-t border-unifeb-border/60 dark:border-unifeb-dark-border/60 leading-relaxed bg-unifeb-surface/30 dark:bg-unifeb-dark-bg/20"
                      >
                        {item.resposta}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-8 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
              Nenhuma pergunta encontrada com o termo &ldquo;{buscaFaq}&rdquo;.
            </div>
          )}

          {/* Rodapé da aba de perguntas oficiais */}
          <p className="pt-2 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Orientações gerais. Em caso de dúvida, confirme com a coordenação do curso ou com a secretaria.
          </p>
        </section>
      )}

      {/* ABA 2: DÚVIDAS DOS ALUNOS */}
      {abaAtiva === 'duvidas' && (
        <section
          id="painel-duvidas"
          role="tabpanel"
          aria-labelledby="aba-duvidas"
        >
          <DuvidasAlunos
            duvidaInicialId={duvidaQueryId}
            onLimparDuvidaInicial={() => {
              if (searchParams.has('duvida')) {
                setSearchParams({ aba: 'duvidas' });
              }
            }}
          />
        </section>
      )}

      {/* ABA 3: SERVIÇOS E MAPA */}
      {abaAtiva === 'servicos' && (
        <section
          id="painel-servicos"
          role="tabpanel"
          aria-labelledby="aba-servicos"
          className="space-y-4"
        >
          {/* Mapa interativo no topo (altura limitada no celular e controles por teclado/toque/mouse) */}
          <MapaCampus
            containerRefExterno={mapaContainerRef}
            marcadorAtivoId={marcadorAtivoId}
            focoContador={focoMapaContador}
            onSelecionarMarcador={(id) => setMarcadorAtivoId(id)}
            servicos={servicos}
          />

          {/* Busca de serviços (a lista abaixo também é a alternativa em texto do mapa) */}
          <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-4 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h2 className="text-base font-bold text-unifeb-navy dark:text-white">
                Lista de serviços e blocos do campus
              </h2>
              <span className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                Alternativa em texto do mapa
              </span>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-unifeb-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={buscaServicos}
                onChange={(e) => setBuscaServicos(e.target.value)}
                placeholder="Buscar por nome do setor, bloco, sala ou serviço..."
                className="w-full pl-9 pr-9 py-2 text-sm bg-white dark:bg-unifeb-dark-bg border border-unifeb-border dark:border-unifeb-dark-border rounded focus:ring-2 focus:ring-unifeb-cyan focus:outline-none min-h-[44px] text-unifeb-text dark:text-white"
                aria-label="Buscar serviços do campus"
              />
              {buscaServicos && (
                <button
                  type="button"
                  onClick={() => setBuscaServicos('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white p-1"
                  aria-label="Limpar busca de serviços"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Lista de cartões de serviços */}
          {carregandoServicos ? (
            <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-12 text-center">
              <Loader2 className="w-6 h-6 animate-spin text-unifeb-cyan mx-auto mb-2" />
              <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                Carregando serviços do campus...
              </p>
            </div>
          ) : servicosFiltrados.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {servicosFiltrados.map((serv) => {
                const marcadorId = obterMarcadorDoServico(serv);
                const estaDestacado =
                  marcadorId !== null && String(marcadorAtivoId) === String(marcadorId);
                const temHorario = Boolean(serv.horario && serv.horario.trim());

                return (
                  <article
                    key={serv.id}
                    className={`bg-white dark:bg-unifeb-dark-card border rounded-lg p-5 flex flex-col justify-between space-y-4 transition-colors ${
                      estaDestacado
                        ? 'border-2 border-unifeb-cyan ring-1 ring-unifeb-cyan/40'
                        : 'border-unifeb-border dark:border-unifeb-dark-border hover:border-unifeb-cyan/50'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-unifeb-navy dark:text-white bg-unifeb-surface dark:bg-unifeb-dark-bg px-2.5 py-0.5 rounded border border-unifeb-border dark:border-unifeb-dark-border">
                          {serv.bloco}
                        </span>
                        {serv.sala && serv.sala.trim() && (
                          <span className="font-medium text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                            {serv.sala}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-unifeb-navy dark:text-white leading-snug">
                        {serv.nome}
                      </h3>

                      <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text leading-relaxed">
                        {serv.descricao}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-unifeb-border dark:border-unifeb-dark-border flex flex-wrap items-center justify-between gap-3">
                      {temHorario ? (
                        <div className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted flex items-center space-x-1.5">
                          <Clock className="w-4 h-4 text-unifeb-cyan shrink-0" aria-hidden="true" />
                          <span>{serv.horario}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
                          {serv.bloco_mapa ? `Marcador ${serv.bloco_mapa} no mapa` : 'Acesso ao campus'}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleVerNoMapa(serv)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-unifeb-surface dark:bg-unifeb-dark-bg hover:bg-unifeb-navy hover:text-white dark:hover:bg-unifeb-cyan dark:hover:text-unifeb-navy text-unifeb-navy dark:text-white border border-unifeb-border dark:border-unifeb-dark-border text-sm font-semibold transition-colors min-h-[44px]"
                        aria-label={`Ver ${serv.nome} no mapa`}
                      >
                        <MapPin className="w-4 h-4 text-unifeb-cyan group-hover:text-current shrink-0" aria-hidden="true" />
                        <span>Ver no mapa</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-8 text-center text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
              Nenhum serviço do campus encontrado com o termo &ldquo;{buscaServicos}&rdquo;.
            </div>
          )}
        </section>
      )}
    </div>
  );
}
