interface HistoryItem {
  created_at: string;
  sensor_name: string;
  value: number;
  relay: boolean;
}

interface HistoryTableProps {
  history: HistoryItem[];
}

export function HistoryTable({ history }: HistoryTableProps) {
  const recentHistory = history.slice(-10).reverse();

  const getValueStyle = (value: number) => {
    if (value < 20) return "text-danger bg-danger/10";
    if (value < 40) return "text-warning bg-warning/10";
    if (value < 70) return "text-good bg-good/10";
    return "text-wet bg-wet/10";
  };

  return (
    <div className="glass-card p-6 animate-slide-up" style={{ animationDelay: "400ms" }}>
      <h2 className="section-title">
        <span className="section-icon">⏰</span>
        Historique Récent
      </h2>

      <div className="overflow-x-auto rounded-xl border border-border/50">
        <table className="min-w-full">
          <thead>
            <tr className="bg-muted/50">
              <th className="table-header rounded-tl-xl">Date & Heure</th>
              <th className="table-header">Capteur</th>
              <th className="table-header">Humidité</th>
              <th className="table-header rounded-tr-xl">Pompe</th>
            </tr>
          </thead>
          <tbody>
            {recentHistory.length > 0 ? (
              recentHistory.map((item, i) => (
                <tr 
                  key={i} 
                  className="table-row animate-fade-in"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <td className="table-cell font-medium">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">📅</span>
                      {new Date(item.created_at).toLocaleString("fr-FR")}
                    </div>
                  </td>
                  <td className="table-cell">
                    <span className="px-3 py-1 rounded-lg bg-secondary/50 text-sm font-medium">
                      {item.sensor_name}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className={`px-3 py-1.5 rounded-lg font-bold text-sm ${getValueStyle(item.value)}`}>
                      {item.value}%
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium text-sm ${
                      item.relay ? "status-good" : "text-muted-foreground bg-muted/50"
                    }`}>
                      {item.relay ? "💧 Active" : "⛔ Arrêt"}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="text-center text-muted-foreground px-4 py-12">
                  <div className="flex flex-col items-center gap-3">
                    <span className="text-4xl opacity-50">📭</span>
                    <p>Aucune donnée disponible</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
