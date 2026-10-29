import React from 'react';

// Cores sólidas derivadas estritamente da paleta do UNIFEB (sem roxo, sem gradiente)
const PALETA_INICIAIS = [
  '#1B2A5E', // Navy principal
  '#1E9FD0', // Ciano
  '#253D80', // Azul marinho médio
  '#15536D', // Ciano escuro
  '#2F4858', // Ardósia profundo
  '#A07C27', // Dourado fechado
];

// 12 Avatares Predefinidos como componentes SVG geométricos que preenchem 100% da área
export const AVATARES_PREDEFINIDOS = [
  { id: 'av-01', nome: 'Avatar 1' },
  { id: 'av-02', nome: 'Avatar 2' },
  { id: 'av-03', nome: 'Avatar 3' },
  { id: 'av-04', nome: 'Avatar 4' },
  { id: 'av-05', nome: 'Avatar 5' },
  { id: 'av-06', nome: 'Avatar 6' },
  { id: 'av-07', nome: 'Avatar 7' },
  { id: 'av-08', nome: 'Avatar 8' },
  { id: 'av-09', nome: 'Avatar 9' },
  { id: 'av-10', nome: 'Avatar 10' },
  { id: 'av-11', nome: 'Avatar 11' },
  { id: 'av-12', nome: 'Avatar 12' },
];

function renderSvgAvatar(id) {
  switch (id) {
    case 'av-01':
      // Divisão diagonal marcante com faixa dourada central
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <polygon points="0,0 100,0 0,100" fill="#1B2A5E" />
          <polygon points="100,0 100,100 0,100" fill="#1E9FD0" />
          <polygon points="0,75 75,0 100,0 100,25 25,100 0,100" fill="#C9A13B" />
        </svg>
      );
    case 'av-02':
      // Quatro quadrantes sólidos contrastantes
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect x="0" y="0" width="50" height="50" fill="#1B2A5E" />
          <rect x="50" y="0" width="50" height="50" fill="#1E9FD0" />
          <rect x="0" y="50" width="50" height="50" fill="#C9A13B" />
          <rect x="50" y="50" width="50" height="50" fill="#0F1730" />
        </svg>
      );
    case 'av-03':
      // Três colunas verticais sólidas da paleta
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect x="0" y="0" width="34" height="100" fill="#1B2A5E" />
          <rect x="34" y="0" width="33" height="100" fill="#1E9FD0" />
          <rect x="67" y="0" width="33" height="100" fill="#C9A13B" />
        </svg>
      );
    case 'av-04':
      // Três faixas horizontais sólidas
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect x="0" y="0" width="100" height="34" fill="#1E9FD0" />
          <rect x="0" y="34" width="100" height="33" fill="#1B2A5E" />
          <rect x="0" y="67" width="100" height="33" fill="#C9A13B" />
        </svg>
      );
    case 'av-05':
      // Losango grande preenchendo as bordas com centro contrastante
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect width="100" height="100" fill="#1B2A5E" />
          <polygon points="50,0 100,50 50,100 0,50" fill="#1E9FD0" />
          <polygon points="50,22 78,50 50,78 22,50" fill="#C9A13B" />
        </svg>
      );
    case 'av-06':
      // Metade vertical com círculo central grande
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect x="0" y="0" width="50" height="100" fill="#1B2A5E" />
          <rect x="50" y="0" width="50" height="100" fill="#1E9FD0" />
          <circle cx="50" cy="50" r="32" fill="#C9A13B" />
        </svg>
      );
    case 'av-07':
      // Cruz larga preenchendo as extremidades
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect width="100" height="100" fill="#1B2A5E" />
          <rect x="0" y="28" width="100" height="44" fill="#1E9FD0" />
          <rect x="28" y="0" width="44" height="100" fill="#1E9FD0" />
          <rect x="28" y="28" width="44" height="44" fill="#C9A13B" />
        </svg>
      );
    case 'av-08':
      // Chevron / V geométrico marcante
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect width="100" height="100" fill="#0F1730" />
          <polygon points="0,0 50,50 100,0 100,45 50,95 0,45" fill="#1E9FD0" />
          <polygon points="0,45 50,95 100,45 100,55 50,100 0,55" fill="#C9A13B" />
        </svg>
      );
    case 'av-09':
      // Dois grandes setores circulares opostos preenchendo a área
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect width="100" height="100" fill="#1B2A5E" />
          <path d="M 0 0 L 80 0 A 80 80 0 0 1 0 80 Z" fill="#1E9FD0" />
          <path d="M 100 100 L 20 100 A 80 80 0 0 1 100 20 Z" fill="#C9A13B" />
        </svg>
      );
    case 'av-10':
      // Triângulo piramidal preenchendo a base com núcleo dourado
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect width="100" height="100" fill="#1B2A5E" />
          <polygon points="50,0 100,100 0,100" fill="#1E9FD0" />
          <polygon points="50,45 80,100 20,100" fill="#C9A13B" />
        </svg>
      );
    case 'av-11':
      // Bicolor horizontal com coluna central dourada
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect x="0" y="0" width="100" height="50" fill="#1E9FD0" />
          <rect x="0" y="50" width="100" height="50" fill="#1B2A5E" />
          <rect x="32" y="0" width="36" height="100" fill="#C9A13B" />
        </svg>
      );
    case 'av-12':
      // Quatro triângulos diagonais convergindo ao centro
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <polygon points="0,0 100,0 50,50" fill="#1B2A5E" />
          <polygon points="0,100 100,100 50,50" fill="#0F1730" />
          <polygon points="0,0 50,50 0,100" fill="#1E9FD0" />
          <polygon points="100,0 50,50 100,100" fill="#C9A13B" />
        </svg>
      );
    default:
      return null;
  }
}

function obterIniciais(nome) {
  if (!nome) return 'U';
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) {
    return partes[0].substring(0, 2).toUpperCase();
  }
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function obterCorPorNome(nome) {
  if (!nome) return PALETA_INICIAIS[0];
  let hash = 0;
  for (let i = 0; i < nome.length; i++) {
    hash = nome.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % PALETA_INICIAIS.length;
  return PALETA_INICIAIS[index];
}

export default function Avatar({ avatar, nome, tamanho = 'md', className = '' }) {
  const dimensoes = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-11 h-11 text-base',
    xl: 'w-16 h-16 text-xl font-bold',
  }[tamanho] || 'w-9 h-9 text-sm';

  const svgContent = avatar ? renderSvgAvatar(avatar) : null;

  if (svgContent) {
    return (
      <div
        className={`inline-flex items-center justify-center rounded overflow-hidden select-none shrink-0 border border-black/10 dark:border-white/10 ${dimensoes} ${className}`}
        aria-label={`Avatar de ${nome || 'Usuário'}`}
        title={nome || 'Avatar'}
      >
        {svgContent}
      </div>
    );
  }

  // Fallback para Iniciais do Nome
  const iniciais = obterIniciais(nome);
  const corFundo = obterCorPorNome(nome);

  return (
    <div
      className={`inline-flex items-center justify-center rounded font-semibold text-white select-none shrink-0 ${dimensoes} ${className}`}
      style={{ backgroundColor: corFundo }}
      aria-label={`Avatar com iniciais de ${nome || 'Usuário'}`}
      title={nome || 'Usuário'}
    >
      <span>{iniciais}</span>
    </div>
  );
}
