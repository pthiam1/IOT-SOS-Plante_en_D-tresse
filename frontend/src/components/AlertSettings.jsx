import { useState } from "react";

export function AlertSettings() {
  const [notifications, setNotifications] = useState(true);
  const [minThreshold, setMinThreshold] = useState(20);
  const [maxThreshold, setMaxThreshold] = useState(70);

  return (
    <div className="p-6 bg-white/5 rounded-lg shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-lg">🔔</span>
        <h2 className="text-xl font-bold text-gray-2">Paramètres d'Alerte</h2>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <label htmlFor="notifications" className="font-medium">Notifications activées</label>
          <input
            id="notifications"
            type="checkbox"
            checked={notifications}
            onChange={(e) => setNotifications(e.target.checked)}
            className="h-5 w-9 rounded-full bg-gray-200 appearance-none checked:bg-primary relative transition-colors cursor-pointer"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="minThreshold" className="block font-medium">Seuil minimum (%)</label>
          <input
            id="minThreshold"
            type="number"
            value={minThreshold}
            onChange={(e) => setMinThreshold(Number(e.target.value))}
            min="0"
            max="100"
            className="w-full border border-gray-200 rounded px-3 py-2 bg-transparent"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="maxThreshold" className="block font-medium">Seuil maximum (%)</label>
          <input
            id="maxThreshold"
            type="number"
            value={maxThreshold}
            onChange={(e) => setMaxThreshold(Number(e.target.value))}
            min="0"
            max="100"
            className="w-full border border-gray-200 rounded px-3 py-2 bg-transparent"
          />
        </div>

        <button className="w-full bg-primary text-white py-2 rounded">Enregistrer les paramètres</button>
      </div>
    </div>
  );
}
