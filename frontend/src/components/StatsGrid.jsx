// Remplacé Card par conteneur Tailwind et icônes par emojis

export function StatsGrid({ history, latest }) {
  const calculateStats = () => {
    if (history.length === 0) return { min: 0, max: 0, avg: 0 };

    const values = history.map((h) => h.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);

    return { min, max, avg };
  };

  const stats = calculateStats();

  const statCards = [
    {
      title: "Humidité Actuelle",
      value: latest ? `${latest.value}%` : "--",
      color: "text-primary",
    },
    {
      title: "Moyenne",
      value: `${stats.avg}%`,
      color: "text-good",
    },
    {
      title: "Maximum",
      value: `${stats.max}%`,
      color: "text-accent",
    },
    {
      title: "Minimum",
      value: `${stats.min}%`,
      color: "text-warning",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((stat, i) => (
        <div key={i} className="p-4 hover:shadow-lg transition-shadow bg-white/3 rounded">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">{stat.title}</p>
              <p className="text-2xl font-bold">{stat.value}</p>
            </div>
            <div className={`w-8 h-8 flex items-center justify-center ${stat.color}`}>
              {stat.title === "Humidité Actuelle" ? "💧" : stat.title === "Moyenne" ? "📈" : stat.title === "Maximum" ? "📈" : "📉"}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
