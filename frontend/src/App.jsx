import { useEffect, useState } from "react";
import { StatusCard } from "./components/StatusCard";
import { StatsGrid } from "./components/StatsGrid";
import { HumidityChart } from "./components/HumidityChart";
import { HistoryTable } from "./components/HistoryTable";
import { AlertSettings } from "./components/AlertSettings";
import { ThemeToggle } from "./components/ThemeToggle";

function App() {
  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState([]);
  const [theme, setTheme] = useState("light");
  const [weather, setWeather] = useState(null);

  const API_KEY = "287df712c295e7998523c476679f8992";

  // --- Theme system ---
  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  // Charger l'historique initial
  useEffect(() => {
    fetch("http://localhost:3000/api/data")
      .then((res) => res.json())
      .then((data) => {
        const reversed = data.reverse();
        setHistory(reversed);
        if (reversed.length > 0) setLatest(reversed[reversed.length - 1]);
      });
  }, []);

  // WebSocket temps réel
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:3000");
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "new_value") {
        setLatest(msg.payload);
        setHistory((prev) => [...prev, msg.payload].slice(-200));
      }
    };
    return () => ws.close();
  }, []);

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

  return (
    <div className="min-h-screen bg-muted p-4">
      <div className="app-root">
      {/* NAVBAR */}
      <nav className="bg-primary text-primary-foreground p-4 rounded-xl mb-6 flex justify-between items-center shadow">
        <h1 className="text-xl font-bold">🌱 SOS Plante – Dashboard</h1>
        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      </nav>

      {/* STACK PRINCIPALE - disposition verticale pour meilleure lecture */}
      <div className="grid grid-cols-1 gap-6">
        <div>
          <StatusCard latest={latest} />
        </div>

        <div>
          <StatsGrid history={history} latest={latest} />
        </div>

        {/* Humidity + Settings side-by-side: 2/3 + 1/3 on md+ */}
        <div className="grid layout-2-1 md:layout-2-1 gap-6">
          <div>
            <HumidityChart history={history} />
          </div>
          <div>
            <AlertSettings />
          </div>
        </div>

        <div>
          <HistoryTable history={history} />
        </div>

        <div>
          <div className="bg-card p-6 rounded-xl shadow">
            <h2 className="text-xl font-bold mb-4">Prévisions Météo</h2>
            {!weather ? (
              <p>Chargement...</p>
            ) : (
              <div className="flex items-center gap-4 text-lg">
                <img
                  src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
                  alt=""
                />
                <div>
                  <p>📍 {weather.city}</p>
                  <p>🌡️ {weather.temperature}°C</p>
                  <p>💧 {weather.humidity}%</p>
                  <p>💨 {weather.wind} km/h</p>
                  <p>⛅ {weather.description}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      </div>

      {/* FOOTER */}
      <footer className="text-center text-sm text-muted-foreground mt-8 border-t pt-4">
        © 2025 SOS Plante — Conçu par papa thiam & lamine kebe
      </footer>
    </div>
  );
}

export default App;
