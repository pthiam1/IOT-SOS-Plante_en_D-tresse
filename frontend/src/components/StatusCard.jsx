// Remplacé Card par un conteneur Tailwind natif
import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import { useEffect, useState } from "react";
// Utilisation d'un emoji pour éviter la dépendance à lucide-react

export function StatusCard({ latest }) {
  const [alertSettings, setAlertSettings] = useState({ min: 20, max: 70 });

  // Charger les paramètres d'alerte depuis localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("sosplante:alertSettings");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.min !== undefined && parsed.max !== undefined) {
          setAlertSettings({ min: parsed.min, max: parsed.max });
        }
      }
    } catch (err) {
      console.warn("Erreur chargement settings:", err);
    }

    // Écouter les changements de paramètres
    const onChange = (e) => {
      if (e.detail?.min !== undefined && e.detail?.max !== undefined) {
        setAlertSettings({ min: e.detail.min, max: e.detail.max });
      }
    };
    window.addEventListener("alertSettingsChanged", onChange);
    return () => window.removeEventListener("alertSettingsChanged", onChange);
  }, []);

  const criticalThreshold = alertSettings.min - 20; // Alerte critique (danger)
  
  const status = latest
    ? latest.value < criticalThreshold 
      ? "danger"
      : latest.value < alertSettings.min
      ? "warning"
      : latest.value >= alertSettings.min && latest.value <= alertSettings.max
      ? "good"
      : "wet"
    : "unknown";

  const config = {
    danger: { color: "hsl(var(--danger))", label: "🚨 Sol très sec – Alerte !" },
    warning: { color: "hsl(var(--warning))", label: "⚠️ Sol sec – Arrosage" },
    good: { color: "hsl(var(--good))", label: "✅ Humidité normale" },
    wet: { color: "hsl(var(--wet))", label: "💧 Sol trop humide" },
    unknown: { color: "hsl(var(--muted-foreground))", label: "En attente..." },
  };

  return (
    <div className="p-6 bg-white/5 rounded-lg shadow-sm">
      <div className="flex items-center gap-6">
        <div className="w-32 h-32">
          <CircularProgressbar
            value={latest ? latest.value : 0}
            text={`${latest ? latest.value : "--"}%`}
            styles={buildStyles({
              pathColor: config[status].color,
              textColor: "hsl(var(--foreground))",
              trailColor: "hsl(var(--muted))",
              textSize: "24px",
            })}
          />
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">💧</span>
            <h2 className="text-2xl font-bold">État du Sol</h2>
          </div>

          {latest ? (
            <>
              <p><strong>Capteur :</strong> {latest.sensor_name}</p>
              <p>
                <strong>Dernière mise à jour :</strong>{" "}
                {new Date(latest.created_at).toLocaleString("fr-FR")}
              </p>
              <p>
                <strong>Pompe :</strong>{" "}
                <span className={latest.relay ? "text-accent" : "text-destructive"}>
                  {latest.relay ? "💧 Active" : "⛔ Off"}
                </span>
              </p>

              <div
                className="mt-4 p-3 rounded-lg"
                style={{ backgroundColor: `${config[status].color}20` }}
              >
                <p className="font-semibold" style={{ color: config[status].color }}>
                  {config[status].label}
                </p>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">En attente des données...</p>
          )}
        </div>
      </div>
    </div>
  );
}
