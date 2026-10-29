import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../services/api.js';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('uniflux_token'));
  const [carregando, setCarregando] = useState(true);

  // Validação da sessão atual no primeiro carregamento
  useEffect(() => {
    async function carregarUsuario() {
      if (!token) {
        setCarregando(false);
        return;
      }

      try {
        const dados = await apiFetch('/api/auth/me');
        setUser(dados.usuario);
      } catch (error) {
        console.warn('Sessão expirada ou inválida. Desconectando...', error.message);
        localStorage.removeItem('uniflux_token');
        setToken(null);
        setUser(null);
      } finally {
        setCarregando(false);
      }
    }

    carregarUsuario();
  }, [token]);

  const login = async (email, senha) => {
    const resposta = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha }),
    });

    localStorage.setItem('uniflux_token', resposta.token);
    setToken(resposta.token);
    setUser(resposta.usuario);
    return resposta;
  };

  const cadastro = async (dadosCadastro) => {
    const resposta = await apiFetch('/api/auth/cadastro', {
      method: 'POST',
      body: JSON.stringify(dadosCadastro),
    });

    localStorage.setItem('uniflux_token', resposta.token);
    setToken(resposta.token);
    setUser(resposta.usuario);
    return resposta;
  };

  const atualizarUsuario = (dadosAtualizados) => {
    setUser((prev) => ({ ...prev, ...dadosAtualizados }));
  };

  const logout = () => {
    localStorage.removeItem('uniflux_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        carregando,
        login,
        cadastro,
        logout,
        atualizarUsuario,
        isAuthenticated: !!user,
        isAdmin: user?.papel === 'admin',
        isProfessor: user?.papel === 'professor',
        isStaff: user?.papel === 'admin' || user?.papel === 'professor',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
}
