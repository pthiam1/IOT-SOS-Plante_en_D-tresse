import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import 'chartjs-adapter-date-fns';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface WateringSession {
  start: string;
  end: string;
}

interface WateringTimelineProps {
  sessions: WateringSession[];
}

export function WateringTimeline({ sessions }: WateringTimelineProps) {
  // Stability: empêcher crash si sessions vide
  const safeSessions = Array.isArray(sessions) ? sessions : [];

  const durations = safeSessions.map(
    (s) => (new Date(s.end).getTime() - new Date(s.start).getTime()) / 60000
  );

  // Palette de couleurs pastel
  const palette = [
    '#60a5fa', // bleu
    '#fbbf24', // jaune
    '#34d399', // vert
    '#f472b6', // rose
    '#f87171', // rouge
    '#a78bfa', // violet
    '#38bdf8', // cyan
    '#facc15', // or
    '#fb7185', // rose foncé
    '#4ade80', // vert clair
  ];

  const data = {
    labels: safeSessions.map((s) => {
      let start = new Date(s.start).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      let end = new Date(s.end).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      return `${start} → ${end}`;
    }),
    datasets: [
      {
        label: 'Durée arrosage (minutes)',
        data: durations,
        backgroundColor: durations.map((_, i) => palette[i % palette.length]),
        hoverBackgroundColor: durations.map((_, i) => palette[i % palette.length]),
        borderRadius: 10,
        borderSkipped: false,
        maxBarThickness: 40,
      },
    ],
  };

  const options = {
    indexAxis: 'y' as const,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      title: {
        display: true,
        text: '⏱️ Durée des sessions d’arrosage',
        padding: 10,
        font: {
          size: 18,
          weight: 'bold',
        },
        color: 'hsl(var(--foreground))',
      },
      tooltip: {
        usePointStyle: true,
        padding: 10,
        callbacks: {
          label: (ctx: any) => `Durée : ${ctx.parsed.x.toFixed(1)} min`,
        },
      },
    },
    animation: {
      duration: 900,
      easing: 'easeOutQuart',
    },
    scales: {
      x: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Minutes',
          color: 'hsl(var(--muted-foreground))',
        },
        grid: {
          color: 'hsl(var(--border))',
        },
        ticks: {
          color: 'hsl(var(--muted-foreground))',
        },
      },
      y: {
        ticks: {
          color: 'hsl(var(--muted-foreground))',
          maxTicksLimit: 12,
        },
        grid: {
          color: 'transparent',
        },
      },
    },
  };

  return (
    <div className="bg-white/10 dark:bg-black/20 backdrop-blur-xl 
                    rounded-xl shadow-lg p-6 border border-white/10 
                    transition-all hover:shadow-xl">
      <div className="h-[300px] md:h-[sessions.length*45+200px]">
        <Bar data={data} options={options} />
      </div>

      {safeSessions.length === 0 && (
        <p className="text-center text-muted-foreground mt-4">
          Aucune session d’arrosage enregistrée.
        </p>
      )}
    </div>
  );
}
