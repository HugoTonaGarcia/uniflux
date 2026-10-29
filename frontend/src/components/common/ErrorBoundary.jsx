import React from 'react';
import { AlertOctagon, RotateCcw, Home } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Erro não tratado capturado pelo ErrorBoundary:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-xl p-8 shadow-sm space-y-5">
            <div className="w-14 h-14 mx-auto rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertOctagon className="w-7 h-7" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1 className="text-xl sm:text-2xl font-bold text-unifeb-navy dark:text-white">
                Algo deu errado
              </h1>
              <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text-muted leading-relaxed">
                Ocorreu uma falha inesperada ao exibir esta área. Não se preocupe, seus dados estão seguros.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-unifeb-navy hover:bg-unifeb-navy-hover dark:bg-unifeb-cyan dark:hover:bg-unifeb-cyan-hover text-white dark:text-unifeb-navy text-sm font-bold rounded-lg min-h-[44px] transition-all"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Recarregar</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white hover:bg-unifeb-surface text-sm font-semibold rounded-lg min-h-[44px] transition-colors"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                <span>Início</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
