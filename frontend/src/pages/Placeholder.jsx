import React from 'react';
import { Link } from 'react-router-dom';
import { Construction, ArrowLeft } from 'lucide-react';

export default function Placeholder({ titulo, etapa, descricao }) {
  return (
    <div className="max-w-xl mx-auto py-12 text-left">
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-6 sm:p-8">
        <div className="w-12 h-12 rounded bg-unifeb-cyan-subtle dark:bg-unifeb-dark-bg text-unifeb-cyan flex items-center justify-center mb-4">
          <Construction className="w-6 h-6" />
        </div>

        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-gold mb-2">
          {etapa}
        </span>

        <h1 className="text-xl sm:text-2xl font-bold text-unifeb-navy dark:text-white">
          {titulo}
        </h1>

        <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-2 leading-relaxed">
          {descricao}
        </p>

        <div className="mt-6 pt-5 border-t border-unifeb-border dark:border-unifeb-dark-border">
          <Link
            to="/"
            className="inline-flex items-center text-xs font-semibold text-unifeb-cyan hover:underline min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Voltar para o Início
          </Link>
        </div>
      </div>
    </div>
  );
}
