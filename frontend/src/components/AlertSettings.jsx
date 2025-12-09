import { useEffect, useState } from "react";

const STORAGE_KEY = "sosplante:alertSettings";

export function AlertSettings() {
  const [buzzerEnabled, setBuzzerEnabled] = useState(true);
  const [autoWatering, setAutoWatering] = useState(true);
  const [minThreshold, setMinThreshold] = useState(20);
  const [maxThreshold, setMaxThreshold] = useState(70);
  const [saved, setSaved] = useState(false);

  // Charger paramètres
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.buzzerEnabled === "boolean") setBuzzerEnabled(parsed.buzzerEnabled);
        if (typeof parsed.autoWatering === "boolean") setAutoWatering(parsed.autoWatering);
        if (typeof parsed.min === "number") setMinThreshold(parsed.min);
        if (typeof parsed.max === "number") setMaxThreshold(parsed.max);
      }
    } catch (err) {
      console.warn("Failed to load alert settings:", err);
    }
  }, []);

  // Sauvegarde complète (seuils + buzzer)
  const saveSettings = () => {
    const finalMin = Math.min(minThreshold, maxThreshold);
    const finalMax = Math.max(minThreshold, maxThreshold);

    const payload = {
      buzzerEnabled,
      autoWatering,
      min: finalMin,
      max: finalMax,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));

    fetch("http://localhost:3000/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    // informer le reste de l'app immédiatement
    try {
      window.dispatchEvent(new CustomEvent('alertSettingsChanged', { detail: payload }));
    } catch (e) {}

    console.log("💾 [Paramètres] Tous les paramètres enregistrés:", payload);
    console.log(`  📢 Buzzer: ${payload.buzzerEnabled ? "✓ Activé" : "✗ Désactivé"}`);
    console.log(`  💧 Arrosage: ${payload.autoWatering ? "✓ Activé" : "✗ Désactivé"}`);
    console.log(`  📊 Seuils: ${payload.min}% - ${payload.max}%`);

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // --- Bouton poussoir : active une seule fois ---
  // helper: envoie partiel et dispatch d'event
  const sendPartialSettings = (partial) => {
    try {
      const merged = Object.assign({
        buzzerEnabled,
        autoWatering,
        min: minThreshold,
        max: maxThreshold
      }, partial);

      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));

      fetch("http://localhost:3000/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(partial)
      }).catch(() => {});

      window.dispatchEvent(new CustomEvent('alertSettingsChanged', { detail: merged }));
      
      // Logs détaillés
      if (partial.buzzerEnabled !== undefined) {
        console.log(`📢 [Buzzer] ${partial.buzzerEnabled ? "✓ ACTIVÉ" : "✗ DÉSACTIVÉ"}`);
      }
      if (partial.autoWatering !== undefined) {
        console.log(`💧 [Arrosage] ${partial.autoWatering ? "✓ ACTIVÉ" : "✗ DÉSACTIVÉ"}`);
      }
      if (partial.min !== undefined) {
        console.log(`📊 [Seuil Min] Défini à ${partial.min}%`);
      }
      if (partial.max !== undefined) {
        console.log(`📊 [Seuil Max] Défini à ${partial.max}%`);
      }

      return merged;
    } catch (e) {
      console.warn('❌ sendPartialSettings error', e);
    }
  };

  const triggerAutoWatering = () => {
    const next = !autoWatering;
    setAutoWatering(next);
    sendPartialSettings({ autoWatering: next });
  };

  return (
    <div className="p-6 bg-white/5 rounded-lg shadow-sm">
      <h2 className="text-xl font-bold text-gray-2 mb-4">Paramètres d'Alerte</h2>

      <div className="space-y-4">
        {/* Buzzer */}
        <div className="flex items-center justify-between">
          <label className="font-medium">Buzzer (Alerte sonore)</label>
          <button
            onClick={() => {
              const next = !buzzerEnabled;
              setBuzzerEnabled(next);
              sendPartialSettings({ buzzerEnabled: next });
            }}
            className={`px-4 py-1 rounded text-white 
              ${buzzerEnabled ? "bg-green-600" : "bg-gray-500"}`}
          >
            {buzzerEnabled ? "Activé" : "Désactivé"}
          </button>
        </div>

        {/* Bouton poussoir Auto Watering */}
        <div className="flex items-center justify-between">
          <label className="font-medium">Arrosage automatique</label>

          <button
            onClick={triggerAutoWatering}
            className={`px-4 py-1 rounded text-white 
              ${autoWatering ? "bg-green-600" : "bg-gray-500"}`}
          >
            {autoWatering ? "Activé" : "Désactivé"}
          </button>
        </div>

        {/* Seuils */}
        <div>
          <label className="font-medium">Seuil minimum (%)</label>
          <input
            type="number"
            value={minThreshold}
            onChange={(e) => setMinThreshold(Number(e.target.value))}
            className="w-full border border-gray-200 rounded px-3 py-2 bg-transparent"
          />
        </div>

        <div>
          <label className="font-medium">Seuil maximum (%)</label>
          <input
            type="number"
            value={maxThreshold}
            onChange={(e) => setMaxThreshold(Number(e.target.value))}
            className="w-full border border-gray-200 rounded px-3 py-2 bg-transparent"
          />
        </div>

        <button
          onClick={saveSettings}
          className="w-full bg-primary text-white py-2 rounded"
        >
          Enregistrer les paramètres
        </button>

        {saved && <span className="text-green-400 text-sm">Enregistré ✓</span>}
      </div>
    </div>
  );
}
