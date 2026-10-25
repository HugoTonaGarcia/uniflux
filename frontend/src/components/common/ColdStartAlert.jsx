import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { COLD_START_EVENT } from '../../services/api.js';

export default function ColdStartAlert() {
  const [ativo, setAtivo] = useState(false);

  useEffect(() => {
    const handleColdStart = (e) => {
      setAtivo(e.detail.ativo);
    };

    window.addEventListener(COLD_START_EVENT, handleColdStart);
    return () => {
      window.removeEventListener(COLD_START_EVENT, handleColdStart);
    };
  }, []);

  if (!ativo) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm bg-unifeb-navy text-white px-4 py-3 rounded-md border border-unifeb-cyan shadow-lg flex items-center space-x-3 text-sm animate-pulse"
    >
      <Loader2 className="w-5 h-5 animate-spin text-unifeb-cyan shrink-0" />
      <div>
        <p className="font-semibold text-xs uppercase tracking-wider text-unifeb-cyan">
          Servidor em repouso
        </p>
        <p className="text-white/90">Acordando o servidor, aguarde alguns segundos...</p>
      </div>
    </div>
  );
}
