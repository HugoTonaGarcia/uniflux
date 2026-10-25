const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Evento customizado para notificar cold-start em servidores que "dormem"
export const COLD_START_EVENT = 'uniflux:cold_start';

function notificarColdStart(ativo) {
  window.dispatchEvent(new CustomEvent(COLD_START_EVENT, { detail: { ativo } }));
}

export async function apiFetch(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = localStorage.getItem('uniflux_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  // Timer para detectar possível "cold start" (se demorar mais de 2 segundos)
  let coldStartDisparado = false;
  const timeoutId = setTimeout(() => {
    coldStartDisparado = true;
    notificarColdStart(true);
  }, 2000);

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (coldStartDisparado) {
      notificarColdStart(false);
    }
    clearTimeout(timeoutId);

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMsg = data?.mensagem || `Erro na requisição (${response.status})`;
      const error = new Error(errorMsg);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    if (coldStartDisparado) {
      notificarColdStart(false);
    }
    clearTimeout(timeoutId);
    throw error;
  }
}
