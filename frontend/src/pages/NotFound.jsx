import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto py-16 text-center">
      <div className="bg-white dark:bg-unifeb-dark-card border border-unifeb-border dark:border-unifeb-dark-border rounded-lg p-8">
        <div className="w-12 h-12 mx-auto rounded bg-unifeb-surface dark:bg-unifeb-dark-bg text-unifeb-gold flex items-center justify-center mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-unifeb-navy dark:text-white">
          Página não encontrada
        </h1>
        <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted mt-2">
          O conteúdo que você tentou acessar não existe ou foi movido.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center px-4 py-2 bg-unifeb-navy hover:bg-unifeb-navy-hover text-white text-xs font-semibold rounded min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Voltar para a Página Inicial
          </Link>
        </div>
      </div>
    </div>
  );
}
