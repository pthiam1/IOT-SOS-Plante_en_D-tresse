interface ThemeToggleProps {
  theme: string;
  toggleTheme: () => void;
}

export function ThemeToggle({ theme, toggleTheme }: ThemeToggleProps) {
  return (
    <button
      onClick={toggleTheme}
      aria-label="Changer le thème"
      className="relative inline-flex items-center justify-center w-12 h-12 rounded-2xl border border-primary-foreground/20 bg-primary-foreground/10 backdrop-blur-sm transition-all duration-300 hover:bg-primary-foreground/20 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-foreground/30 group"
    >
      <span 
        className="text-xl transition-transform duration-500 group-hover:rotate-12"
        style={{ 
          filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
          transform: theme === 'dark' ? 'rotate(0deg)' : 'rotate(-15deg)'
        }}
      >
        {theme === "light" ? "🌙" : "☀️"}
      </span>
      <span className="sr-only">Changer le thème</span>
    </button>
  );
}
