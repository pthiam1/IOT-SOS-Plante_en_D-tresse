interface StatsGridProps {
  history: Array<{ value: number }>;
  latest: { value: number } | null;
}

export function StatsGrid({ history, latest }: StatsGridProps) {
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
      icon: "💧",
      colorClass: "text-primary",
      bgGradient: "from-primary/10 to-primary/5",
    },
    {
      title: "Moyenne",
      value: `${stats.avg}%`,
      icon: "📊",
      colorClass: "text-good",
      bgGradient: "from-good/10 to-good/5",
    },
    {
      title: "Maximum",
      value: `${stats.max}%`,
      icon: "📈",
      colorClass: "text-wet",
      bgGradient: "from-wet/10 to-wet/5",
    },
    {
      title: "Minimum",
      value: `${stats.min}%`,
      icon: "📉",
      colorClass: "text-warning",
      bgGradient: "from-warning/10 to-warning/5",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((stat, i) => (
        <div 
          key={i} 
          className="stat-card group animate-slide-up"
          style={{ animationDelay: `${i * 100}ms` }}
        >
          <div className={`absolute inset-0 bg-gradient-to-br ${stat.bgGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl`} />
          
          <div className="relative flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-xs md:text-sm font-medium text-muted-foreground">
                {stat.title}
              </p>
              <p className={`text-2xl md:text-3xl font-bold ${stat.colorClass}`}>
                {stat.value}
              </p>
            </div>
            <div className={`text-2xl md:text-3xl ${stat.colorClass} transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6`}>
              {stat.icon}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
