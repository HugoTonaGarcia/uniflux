import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, MapPin, Building, X } from 'lucide-react';
import { TODOS_MARCADORES_MAPA } from '../../data/mapaBlocos.js';

const ZOOM_MIN = 1;
const ZOOM_MAX = 3;
const ZOOM_PASSO = 0.5;
const PAN_TECLADO_PASSO = 48;

export default function MapaCampus({
  marcadorAtivoId,
  focoContador = 0,
  onSelecionarMarcador,
  servicos = [],
  containerRefExterno,
}) {
  const viewportRef = useRef(null);
  const palcoRef = useRef(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [arrastando, setArrastando] = useState(false);
  const zoomRef = useRef(1);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  // Referências mutáveis para gestos de arraste e pinça no celular
  const dragRef = useRef({
    ativo: false,
    inicioX: 0,
    inicioY: 0,
    panInicialX: 0,
    panInicialY: 0,
    movimentou: false,
  });

  const pinchRef = useRef({
    ativo: false,
    distanciaInicial: 0,
    zoomInicial: 1,
  });

  // Limita o deslocamento (pan) para que a imagem não saia da área visível
  const limitarPan = useCallback((novoX, novoY, escalaAtual) => {
    const viewport = viewportRef.current;
    const palco = palcoRef.current;
    if (!viewport || !palco) {
      return { x: novoX, y: novoY };
    }

    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const pw = palco.offsetWidth * escalaAtual;
    const ph = palco.offsetHeight * escalaAtual;

    let minX = vw - pw;
    let maxX = 0;
    if (pw <= vw) {
      minX = (vw - pw) / 2;
      maxX = (vw - pw) / 2;
    }

    let minY = vh - ph;
    let maxY = 0;
    if (ph <= vh) {
      minY = (vh - ph) / 2;
      maxY = (vh - ph) / 2;
    }

    return {
      x: Math.min(maxX, Math.max(minX, novoX)),
      y: Math.min(maxY, Math.max(minY, novoY)),
    };
  }, []);

  // Centraliza o mapa em uma coordenada percentual (x%, y%)
  const centralizarNoPonto = useCallback(
    (xPct, yPct, zoomAlvo = null) => {
      const viewport = viewportRef.current;
      const palco = palcoRef.current;
      if (!viewport || !palco) return;

      const novaEscala =
        zoomAlvo !== null
          ? Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoomAlvo))
          : Math.max(zoomRef.current, 1.75);

      const vw = viewport.clientWidth;
      const vh = viewport.clientHeight;
      const pw = palco.offsetWidth;
      const ph = palco.offsetHeight;

      const pontoX = (xPct / 100) * pw;
      const pontoY = (yPct / 100) * ph;

      const desejadoX = vw / 2 - pontoX * novaEscala;
      const desejadoY = vh / 2 - pontoY * novaEscala;

      const panLimitado = limitarPan(desejadoX, desejadoY, novaEscala);
      setZoom(novaEscala);
      setPan(panLimitado);
    },
    [limitarPan]
  );

  // Quando o marcador ativo muda (ex.: clique em "Ver no mapa" ou em um marcador), centraliza nele
  useEffect(() => {
    if (!marcadorAtivoId) return;
    const marcador = TODOS_MARCADORES_MAPA.find(
      (m) => String(m.id) === String(marcadorAtivoId)
    );
    if (marcador) {
      centralizarNoPonto(marcador.x, marcador.y);
    }
  }, [marcadorAtivoId, focoContador, centralizarNoPonto]);

  // Ajusta o zoom mantendo o centro atual da visualização
  const aplicarZoom = useCallback(
    (novoZoomBruto) => {
      const novaEscala = Math.min(
        ZOOM_MAX,
        Math.max(ZOOM_MIN, Number(novoZoomBruto.toFixed(2)))
      );

      if (novaEscala === ZOOM_MIN) {
        setZoom(ZOOM_MIN);
        setPan({ x: 0, y: 0 });
        return;
      }

      const viewport = viewportRef.current;
      if (!viewport) {
        setZoom(novaEscala);
        return;
      }

      const vw = viewport.clientWidth;
      const vh = viewport.clientHeight;
      const fator = novaEscala / zoom;

      const novoX = vw / 2 - (vw / 2 - pan.x) * fator;
      const novoY = vh / 2 - (vh / 2 - pan.y) * fator;

      setZoom(novaEscala);
      setPan(limitarPan(novoX, novoY, novaEscala));
    },
    [zoom, pan, limitarPan]
  );

  const handleAumentarZoom = () => aplicarZoom(zoom + ZOOM_PASSO);
  const handleDiminuirZoom = () => aplicarZoom(zoom - ZOOM_PASSO);
  const handleRedefinir = () => {
    setZoom(ZOOM_MIN);
    setPan({ x: 0, y: 0 });
  };

  // Zoom com roda do mouse no container do mapa
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      aplicarZoom(zoom + delta);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoom, aplicarZoom]);

  // Arrastar com mouse
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('button[data-marcador="true"]')) return;

    dragRef.current = {
      ativo: true,
      inicioX: e.clientX,
      inicioY: e.clientY,
      panInicialX: pan.x,
      panInicialY: pan.y,
      movimentou: false,
    };
    setArrastando(true);
  };

  const handleMouseMove = (e) => {
    if (!dragRef.current.ativo) return;
    const dx = e.clientX - dragRef.current.inicioX;
    const dy = e.clientY - dragRef.current.inicioY;

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragRef.current.movimentou = true;
    }

    const proximoPan = limitarPan(
      dragRef.current.panInicialX + dx,
      dragRef.current.panInicialY + dy,
      zoom
    );
    setPan(proximoPan);
  };

  const encerrarArraste = () => {
    dragRef.current.ativo = false;
    setArrastando(false);
  };

  // Gestos de toque no celular (1 dedo arrasta, 2 dedos fazem pinça de zoom)
  const calcularDistanciaToques = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      pinchRef.current = {
        ativo: true,
        distanciaInicial: calcularDistanciaToques(e.touches),
        zoomInicial: zoom,
      };
      dragRef.current.ativo = false;
      setArrastando(false);
    } else if (e.touches.length === 1) {
      if (e.target.closest('button[data-marcador="true"]')) return;
      dragRef.current = {
        ativo: true,
        inicioX: e.touches[0].clientX,
        inicioY: e.touches[0].clientY,
        panInicialX: pan.x,
        panInicialY: pan.y,
        movimentou: false,
      };
      setArrastando(true);
    }
  };

  const handleTouchMove = (e) => {
    if (pinchRef.current.ativo && e.touches.length === 2) {
      e.preventDefault();
      const distAtual = calcularDistanciaToques(e.touches);
      if (pinchRef.current.distanciaInicial > 0) {
        const proporcao = distAtual / pinchRef.current.distanciaInicial;
        aplicarZoom(pinchRef.current.zoomInicial * proporcao);
      }
      return;
    }

    if (dragRef.current.ativo && e.touches.length === 1) {
      const dx = e.touches[0].clientX - dragRef.current.inicioX;
      const dy = e.touches[0].clientY - dragRef.current.inicioY;

      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        dragRef.current.movimentou = true;
      }

      const proximoPan = limitarPan(
        dragRef.current.panInicialX + dx,
        dragRef.current.panInicialY + dy,
        zoom
      );
      setPan(proximoPan);
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current.ativo = false;
    dragRef.current.ativo = false;
    setArrastando(false);
  };

  // Controle por teclado: setas movem o mapa, + e - ajustam o zoom
  const handleKeyDownMapa = (e) => {
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      handleAumentarZoom();
    } else if (e.key === '-' || e.key === '_' || e.key === '−') {
      e.preventDefault();
      handleDiminuirZoom();
    } else if (e.key === '0') {
      e.preventDefault();
      handleRedefinir();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setPan((atual) => limitarPan(atual.x, atual.y + PAN_TECLADO_PASSO, zoom));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setPan((atual) => limitarPan(atual.x, atual.y - PAN_TECLADO_PASSO, zoom));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPan((atual) => limitarPan(atual.x + PAN_TECLADO_PASSO, atual.y, zoom));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPan((atual) => limitarPan(atual.x - PAN_TECLADO_PASSO, atual.y, zoom));
    }
  };

  // Marcador selecionado e serviços correspondentes para o painel de detalhes
  const marcadorSelecionado = TODOS_MARCADORES_MAPA.find(
    (m) => String(m.id) === String(marcadorAtivoId)
  );

  const servicosDoMarcador = marcadorSelecionado
    ? servicos.filter((s) => {
        if (marcadorSelecionado.numero !== null) {
          return Number(s.bloco_mapa) === Number(marcadorSelecionado.numero);
        }
        // Para Portarias (P1, P2, P3), vincula serviços de portaria
        return (
          s.bloco_mapa === null &&
          (s.nome.toLowerCase().includes('portaria') ||
            s.bloco.toLowerCase().includes('portaria'))
        );
      })
    : [];

  return (
    <div
      ref={containerRefExterno}
      className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-4 sm:p-5 space-y-4"
    >
      {/* Barra superior de instruções e controles de zoom */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-unifeb-navy dark:text-white">
            Mapa dos blocos e setores
          </h2>
          <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
            Toque em um número no mapa ou use as setas e os botões de zoom ({Math.round(zoom * 100)}%).
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Controles de zoom do mapa"
        >
          <button
            type="button"
            onClick={handleDiminuirZoom}
            disabled={zoom <= ZOOM_MIN}
            aria-label="Diminuir zoom (−)"
            className="px-3 py-2 rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-white text-sm font-bold hover:border-unifeb-cyan disabled:opacity-40 disabled:pointer-events-none transition-colors min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5"
          >
            <ZoomOut className="w-4 h-4 text-unifeb-cyan" aria-hidden="true" />
            <span>−</span>
          </button>

          <button
            type="button"
            onClick={handleAumentarZoom}
            disabled={zoom >= ZOOM_MAX}
            aria-label="Aumentar zoom (+)"
            className="px-3 py-2 rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-white text-sm font-bold hover:border-unifeb-cyan disabled:opacity-40 disabled:pointer-events-none transition-colors min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5"
          >
            <ZoomIn className="w-4 h-4 text-unifeb-cyan" aria-hidden="true" />
            <span>+</span>
          </button>

          <button
            type="button"
            onClick={handleRedefinir}
            aria-label="Redefinir visualização do mapa"
            className="px-3.5 py-2 rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-white text-sm font-semibold hover:border-unifeb-cyan transition-colors min-h-[44px] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4 text-unifeb-cyan" aria-hidden="true" />
            <span>Redefinir</span>
          </button>
        </div>
      </div>

      {/* Área interativa do mapa (altura limitada no celular, teclado + mouse + toque) */}
      <div
        ref={viewportRef}
        tabIndex={0}
        role="region"
        aria-label="Mapa interativo do campus da UNIFEB. Use as setas do teclado para mover, mais e menos para ajustar o zoom, ou navegue com Tab pelos marcadores numerados."
        onKeyDown={handleKeyDownMapa}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={encerrarArraste}
        onMouseLeave={encerrarArraste}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative w-full max-h-[340px] sm:max-h-[480px] overflow-hidden rounded-lg border border-unifeb-border dark:border-unifeb-dark-border bg-unifeb-surface dark:bg-unifeb-dark-bg focus:outline-none focus:ring-2 focus:ring-unifeb-cyan select-none touch-none ${
          arrastando ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          ref={palcoRef}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="relative w-full transition-transform duration-75 ease-out"
        >
          <img
            src="/mapa-campus.png"
            alt="Mapa ilustrado do campus do UNIFEB com blocos numerados de 1 a 24 e portarias de acesso 1, 2 e 3."
            draggable={false}
            onLoad={() => {
              if (marcadorAtivoId) {
                const m = TODOS_MARCADORES_MAPA.find(
                  (item) => String(item.id) === String(marcadorAtivoId)
                );
                if (m) centralizarNoPonto(m.x, m.y);
              }
            }}
            className="w-full h-auto block pointer-events-none select-none"
          />

          {/* Marcadores numerados posicionados por porcentagem (x%, y%) */}
          {TODOS_MARCADORES_MAPA.map((marcador) => {
            const ativo = String(marcadorAtivoId) === String(marcador.id);

            return (
              <button
                key={marcador.id}
                type="button"
                data-marcador="true"
                aria-label={marcador.ariaLabel}
                aria-pressed={ativo}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelecionarMarcador(marcador.id);
                  centralizarNoPonto(marcador.x, marcador.y);
                }}
                style={{
                  left: `${marcador.x}%`,
                  top: `${marcador.y}%`,
                  transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                }}
                className={`group absolute min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-unifeb-cyan ${
                  ativo ? 'z-30' : 'z-10 hover:z-20'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center rounded-full text-xs font-bold transition-transform px-1.5 min-w-[26px] h-[26px] border-2 shadow-sm ${
                    ativo
                      ? 'bg-unifeb-cyan text-unifeb-navy border-unifeb-navy dark:border-white ring-4 ring-unifeb-navy/80 dark:ring-white/90 scale-125'
                      : 'bg-unifeb-navy text-white border-white dark:bg-unifeb-dark-bg dark:text-white dark:border-unifeb-cyan group-hover:scale-110'
                  }`}
                >
                  {marcador.rotulo}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Legenda de crédito obrigatória */}
      <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
        Mapa do campus: material da UNIFEB. Versão de demonstração.
      </p>

      {/* Painel de detalhes do bloco selecionado */}
      {marcadorSelecionado && (
        <div
          role="region"
          aria-live="polite"
          aria-label={`Detalhes de ${marcadorSelecionado.ariaLabel}`}
          className="p-4 rounded-lg border-2 border-unifeb-cyan bg-unifeb-surface/60 dark:bg-unifeb-dark-bg space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center min-w-[32px] h-8 px-2 rounded-full bg-unifeb-navy dark:bg-unifeb-cyan text-white dark:text-unifeb-navy text-sm font-bold shrink-0">
                {marcadorSelecionado.rotulo}
              </span>
              <div>
                <h3 className="text-base font-bold text-unifeb-navy dark:text-white">
                  {marcadorSelecionado.numero !== null
                    ? `Bloco ${marcadorSelecionado.numero}: ${marcadorSelecionado.nome}`
                    : marcadorSelecionado.nome}
                </h3>
                <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text">
                  {marcadorSelecionado.resumo}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelecionarMarcador(null)}
              aria-label="Fechar detalhes do bloco selecionado"
              className="p-2 rounded-lg text-unifeb-text-muted hover:text-unifeb-navy dark:hover:text-white min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {servicosDoMarcador.length > 0 && (
            <div className="pt-2 border-t border-unifeb-border dark:border-unifeb-dark-border space-y-2">
              <p className="text-sm font-semibold text-unifeb-navy dark:text-white">
                O que funciona neste local:
              </p>
              <ul className="space-y-2">
                {servicosDoMarcador.map((serv) => (
                  <li
                    key={serv.id}
                    className="p-3 rounded-lg bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-unifeb-navy dark:text-white flex items-center gap-1.5">
                        <Building className="w-4 h-4 text-unifeb-cyan shrink-0" aria-hidden="true" />
                        {serv.nome}
                      </span>
                      {serv.sala && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-navy dark:text-unifeb-dark-text border border-unifeb-border dark:border-unifeb-dark-border">
                          {serv.sala}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text mt-1">
                      {serv.descricao}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
