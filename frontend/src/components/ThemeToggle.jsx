// Remplacé le composant Button par un bouton Tailwind natif
// Utilise des icônes simples (emoji) pour éviter la dépendance à `lucide-react`
export function ThemeToggle({ theme, toggleTheme }) {
  return (
    <button
      onClick={toggleTheme}
      aria-label="Changer le thème"
      className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-gray-700 bg-transparent hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary"
    >
      <span aria-hidden="true" style={{ fontSize: 18 }}>
        {theme === "light" ? "🌙" : "☀️"}
      </span>
      <span className="sr-only">Changer le thème</span>
    </button>
  );
}
