import { useEffect, useState } from "react";

const STORAGE_KEY = "sosplante:alertSettings";

export function AlertSettings() {
  const [buzzerEnabled, setBuzzerEnabled] = useState(true);
  const [autoWatering, setAutoWatering] = useState(true);
  const [minThreshold, setMinThreshold] = useState(20);
  const [maxThreshold, setMaxThreshold] = useState(70);
  const [saved, setSaved] = useState(false);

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

  const sendPartialSettings = (partial: Record<string, unknown>) => {
    try {
      const merged = {
        buzzerEnabled,
        autoWatering,
        min: minThreshold,
        max: maxThreshold,
        ...partial
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));

      fetch("http://localhost:3000/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(partial)
      }).catch(() => {});

      window.dispatchEvent(new CustomEvent('alertSettingsChanged', { detail: merged }));
      return merged;
    } catch (e) {
      console.warn('sendPartialSettings error', e);
    }
  };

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
    }).catch(() => {});

    try {
      window.dispatchEvent(new CustomEvent('alertSettingsChanged', { detail: payload }));
    } catch (e) {}

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="glass-card p-6 animate-slide-up" style={{ animationDelay: "300ms" }}>
      <h2 className="section-title">
        <span className="section-icon">⚙️</span>
        Paramètres d'Alerte
      </h2>

      <div className="space-y-5">
        {/* Buzzer Toggle */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 transition-colors hover:bg-secondary/50">
          <div className="flex items-center gap-3">
            <span className="text-xl">🔔</span>
            <div>
              <label className="font-semibold block">Buzzer</label>
              <span className="text-xs text-muted-foreground">Alerte sonore</span>
            </div>
          </div>
          <button
            onClick={() => {
              const next = !buzzerEnabled;
              setBuzzerEnabled(next);
              sendPartialSettings({ buzzerEnabled: next });
            }}
            className={buzzerEnabled ? "btn-toggle-on" : "btn-toggle-off"}
          >
            {buzzerEnabled ? "Activé" : "Désactivé"}
          </button>
        </div>

        {/* Auto Watering Toggle */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 transition-colors hover:bg-secondary/50">
          <div className="flex items-center gap-3">
            <span className="text-xl">💧</span>
            <div>
              <label className="font-semibold block">Arrosage auto</label>
              <span className="text-xs text-muted-foreground">Pompe automatique</span>
            </div>
          </div>
          <button
            onClick={() => {
              const next = !autoWatering;
              setAutoWatering(next);
              sendPartialSettings({ autoWatering: next });
            }}
            className={autoWatering ? "btn-toggle-on" : "btn-toggle-off"}
          >
            {autoWatering ? "Activé" : "Désactivé"}
          </button>
        </div>

        {/* Thresholds */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <span>📉</span> Seuil minimum
            </label>
            <div className="relative">
              <input
                type="number"
                value={minThreshold}
                onChange={(e) => setMinThreshold(Number(e.target.value))}
                className="input-styled pr-8"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <span>📈</span> Seuil maximum
            </label>
            <div className="relative">
              <input
                type="number"
                value={maxThreshold}
                onChange={(e) => setMaxThreshold(Number(e.target.value))}
                className="input-styled pr-8"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <button onClick={saveSettings} className="btn-primary">
          <span className="flex items-center justify-center gap-2">
            <span>💾</span>
            Enregistrer
          </span>
        </button>

        {/* Success Message */}
        {saved && (
          <div className="flex items-center justify-center gap-2 text-good text-sm font-medium animate-fade-in">
            <span>✓</span> Paramètres enregistrés !
          </div>
        )}
      </div>
    </div>
  );
}
