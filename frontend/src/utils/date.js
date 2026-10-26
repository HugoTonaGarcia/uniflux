/**
 * Utilitário para formatação de datas de acordo com o padrão do Uniflux:
 * formato dd/mm/aaaa e fuso America/Sao_Paulo.
 */
export function formatarData(dataIso) {
  if (!dataIso) return '';
  try {
    const data = new Date(dataIso);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'America/Sao_Paulo',
    }).format(data);
  } catch {
    return '';
  }
}

export function formatarDataHora(dataIso) {
  if (!dataIso) return '';
  try {
    const data = new Date(dataIso);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(data);
  } catch {
    return '';
  }
}
