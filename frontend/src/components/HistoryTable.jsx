// Utilisation de table HTML + Tailwind, et emoji pour l'icône

export function HistoryTable({ history }) {
  const recentHistory = history.slice(-10).reverse();

  return (
    <div className="p-6 bg-white/5 rounded-lg shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-lg">⏰</span>
        <h2 className="text-xl font-bold">Historique Récent</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-white/3">
            <tr>
              <th className="px-4 py-2 text-left text-sm font-medium">Date & Heure</th>
              <th className="px-4 py-2 text-left text-sm font-medium">Capteur</th>
              <th className="px-4 py-2 text-left text-sm font-medium">Humidité</th>
              <th className="px-4 py-2 text-left text-sm font-medium">Pompe</th>
            </tr>
          </thead>
          <tbody className="bg-transparent divide-y divide-gray-200">
            {recentHistory.length > 0 ? (
              recentHistory.map((item, i) => (
                <tr key={i}>
                  <td className="px-4 py-2 text-sm">
                    {new Date(item.created_at).toLocaleString("fr-FR")}
                  </td>
                  <td className="px-4 py-2 text-sm">{item.sensor_name}</td>
                  <td className="px-4 py-2 text-sm">
                    <span
                      className={`font-semibold ${
                        item.value < 20
                          ? "text-danger"
                          : item.value < 40
                          ? "text-warning"
                          : item.value < 70
                          ? "text-good"
                          : "text-wet"
                      }`}
                    >
                      {item.value}%
                    </span>
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <span className={item.relay ? "text-accent" : "text-muted-foreground"}>
                      {item.relay ? "💧 Active" : "⛔ Arrêt"}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="text-center text-muted-foreground px-4 py-6">
                  Aucune donnée disponible
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
