import { GraduationCap, Shield } from 'lucide-react';

export default function SeloPapel({ papel, className = '' }) {
  if (papel === 'professor') {
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-cyan-50 text-unifeb-navy border border-cyan-300 dark:bg-cyan-950/70 dark:text-cyan-200 dark:border-cyan-700 shrink-0 ${className}`}
        title="Docente institucional"
      >
        <GraduationCap className="w-3 h-3 shrink-0" />
        Professor
      </span>
    );
  }

  if (papel === 'admin') {
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700 shrink-0 ${className}`}
        title="Administrador do sistema"
      >
        <Shield className="w-3 h-3 shrink-0" />
        Admin
      </span>
    );
  }

  return null;
}

