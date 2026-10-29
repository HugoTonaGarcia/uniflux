import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowLeft, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto py-16 px-4 text-center">
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-xl p-8 sm:p-10 shadow-sm space-y-5">
        <div className="w-14 h-14 mx-auto rounded-xl bg-unifeb-cyan/15 text-unifeb-cyan flex items-center justify-center">
          <Compass className="w-7 h-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-unifeb-navy dark:text-white">
            Página não encontrada
          </h1>
          <p className="text-sm text-unifeb-text dark:text-unifeb-dark-text-muted leading-relaxed">
            O endereço que você tentou acessar não existe, foi alterado ou está temporariamente indisponível no Uniflux.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-unifeb-navy hover:bg-unifeb-navy-hover dark:bg-unifeb-cyan dark:hover:bg-unifeb-cyan-hover text-white dark:text-unifeb-navy text-sm font-bold rounded-lg min-h-[44px] transition-all"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Início</span>
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-unifeb-border dark:border-unifeb-dark-border bg-white dark:bg-unifeb-dark-bg text-unifeb-text dark:text-white hover:bg-unifeb-surface text-sm font-semibold rounded-lg min-h-[44px] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Página anterior</span>
          </button>
        </div>
      </div>
    </div>
  );
}
