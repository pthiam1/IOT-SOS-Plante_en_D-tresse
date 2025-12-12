import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";

interface StatusCardProps {
  latest: {
    value: number;
    sensor_name: string;
    created_at: string;
    relay: boolean;
  } | null;
  settings: {
    min: number;
    max: number;
  } | null;
}

export function StatusCard({ latest, settings }: StatusCardProps) {
  const min = settings?.min ?? 20;
  const max = settings?.max ?? 70;
  
  let status: "danger" | "warning" | "good" | "wet" | "unknown" = "unknown";
  if (latest) {
    if (latest.value < min - 20) status = "danger";
    else if (latest.value < min) status = "warning";
    else if (latest.value < max) status = "good";
    else status = "wet";
  }

  const config = {
    danger: { 
      color: "hsl(0, 70%, 52%)", 
      label: `Sol très sec ! (< ${min - 20}%)`,
      emoji: "🚨",
      bgClass: "status-danger"
    },
    warning: {
      color: "hsl(36, 90%, 55%)", // orange
      label: `Sol sec ! (${min - 20}–${min}%)`,
      emoji: "⚠️",
      bgClass: "status-warning"
    },
    good: { 
      color: "hsl(152, 55%, 42%)", 
      label: `Humidité normale (${min}–${max}%)`,
      emoji: "✅",
      bgClass: "status-good"
    },
    wet: { 
      color: "hsl(195, 85%, 48%)", 
      label: `Sol trop humide (> ${max}%)`,
      emoji: "💧",
      bgClass: "status-wet"
    },
    unknown: { 
      color: "hsl(145, 10%, 42%)", 
      label: "En attente...",
      emoji: "⏳",
      bgClass: "bg-muted"
    },
  };

  const currentConfig = config[status];

  return (
    <div className="glass-card p-6 md:p-8 animate-slide-up">
      <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10">
        {/* Circular Progress */}
        <div className="relative w-36 h-36 md:w-44 md:h-44 flex-shrink-0">
          <div className="absolute inset-0 rounded-full animate-pulse-soft" 
               style={{ 
                 background: `radial-gradient(circle, ${currentConfig.color}15 0%, transparent 70%)` 
               }} 
          />
          <CircularProgressbar
            value={latest ? latest.value : 0}
            text={`${latest ? latest.value : "--"}%`}
            styles={buildStyles({
              pathColor: currentConfig.color,
              textColor: "hsl(var(--foreground))",
              trailColor: "hsl(var(--muted))",
              textSize: "22px",
              pathTransitionDuration: 0.8,
            })}
          />
        </div>

        {/* Info Section */}
        <div className="flex-1 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3 mb-4">
            <span className="text-3xl md:text-4xl animate-float">🌱</span>
            <h2 className="text-2xl md:text-3xl font-bold gradient-text">
              État du Sol
            </h2>
          </div>

          {latest ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-4 justify-center md:justify-start text-sm md:text-base">
                <span className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-secondary/50">
                  <span className="text-lg">📡</span>
                  <span className="font-medium">{latest.sensor_name}</span>
                </span>
                <span className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-secondary/50">
                  <span className="text-lg">🕐</span>
                  <span className="text-muted-foreground">
                    {new Date(latest.created_at).toLocaleString("fr-FR")}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-center md:justify-start gap-2 text-sm md:text-base">
                <span className="font-medium">Pompe :</span>
                <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold ${
                  latest.relay ? "status-good" : "status-danger"
                }`}>
                  {latest.relay ? "💧 Active" : "⛔ Arrêt"}
                </span>
              </div>

              {/* Status Badge */}
              <div className={`mt-5 p-4 rounded-2xl ${currentConfig.bgClass} transition-all duration-500`}>
                <p className="font-bold text-base md:text-lg flex items-center justify-center md:justify-start gap-2">
                  <span className="text-xl">{currentConfig.emoji}</span>
                  {currentConfig.label}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center md:justify-start gap-3 text-muted-foreground p-4 rounded-xl bg-muted/30">
              <span className="animate-pulse-soft text-2xl">⏳</span>
              <p className="text-base">En attente des données...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
