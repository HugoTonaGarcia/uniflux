import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

const FONT_SCALES = [90, 100, 110, 120];

export function ThemeProvider({ children }) {
  // 1. Tema (Claro / Escuro)
  const [tema, setTema] = useState(() => {
    const salvo = localStorage.getItem('uniflux_theme');
    if (salvo) return salvo;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  // 2. Escala de Fonte (Acessibilidade)
  const [fontScale, setFontScale] = useState(() => {
    const salvo = localStorage.getItem('uniflux_font_scale');
    return salvo ? parseInt(salvo, 10) : 100;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (tema === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('uniflux_theme', tema);
  }, [tema]);

  useEffect(() => {
    document.documentElement.style.setProperty('--font-scale', `${fontScale}%`);
    localStorage.setItem('uniflux_font_scale', fontScale.toString());
  }, [fontScale]);

  const toggleTema = () => {
    setTema((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const aumentarFonte = () => {
    const currentIndex = FONT_SCALES.indexOf(fontScale);
    if (currentIndex < FONT_SCALES.length - 1) {
      setFontScale(FONT_SCALES[currentIndex + 1]);
    }
  };

  const diminuirFonte = () => {
    const currentIndex = FONT_SCALES.indexOf(fontScale);
    if (currentIndex > 0) {
      setFontScale(FONT_SCALES[currentIndex - 1]);
    }
  };

  const resetarFonte = () => {
    setFontScale(100);
  };

  const restaurarPadrao = () => {
    setTema('light');
    setFontScale(100);
  };

  return (
    <ThemeContext.Provider
      value={{
        tema,
        setTema,
        toggleTema,
        fontScale,
        setFontScale,
        aumentarFonte,
        diminuirFonte,
        resetarFonte,
        restaurarPadrao,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme deve ser utilizado dentro de um ThemeProvider');
  }
  return context;
}
