import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
  Filler
);

interface HumidityChartProps {
  history: Array<{ created_at: string; value: number }>;
}

export function HumidityChart({ history }: HumidityChartProps) {
  const chartData = {
    labels: history.map((h) =>
      new Date(h.created_at).toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    ),
    datasets: [
      {
        label: "Humidité (%)",
        data: history.map((h) => h.value),
        borderWidth: 3,
        borderColor: "hsl(152, 55%, 35%)",
        backgroundColor: (context: { chart: { ctx: CanvasRenderingContext2D; chartArea: { top: number; bottom: number } } }) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, context.chart.chartArea?.top || 0, 0, context.chart.chartArea?.bottom || 300);
          gradient.addColorStop(0, "hsla(152, 55%, 35%, 0.3)");
          gradient.addColorStop(0.5, "hsla(152, 55%, 35%, 0.1)");
          gradient.addColorStop(1, "hsla(152, 55%, 35%, 0)");
          return gradient;
        },
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 8,
        pointHoverBackgroundColor: "hsl(152, 55%, 35%)",
        pointHoverBorderColor: "hsl(0, 0%, 100%)",
        pointHoverBorderWidth: 3,
        fill: true,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      intersect: false,
      mode: "index" as const,
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "hsl(var(--card))",
        titleColor: "hsl(var(--foreground))",
        bodyColor: "hsl(var(--foreground))",
        borderColor: "hsl(var(--border))",
        borderWidth: 1,
        cornerRadius: 12,
        padding: 12,
        displayColors: false,
        titleFont: {
          size: 12,
          weight: "500" as const,
        },
        bodyFont: {
          size: 16,
          weight: "700" as const,
        },
        callbacks: {
          label: (context: { parsed: { y: number } }) => `${context.parsed.y}%`,
        },
      },
    },
    scales: {
      y: { 
        min: 0, 
        max: 100,
        grid: {
          color: "hsl(var(--border) / 0.5)",
          drawBorder: false,
        },
        ticks: {
          color: "hsl(var(--muted-foreground))",
          font: {
            size: 11,
          },
          callback: (value: number | string) => `${value}%`,
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: "hsl(var(--muted-foreground))",
          font: {
            size: 10,
          },
          maxRotation: 0,
          maxTicksLimit: 8,
        },
      },
    },
  };

  return (
    <div className="glass-card p-6 animate-slide-up" style={{ animationDelay: "200ms" }}>
      <h2 className="section-title">
        <span className="section-icon">📈</span>
        Évolution de l'humidité
      </h2>
      <div className="h-[280px] md:h-[320px]">
        <Line data={chartData} options={chartOptions} />
      </div>
    </div>
  );
}
