import React from 'react';

// Cores sólidas derivadas estritamente da paleta do UNIFEB (sem roxo, sem gradiente)
const PALETA_AVATARES = [
  '#1B2A5E', // Navy principal
  '#1E9FD0', // Ciano
  '#253D80', // Azul marinho médio
  '#15536D', // Ciano escuro
  '#2F4858', // Ardósia profundo
  '#A07C27', // Dourado fechado
];

function obterIniciais(nome) {
  if (!nome) return 'U';
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) {
    return partes[0].substring(0, 2).toUpperCase();
  }
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function obterCorPorNome(nome) {
  if (!nome) return PALETA_AVATARES[0];
  let hash = 0;
  for (let i = 0; i < nome.length; i++) {
    hash = nome.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % PALETA_AVATARES.length;
  return PALETA_AVATARES[index];
}

export default function Avatar({ nome, tamanho = 'md', className = '' }) {
  const iniciais = obterIniciais(nome);
  const corFundo = obterCorPorNome(nome);

  const dimensoes = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-11 h-11 text-base',
    xl: 'w-16 h-16 text-xl font-bold',
  }[tamanho] || 'w-9 h-9 text-sm';

  return (
    <div
      className={`inline-flex items-center justify-center rounded font-semibold text-white select-none shrink-0 ${dimensoes} ${className}`}
      style={{ backgroundColor: corFundo }}
      aria-label={`Avatar de ${nome || 'Usuário'}`}
      title={nome}
    >
      <span>{iniciais}</span>
    </div>
  );
}
