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

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

function App() {
  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState([]);
  const [weather, setWeather] = useState(null);

  const API_KEY = "287df712c295e7998523c476679f8992";

  // Charger l'historique
  useEffect(() => {
    fetch("http://localhost:3000/api/data")
      .then((res) => res.json())
      .then((data) => {
        setHistory(data.reverse());
        if (data.length > 0) setLatest(data[data.length - 1]);
      });
  }, []);

  // WebSocket
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:3000");

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "new_value") {
        setLatest(msg.payload);
        setHistory((prev) => [...prev, msg.payload].slice(-50));
      }
    };
  }, []);

  // Statistiques
  const stats = {
    min: history.length ? Math.min(...history.map((h) => h.value)) : 0,
    max: history.length ? Math.max(...history.map((h) => h.value)) : 0,
    avg: history.length
      ? Math.round(
          history.reduce((s, v) => s + v.value, 0) / history.length
        )
      : 0,
  };

  // Status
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
    danger: "#e63946",
    warning: "#ffb703",
    good: "#40916c",
    wet: "#0077b6",
    unknown: "#999",
  };

  // Météo
  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
      () => fetchWeatherCity("Le Havre")
    );
  }, []);

  const fetchWeather = async (lat, lon) => {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=fr`
    );
    setWeather(formatWeather(await res.json()));
  };

  const fetchWeatherCity = async (city) => {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric&lang=fr`
    );
    setWeather(formatWeather(await res.json()));
  };

  const formatWeather = (data) => ({
    city: data.name,
    temperature: Math.round(data.main.temp),
    humidity: data.main.humidity,
    wind: Math.round(data.wind.speed),
    icon: data.weather[0].icon,
    description: data.weather[0].description,
  });

  // Graphique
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
        borderColor: statusColors[status],
        tension: 0.4,
        pointRadius: 0,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    scales: { y: { min: 0, max: 100 } },
  };

  return (
    <div style={styles.page}>
      {/* NAVBAR */}
      <nav style={styles.navbar}>
        <h1 style={styles.navTitle}>🌱 SOS Plante – Dashboard</h1>
      </nav>

      {/* GRID PRINCIPALE */}
      <div style={styles.grid}>

        {/* ÉTAT DU SOL */}
        <div style={{ ...styles.card, borderLeft: `5px solid ${statusColors[status]}` }}>
          <h2 style={styles.cardTitle}>État du sol</h2>

          <div style={styles.stateContainer}>
            <div style={styles.jaugeBox}>
              <CircularProgressbar
                value={latest ? latest.value : 0}
                text={`${latest ? latest.value : "--"}%`}
                styles={buildStyles({
                  pathColor: statusColors[status],
                  textColor: "#222",
                  trailColor: "#eee",
                })}
              />
            </div>

            <div>
              {latest ? (
                <>
                  <p><strong>Capteur :</strong> {latest.sensor_name}</p>
                  <p><strong>Date :</strong> {new Date(latest.created_at).toLocaleString()}</p>
                  <p><strong>Pompe :</strong> {latest.relay ? "💧 Active" : "⛔ Off"}</p>

                  <h3 style={{ color: statusColors[status], marginTop: 10 }}>
                    {status === "danger" && "🚨 Sol très sec – Alerte !"}
                    {status === "warning" && "⚠️ Sol sec – Arrosage en cours"}
                    {status === "good" && "✅ Humidité normale"}
                    {status === "wet" && "💧 Sol trop humide"}
                  </h3>
                </>
              ) : (
                <p>Chargement...</p>
              )}
            </div>
          </div>
        </div>

        {/* STATISTIQUES */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <h3>Moyenne</h3>
            <p style={styles.statValue}>{stats.avg}%</p>
          </div>
          <div style={styles.statCard}>
            <h3>Minimum</h3>
            <p style={styles.statValue}>{stats.min}%</p>
          </div>
          <div style={styles.statCard}>
            <h3>Maximum</h3>
            <p style={styles.statValue}>{stats.max}%</p>
          </div>
        </div>

        {/* GRAPHIQUE */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Évolution de l'humidité</h2>
          <Line data={chartData} options={chartOptions} />
        </div>

        {/* HISTORIQUE */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Historique Récent</h2>

          <table style={styles.table}>
            <thead>
              <tr>
                <th>Heure</th>
                <th>Valeur (%)</th>
                <th>Pompe</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(-10).map((h, i) => (
                <tr key={i}>
                  <td>{new Date(h.created_at).toLocaleTimeString()}</td>
                  <td>{h.value}</td>
                  <td>{h.relay ? "💧" : "⛔"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* MÉTÉO */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Prévisions Météo</h2>

          {!weather ? (
            <p>Chargement...</p>
          ) : (
            <div style={styles.weatherRow}>
              <img
                src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
                alt=""
              />
              <p>📍 {weather.city}</p>
              <p>🌡️ {weather.temperature}°C</p>
              <p>💧 {weather.humidity}%</p>
              <p>💨 {weather.wind} km/h</p>
              <p>⛅ {weather.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    fontFamily: "Roboto, sans-serif",
    backgroundColor: "#f5faf6",
    minHeight: "100vh",
    padding: "20px",
  },

  navbar: {
    backgroundColor: "#2d6a4f",
    padding: "15px",
    borderRadius: "12px",
    textAlign: "center",
    marginBottom: "25px",
    color: "white",
    boxShadow: "0 4px 10px rgba(0,0,0,0.15)",
  },

  navTitle: { fontSize: "1.8rem", fontWeight: "bold" },

  grid: {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: "25px",
  },

  card: {
    backgroundColor: "white",
    padding: "20px",
    borderRadius: "15px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
  },

  cardTitle: {
    marginBottom: "15px",
    fontSize: "1.4rem",
    color: "#2d6a4f",
  },

  stateContainer: { display: "flex", gap: "25px" },
  jaugeBox: { width: "140px" },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "15px",
  },

  statCard: {
    backgroundColor: "white",
    padding: "15px",
    borderRadius: "12px",
    textAlign: "center",
    boxShadow: "0 4px 10px rgba(0,0,0,0.08)",
  },

  statValue: { fontSize: "1.8rem", fontWeight: "bold", color: "#2d6a4f" },

  table: {
    width: "100%",
    borderCollapse: "collapse",
  },

  weatherRow: {
    display: "flex",
    alignItems: "center",
    gap: "20px",
    fontSize: "1.2rem",
  },
};

export default App;
