import React from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';

export default class AbaErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    const nomeComponente = this.props.nome || 'Aba';
    console.error(`[${nomeComponente}] Erro capturado pelo ErrorBoundary da aba:`, error, errorInfo);
    this.setState({ errorInfo });
  }

  handleTentarNovamente = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      const isDev = Boolean(import.meta.env?.DEV);
      const nomeComponente = this.props.nome || 'esta aba';

      return (
        <div
          role="alert"
          aria-live="assertive"
          className="p-6 rounded-2xl bg-white dark:bg-unifeb-dark-card border border-rose-300 dark:border-rose-800/60 shadow-sm space-y-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
              <AlertOctagon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1 flex-1 min-w-0">
              <h2 className="text-base font-bold text-unifeb-navy dark:text-white">
                Ocorreu um erro ao exibir {nomeComponente}
              </h2>
              <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text-muted">
                O restante do painel administrativo continua ativo e acessível. Você pode tentar recarregar esta seção ou navegar para outra aba.
              </p>
            </div>
          </div>

          {isDev && this.state.error && (
            <div className="p-4 rounded-xl bg-slate-900 text-slate-100 dark:bg-black/80 border border-slate-700 dark:border-slate-800 text-xs font-mono overflow-x-auto space-y-2">
              <div className="text-rose-400 font-bold flex items-center gap-1.5">
                <span>[Modo Dev - Detalhes Técnicos]</span>
                <span>{this.state.error.toString()}</span>
              </div>
              {this.state.error.stack && (
                <pre className="text-slate-300 whitespace-pre-wrap leading-relaxed text-[11px] max-h-60 overflow-y-auto">
                  {this.state.error.stack}
                </pre>
              )}
              {this.state.errorInfo?.componentStack && (
                <div className="pt-2 border-t border-slate-800 text-slate-400 text-[10px] whitespace-pre-wrap max-h-40 overflow-y-auto">
                  <span className="font-semibold text-slate-300">Pilha de componentes:</span>
                  {this.state.errorInfo.componentStack}
                </div>
              )}
            </div>
          )}

          <div className="pt-1 flex items-center gap-3">
            <button
              type="button"
              onClick={this.handleTentarNovamente}
              className="inline-flex items-center gap-2 px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover dark:bg-unifeb-cyan dark:hover:bg-unifeb-cyan-hover text-white dark:text-unifeb-navy text-sm font-semibold rounded-xl min-h-[44px] transition-all"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Tentar novamente</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
