import React from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, carregando } = useAuth();

  if (carregando) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-unifeb-cyan mb-3" />
        <p className="text-sm text-unifeb-text-muted dark:text-unifeb-dark-text-muted">
          Carregando sessão...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
