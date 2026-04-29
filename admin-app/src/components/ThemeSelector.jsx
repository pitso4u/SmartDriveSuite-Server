import React, { useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { Palette, ChevronDown, Check, Sparkles, Zap } from 'lucide-react';

const ThemeSelector = () => {
  const { currentTheme, changeTheme, getAllThemes } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const themes = getAllThemes();

  const handleThemeChange = (themeName) => {
    changeTheme(themeName);
    setIsOpen(false);
  };

  // Categorize themes
  const regularThemes = ['default', 'dark', 'blue', 'green', 'purple', 'orange', 'pink'];
  const neonThemes = ['neonBlue', 'neonGreen', 'neonPink', 'neonPurple', 'neonOrange', 'neonYellow'];
  const specialThemes = ['cyberpunk', 'synthwave'];

  const getThemePreview = (themeName) => {
    const theme = themes[themeName];
    if (!theme) return null;

    const isNeon = neonThemes.includes(themeName);
    const isSpecial = specialThemes.includes(themeName);

    return (
      <div className="flex items-center space-x-2">
        <div 
          className={`w-4 h-4 rounded-full border-2 border-white shadow-sm ${
            isNeon ? 'neon-glow-soft' : ''
          }`}
          style={{ 
            backgroundColor: theme.colors.primary,
            boxShadow: isNeon ? `0 0 8px ${theme.colors.primary}` : undefined
          }}
        />
        <span className="text-sm">{theme.name}</span>
      </div>
    );
  };

  const renderThemeButton = (themeName) => {
    const theme = themes[themeName];
    const isNeon = neonThemes.includes(themeName);
    const isSpecial = specialThemes.includes(themeName);
    const isActive = currentTheme === themeName;

    return (
      <button
        key={themeName}
        onClick={() => handleThemeChange(themeName)}
        className={`w-full flex items-center justify-between px-4 py-3 text-left transition-all duration-300 ${
          isActive 
            ? 'bg-primary text-white neon-glow' 
            : 'text-text hover:bg-background hover:neon-glow-soft'
        } ${isNeon ? 'neon-border' : ''}`}
        style={{
          borderColor: isNeon ? theme.colors.primary : undefined,
          boxShadow: isNeon && isActive ? `0 0 15px ${theme.colors.primary}` : undefined
        }}
      >
        <div className="flex items-center space-x-3">
          <div 
            className={`w-6 h-6 rounded-lg border-2 border-white shadow-sm ${
              isNeon ? 'neon-glow-soft' : ''
            }`}
            style={{ 
              backgroundColor: theme.colors.primary,
              boxShadow: isNeon ? `0 0 8px ${theme.colors.primary}` : undefined
            }}
          />
          <div>
            <div className="font-medium flex items-center space-x-2">
              <span>{theme.name}</span>
              {isNeon && <Sparkles className="h-3 w-3" />}
              {isSpecial && <Zap className="h-3 w-3" />}
            </div>
            <div className="text-xs opacity-75">
              {isNeon ? 'Neon theme with glow effects' : 
               isSpecial ? 'Special effects theme' :
               themeName === 'dark' ? 'Dark mode' : 
               themeName === 'default' ? 'Light mode' : 
               `${theme.name} theme`}
            </div>
          </div>
        </div>
        
        {isActive && (
          <Check className="h-4 w-4" />
        )}
      </button>
    );
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 bg-surface border border-border rounded-lg hover:border-borderHover transition-all duration-200 text-text neon-glow-soft"
      >
        <Palette className="h-4 w-4" />
        <span className="text-sm font-medium">Theme</span>
        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-surface border border-border rounded-lg shadow-lg z-50 neon-glow-soft">
          <div className="p-3 border-b border-border">
            <h3 className="text-sm font-medium text-text flex items-center space-x-2">
              <Palette className="h-4 w-4" />
              <span>Choose Theme</span>
            </h3>
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {/* Regular Themes */}
            <div className="p-2">
              <div className="text-xs font-medium text-textSecondary mb-2 px-2">Regular Themes</div>
              {regularThemes.map(renderThemeButton)}
            </div>

            {/* Neon Themes */}
            <div className="p-2 border-t border-border">
              <div className="text-xs font-medium text-textSecondary mb-2 px-2 flex items-center space-x-1">
                <Sparkles className="h-3 w-3" />
                <span>Neon Themes</span>
              </div>
              {neonThemes.map(renderThemeButton)}
            </div>

            {/* Special Themes */}
            <div className="p-2 border-t border-border">
              <div className="text-xs font-medium text-textSecondary mb-2 px-2 flex items-center space-x-1">
                <Zap className="h-3 w-3" />
                <span>Special Effects</span>
              </div>
              {specialThemes.map(renderThemeButton)}
            </div>
          </div>

          <div className="p-3 border-t border-border bg-background">
            <div className="text-xs text-textSecondary">
              Theme preference is saved automatically
            </div>
            <div className="text-xs text-textSecondary mt-1">
              Neon themes feature enhanced glow effects and animations
            </div>
          </div>
        </div>
      )}

      {/* Backdrop to close dropdown */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};

export default ThemeSelector;
