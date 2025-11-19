import { useEffect, useState } from "react";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";
import { Line } from "react-chartjs-2";
import {
  CircularProgressbar,
  buildStyles,
} from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";

// Enregistrement Chart.js
ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

function App() {
  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState([]);

  // Charger l'historique au démarrage
  useEffect(() => {
    fetch("http://localhost:3000/api/data")
      .then((res) => res.json())
      .then((data) => {
        setHistory(data.reverse());
        if (data.length > 0) setLatest(data[data.length - 1]);
      })
      .catch((err) => console.error("Erreur fetch /api/data", err));
  }, []);

  // WebSocket temps réel
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:3000");

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "new_value") {
          const row = msg.payload;
          setLatest(row);
          setHistory((prev) => [...prev, row].slice(-50));
        }
      } catch (err) {
        console.error("Erreur WS", err);
      }
    };

    return () => ws.close();
  }, []);


  // Déterminer le statut visuel
  const status = latest
    ? latest.value < 20
      ? "danger"
      : latest.value < 40
      ? "warning"
      : latest.value < 70
      ? "good"
      : "wet"
    : "unknown";

  const statusColors = {
    danger: "#d9534f",
    warning: "#f0ad4e",
    good: "#5cb85c",
    wet: "#0275d8",
    unknown: "#999",
  };

  // Graphique
  const chartData = {
    labels: history.map((h) =>
      new Date(h.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    ),
    datasets: [
      {
        label: "Humidité (%)",
        data: history.map((h) => h.value),
        borderWidth: 3,
        borderColor: statusColors[status],
        tension: 0.4,
        pointRadius: 0,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    scales: {
      y: { min: 0, max: 100 },
    },
  };

  return (
    <div style={{
      fontFamily: "Roboto, sans-serif",
      padding: "20px",
      maxWidth: "900px",
      margin: "0 auto",
    }}>

      {/* HEADER */}
      <h1 style={{ textAlign: "center", fontSize: "2.5rem", color: "#2d6a4f" }}>
        🌱 SOS Plante en Détresse 🌱
      </h1>
      <p style={{ textAlign: "center", color: "#555" }}>
        Surveillance automatique de l'humidité du sol en temps réel
      </p>

      {/* SECTION ÉTAT ACTUEL */}
      <div style={{
        marginTop: "20px",
        padding: "20px",
        borderRadius: "15px",
        backgroundColor: "#f8fdf6",
        border: `3px solid ${statusColors[status]}`,
        display: "flex",
        alignItems: "center",
        gap: "30px",
      }}>
        
        {/* JAUGE CIRCULAIRE */}
        <div style={{ width: "150px" }}>
          <CircularProgressbar
            value={latest ? latest.value : 0}
            text={`${latest ? latest.value : "--"}%`}
            styles={buildStyles({
              pathColor: statusColors[status],
              textColor: "#333",
              trailColor: "#eee",
            })}
          />
        </div>

        {/* INFORMATIONS */}
        <div>
          <h2>État du Sol :</h2>
          {latest ? (
            <>
              <p>
                <strong>Capteur :</strong> {latest.sensor_name}
              </p>
              <p>
                <strong>Date :</strong>{" "}
                {new Date(latest.created_at).toLocaleString()}
              </p>
              <p>
                <strong>Pompe :</strong>{" "}
                {latest.relay ? "💧 Active" : "⛔ Désactivée"}
              </p>

              <h3 style={{ color: statusColors[status] }}>
                {status === "danger" && "🚨 Sol très sec – Alerte !"}
                {status === "warning" && "⚠️ Sol sec – Arrosage en cours"}
                {status === "good" && "✅ Humidité normale – Tout va bien"}
                {status === "wet" && "💧 Sol trop humide – Pompe arrêtée"}
              </h3>
            </>
          ) : (
            <p>En attente des premières données...</p>
          )}
        </div>
      </div>

      {/* GRAPHIQUE */}
      <div style={{
        marginTop: "40px",
        padding: "20px",
        backgroundColor: "#fff",
        borderRadius: "15px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
      }}>
        <h2 style={{ marginBottom: "10px" }}>Évolution de l'humidité</h2>
        <Line data={chartData} options={chartOptions} />
      </div>

    </div>
  );
}

export default App;
