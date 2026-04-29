import React, { createContext, useContext, useState, useEffect } from 'react';

// Theme definitions
const themes = {
  default: {
    name: 'Default',
    colors: {
      primary: '#3B82F6',
      primaryHover: '#2563EB',
      secondary: '#6B7280',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
      info: '#3B82F6',
      background: '#F9FAFB',
      surface: '#FFFFFF',
      text: '#111827',
      textSecondary: '#6B7280',
      border: '#E5E7EB',
      borderHover: '#D1D5DB',
      shadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
      shadowHover: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    }
  },
  dark: {
    name: 'Dark',
    colors: {
      primary: '#60A5FA',
      primaryHover: '#3B82F6',
      secondary: '#9CA3AF',
      success: '#34D399',
      warning: '#FBBF24',
      error: '#F87171',
      info: '#60A5FA',
      background: '#111827',
      surface: '#1F2937',
      text: '#F9FAFB',
      textSecondary: '#D1D5DB',
      border: '#374151',
      borderHover: '#4B5563',
      shadow: '0 1px 3px 0 rgba(0, 0, 0, 0.3), 0 1px 2px 0 rgba(0, 0, 0, 0.2)',
      shadowHover: '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -1px rgba(0, 0, 0, 0.2)',
    }
  },
  blue: {
    name: 'Ocean Blue',
    colors: {
      primary: '#1E40AF',
      primaryHover: '#1E3A8A',
      secondary: '#64748B',
      success: '#059669',
      warning: '#D97706',
      error: '#DC2626',
      info: '#0284C7',
      background: '#F0F9FF',
      surface: '#FFFFFF',
      text: '#0F172A',
      textSecondary: '#475569',
      border: '#CBD5E1',
      borderHover: '#94A3B8',
      shadow: '0 1px 3px 0 rgba(30, 64, 175, 0.1), 0 1px 2px 0 rgba(30, 64, 175, 0.06)',
      shadowHover: '0 4px 6px -1px rgba(30, 64, 175, 0.1), 0 2px 4px -1px rgba(30, 64, 175, 0.06)',
    }
  },
  green: {
    name: 'Forest Green',
    colors: {
      primary: '#059669',
      primaryHover: '#047857',
      secondary: '#6B7280',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
      info: '#3B82F6',
      background: '#F0FDF4',
      surface: '#FFFFFF',
      text: '#064E3B',
      textSecondary: '#374151',
      border: '#D1FAE5',
      borderHover: '#A7F3D0',
      shadow: '0 1px 3px 0 rgba(5, 150, 105, 0.1), 0 1px 2px 0 rgba(5, 150, 105, 0.06)',
      shadowHover: '0 4px 6px -1px rgba(5, 150, 105, 0.1), 0 2px 4px -1px rgba(5, 150, 105, 0.06)',
    }
  },
  purple: {
    name: 'Royal Purple',
    colors: {
      primary: '#7C3AED',
      primaryHover: '#6D28D9',
      secondary: '#6B7280',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
      info: '#3B82F6',
      background: '#FAF5FF',
      surface: '#FFFFFF',
      text: '#1E1B4B',
      textSecondary: '#374151',
      border: '#E9D5FF',
      borderHover: '#C4B5FD',
      shadow: '0 1px 3px 0 rgba(124, 58, 237, 0.1), 0 1px 2px 0 rgba(124, 58, 237, 0.06)',
      shadowHover: '0 4px 6px -1px rgba(124, 58, 237, 0.1), 0 2px 4px -1px rgba(124, 58, 237, 0.06)',
    }
  },
  orange: {
    name: 'Sunset Orange',
    colors: {
      primary: '#EA580C',
      primaryHover: '#C2410C',
      secondary: '#6B7280',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
      info: '#3B82F6',
      background: '#FFF7ED',
      surface: '#FFFFFF',
      text: '#7C2D12',
      textSecondary: '#374151',
      border: '#FED7AA',
      borderHover: '#FDBA74',
      shadow: '0 1px 3px 0 rgba(234, 88, 12, 0.1), 0 1px 2px 0 rgba(234, 88, 12, 0.06)',
      shadowHover: '0 4px 6px -1px rgba(234, 88, 12, 0.1), 0 2px 4px -1px rgba(234, 88, 12, 0.06)',
    }
  },
  pink: {
    name: 'Rose Pink',
    colors: {
      primary: '#DB2777',
      primaryHover: '#BE185D',
      secondary: '#6B7280',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
      info: '#3B82F6',
      background: '#FDF2F8',
      surface: '#FFFFFF',
      text: '#831843',
      textSecondary: '#374151',
      border: '#FBCFE8',
      borderHover: '#F9A8D4',
      shadow: '0 1px 3px 0 rgba(219, 39, 119, 0.1), 0 1px 2px 0 rgba(219, 39, 119, 0.06)',
      shadowHover: '0 4px 6px -1px rgba(219, 39, 119, 0.1), 0 2px 4px -1px rgba(219, 39, 119, 0.06)',
    }
  },
  // New Neon Themes
  neonBlue: {
    name: 'Neon Blue',
    colors: {
      primary: '#00D4FF',
      primaryHover: '#0099CC',
      secondary: '#6B7280',
      success: '#00FF88',
      warning: '#FFB800',
      error: '#FF0066',
      info: '#00D4FF',
      background: '#0A0A0A',
      surface: '#1A1A1A',
      text: '#FFFFFF',
      textSecondary: '#CCCCCC',
      border: '#00D4FF',
      borderHover: '#0099CC',
      shadow: '0 0 20px rgba(0, 212, 255, 0.3), 0 0 40px rgba(0, 212, 255, 0.1)',
      shadowHover: '0 0 30px rgba(0, 212, 255, 0.5), 0 0 60px rgba(0, 212, 255, 0.2)',
    }
  },
  neonGreen: {
    name: 'Neon Green',
    colors: {
      primary: '#00FF88',
      primaryHover: '#00CC6A',
      secondary: '#6B7280',
      success: '#00FF88',
      warning: '#FFB800',
      error: '#FF0066',
      info: '#00D4FF',
      background: '#0A0A0A',
      surface: '#1A1A1A',
      text: '#FFFFFF',
      textSecondary: '#CCCCCC',
      border: '#00FF88',
      borderHover: '#00CC6A',
      shadow: '0 0 20px rgba(0, 255, 136, 0.3), 0 0 40px rgba(0, 255, 136, 0.1)',
      shadowHover: '0 0 30px rgba(0, 255, 136, 0.5), 0 0 60px rgba(0, 255, 136, 0.2)',
    }
  },
  neonPink: {
    name: 'Neon Pink',
    colors: {
      primary: '#FF0066',
      primaryHover: '#CC0052',
      secondary: '#6B7280',
      success: '#00FF88',
      warning: '#FFB800',
      error: '#FF0066',
      info: '#00D4FF',
      background: '#0A0A0A',
      surface: '#1A1A1A',
      text: '#FFFFFF',
      textSecondary: '#CCCCCC',
      border: '#FF0066',
      borderHover: '#CC0052',
      shadow: '0 0 20px rgba(255, 0, 102, 0.3), 0 0 40px rgba(255, 0, 102, 0.1)',
      shadowHover: '0 0 30px rgba(255, 0, 102, 0.5), 0 0 60px rgba(255, 0, 102, 0.2)',
    }
  },
  neonPurple: {
    name: 'Neon Purple',
    colors: {
      primary: '#8A2BE2',
      primaryHover: '#6A1B9A',
      secondary: '#6B7280',
      success: '#00FF88',
      warning: '#FFB800',
      error: '#FF0066',
      info: '#00D4FF',
      background: '#0A0A0A',
      surface: '#1A1A1A',
      text: '#FFFFFF',
      textSecondary: '#CCCCCC',
      border: '#8A2BE2',
      borderHover: '#6A1B9A',
      shadow: '0 0 20px rgba(138, 43, 226, 0.3), 0 0 40px rgba(138, 43, 226, 0.1)',
      shadowHover: '0 0 30px rgba(138, 43, 226, 0.5), 0 0 60px rgba(138, 43, 226, 0.2)',
    }
  },
  neonOrange: {
    name: 'Neon Orange',
    colors: {
      primary: '#FF6B35',
      primaryHover: '#CC552A',
      secondary: '#6B7280',
      success: '#00FF88',
      warning: '#FFB800',
      error: '#FF0066',
      info: '#00D4FF',
      background: '#0A0A0A',
      surface: '#1A1A1A',
      text: '#FFFFFF',
      textSecondary: '#CCCCCC',
      border: '#FF6B35',
      borderHover: '#CC552A',
      shadow: '0 0 20px rgba(255, 107, 53, 0.3), 0 0 40px rgba(255, 107, 53, 0.1)',
      shadowHover: '0 0 30px rgba(255, 107, 53, 0.5), 0 0 60px rgba(255, 107, 53, 0.2)',
    }
  },
  neonYellow: {
    name: 'Neon Yellow',
    colors: {
      primary: '#FFFF00',
      primaryHover: '#CCCC00',
      secondary: '#6B7280',
      success: '#00FF88',
      warning: '#FFB800',
      error: '#FF0066',
      info: '#00D4FF',
      background: '#0A0A0A',
      surface: '#1A1A1A',
      text: '#FFFFFF',
      textSecondary: '#CCCCCC',
      border: '#FFFF00',
      borderHover: '#CCCC00',
      shadow: '0 0 20px rgba(255, 255, 0, 0.3), 0 0 40px rgba(255, 255, 0, 0.1)',
      shadowHover: '0 0 30px rgba(255, 255, 0, 0.5), 0 0 60px rgba(255, 255, 0, 0.2)',
    }
  },
  cyberpunk: {
    name: 'Cyberpunk',
    colors: {
      primary: '#FF0080',
      primaryHover: '#CC0066',
      secondary: '#6B7280',
      success: '#00FF80',
      warning: '#FFB800',
      error: '#FF0040',
      info: '#0080FF',
      background: '#000000',
      surface: '#1A1A1A',
      text: '#FFFFFF',
      textSecondary: '#CCCCCC',
      border: '#FF0080',
      borderHover: '#CC0066',
      shadow: '0 0 20px rgba(255, 0, 128, 0.4), 0 0 40px rgba(255, 0, 128, 0.2)',
      shadowHover: '0 0 30px rgba(255, 0, 128, 0.6), 0 0 60px rgba(255, 0, 128, 0.3)',
    }
  },
  synthwave: {
    name: 'Synthwave',
    colors: {
      primary: '#FF6EC7',
      primaryHover: '#CC57A0',
      secondary: '#6B7280',
      success: '#00FF88',
      warning: '#FFB800',
      error: '#FF0066',
      info: '#00D4FF',
      background: '#2B0036',
      surface: '#3A0048',
      text: '#FFFFFF',
      textSecondary: '#CCCCCC',
      border: '#FF6EC7',
      borderHover: '#CC57A0',
      shadow: '0 0 20px rgba(255, 110, 199, 0.4), 0 0 40px rgba(255, 110, 199, 0.2)',
      shadowHover: '0 0 30px rgba(255, 110, 199, 0.6), 0 0 60px rgba(255, 110, 199, 0.3)',
    }
  }
};

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState('default');

  // Load theme from localStorage on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'default';
    setCurrentTheme(savedTheme);
  }, []);

  // Apply theme to document
  useEffect(() => {
    const theme = themes[currentTheme];
    if (theme) {
      const root = document.documentElement;
      
      // Apply CSS custom properties
      Object.entries(theme.colors).forEach(([key, value]) => {
        root.style.setProperty(`--color-${key}`, value);
      });

      // Add data-theme attribute for dark mode overrides
      if (currentTheme === 'dark') {
        root.setAttribute('data-theme', 'dark');
      } else {
        root.removeAttribute('data-theme');
      }

      // Update localStorage
      localStorage.setItem('theme', currentTheme);
    }
  }, [currentTheme]);

  const changeTheme = (themeName) => {
    if (themes[themeName]) {
      setCurrentTheme(themeName);
    }
  };

  const getCurrentTheme = () => themes[currentTheme];

  const getAllThemes = () => themes;

  const value = {
    currentTheme,
    changeTheme,
    getCurrentTheme,
    getAllThemes,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};
