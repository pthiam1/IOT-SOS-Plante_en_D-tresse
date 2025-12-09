import { useEffect, useState, useRef } from "react";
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
  const [alertSettings, setAlertSettings] = useState({ notifications: true, min: 20, max: 70 });
  const [serialPort, setSerialPort] = useState(null);
  const [serialConnected, setSerialConnected] = useState(false);

  const BACKEND_URL = "http://localhost:3000";
  const API_KEY = "287df712c295e7998523c476679f8992";

  // ---- THEME ----
  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  // ---- CONNEXION SÉRIE (Web Serial API) ----
  const connectSerial = async () => {
    try {
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });
      setSerialPort(port);
      setSerialConnected(true);
      console.log("Port série connecté ✓");
    } catch (err) {
      console.warn("Erreur connexion série:", err);
    }
  };

  // Initier la connexion série au chargement (optionnel)
  useEffect(() => {
    const tryAutoConnect = async () => {
      try {
        const ports = await navigator.serial.getPorts();
        if (ports.length > 0) {
          const port = ports[0];
          await port.open({ baudRate: 9600 });
          setSerialPort(port);
          setSerialConnected(true);
          console.log("Port série auto-connecté ✓");
        }
      } catch (err) {
        console.warn("Auto-connexion série échouée");
      }
    };

    if (navigator.serial) {
      tryAutoConnect();
    }
  }, []);

  // ---- HISTORIQUE ----
  useEffect(() => {
    fetch(`${BACKEND_URL}/api/data`)
      .then((res) => res.json())
      .then((data) => {
        const reversed = [...data].reverse();
        setHistory(reversed);
        if (reversed.length > 0) setLatest(reversed[reversed.length - 1]);
      })
      .catch(() => console.warn("API backend non disponible"));
  }, [BACKEND_URL]);

  // ---- SOCKET TIERS ----
  useSocket("ws://localhost:3000", (msg) => {
    if (msg.type === "new_value") {
      setLatest(msg.payload);
      setHistory((prev) => [...prev, msg.payload].slice(-200));
    }

    if (msg.type === "settings_update") {
      console.log("Settings updated from backend:", msg.payload);
      setAlertSettings(msg.payload);
    }
  });

  // ---- ENVOYER SETTINGS À L'ARDUINO QUAND ILS CHANGENT ----
  useEffect(() => {
    if (serialConnected && serialPort) {
      applySettingsToArduino(alertSettings, serialPort);
    }
  }, [alertSettings, serialConnected, serialPort]);

  // ---- SETTINGS LOCAL ----
  useEffect(() => {
    try {
      const raw = localStorage.getItem("sosplante:alertSettings");
      if (raw) setAlertSettings(prev => ({ ...prev, ...JSON.parse(raw) }));
    } catch (err) {}

    const onChange = (e) => {
      if (e.detail) setAlertSettings(e.detail);
    };
    window.addEventListener("alertSettingsChanged", onChange);
    return () => window.removeEventListener("alertSettingsChanged", onChange);
  }, []);

  // ---- SETTINGS BACKEND ----
  useEffect(() => {
    fetch(`${BACKEND_URL}/api/settings`)
      .then(r => r.json())
      .then(s => setAlertSettings(prev => ({ ...prev, ...s })))
      .catch(() => {});
  }, [BACKEND_URL]);

  const isAlert =
    latest &&
    alertSettings &&
    (latest.value < alertSettings.min || latest.value > alertSettings.max);

  // ---- METEO ----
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

        <nav className="bg-primary text-primary-foreground p-4 rounded-xl mb-6 flex justify-between items-center shadow">
          <h1 className="text-xl font-bold">🌱 SOS Plante – Dashboard</h1>
          <div className="flex items-center gap-4">
            {navigator.serial && (
              <button
                onClick={connectSerial}
                className={`px-3 py-1 rounded text-sm ${
                  serialConnected
                    ? "bg-green-600 text-white"
                    : "bg-gray-600 text-white hover:bg-gray-700"
                }`}
              >
                {serialConnected ? "🔌 Connecté" : "Connecter Arduino"}
              </button>
            )}
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          </div>
        </nav>

        <div className="grid grid-cols-1 gap-6">

          {isAlert && (
            <div className="bg-red-600 text-white p-4 rounded-xl shadow">
              <strong>Alerte :</strong> humidité actuelle {latest?.value}% en dehors de ({alertSettings.min}% - {alertSettings.max}%).
            </div>
          )}

          <StatusCard latest={latest} />
          <StatsGrid history={history} latest={latest} />

          <div className="grid layout-2-1 md:layout-2-1 gap-6">
            <HumidityChart history={history} />
            <AlertSettings />
          </div>

          <HistoryTable history={history} />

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

      <footer className="text-center text-sm text-muted-foreground mt-8 border-t pt-4">
        © 2025 SOS Plante — Conçu par papa thiam & lamine kebe
      </footer>
    </div>
  );
}

/* -----------------------
   FONCTION: ENVOYER SETTINGS À L'ARDUINO VIA WEB SERIAL
----------------------- */

function applySettingsToArduino(settings, port) {
  if (!port || !port.writable) {
    console.warn("⚠️ Port série non disponible");
    return;
  }

  const writer = port.writable.getWriter();
  const commands = [];

  if (settings.buzzerEnabled !== undefined) {
    const cmd = `BUZZER:${settings.buzzerEnabled ? 1 : 0}\n`;
    commands.push(cmd);
    console.log(`📢 [Buzzer] ${settings.buzzerEnabled ? "ACTIVÉ" : "DÉSACTIVÉ"}`);
  }

  if (settings.autoWatering !== undefined) {
    const cmd = `AUTO_WATER:${settings.autoWatering ? 1 : 0}\n`;
    commands.push(cmd);
    console.log(`💧 [Arrosage] ${settings.autoWatering ? "ACTIVÉ" : "DÉSACTIVÉ"}`);
  }

  if (settings.min !== undefined) {
    const cmd = `MIN:${settings.min}\n`;
    commands.push(cmd);
    console.log(`📊 [Seuil Min] ${settings.min}%`);
  }

  if (settings.max !== undefined) {
    const cmd = `MAX:${settings.max}\n`;


    
    commands.push(cmd);
    console.log(`📊 [Seuil Max] ${settings.max}%`);
  }

  // Envoyer toutes les commandes
  commands.forEach(cmd => {
    writer.write(new TextEncoder().encode(cmd))
      .catch(err => console.warn("❌ Erreur écriture série:", err));
  });

  writer.releaseLock();
  console.log("✅ Settings envoyés à l'Arduino:", settings);
}

/* -----------------------
   FONCTION: ENVOYER SETTINGS AU BACKEND VIA WEBSOCKET (optionnel)
----------------------- */

function sendSettingsViaWebSocket(settings, ws) {
  if (!ws || ws.readyState !== WebSocket.OPEN) {
    console.warn("⚠️ WebSocket non disponible");
    return;
  }
  
  const msg = {
    type: "settings_update",
    payload: settings
  };
  
  ws.send(JSON.stringify(msg));
  console.log("🔗 Settings envoyés via WebSocket au backend:", settings);
}

/* -----------------------
   HOOK WEBSOCKET STABILISÉ
----------------------- */

function useSocket(url, onMessage) {
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    let ws;
    let retryMs = 1500;
    let stopped = false;

    function connect() {  
      try {
        ws = new WebSocket(url);
      } catch (e) {
        console.warn("WebSocket impossible -> backend OFF");
        return setTimeout(connect, retryMs);
      }

      ws.onopen = () => {
        console.log("WS connecté");
        retryMs = 1500;
      };

      ws.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          
          // Si c'est une mise à jour de settings, envoyer au backend
          if (data.type === "settings_update") {
            applySettingsToArduino(data.payload);
          }
          
          // Appeler le callback du parent
          onMessageRef.current && onMessageRef.current(data);
        } catch (err) {
          console.warn("Erreur JSON websocket:", err);
        }
      };

      ws.onerror = () => {
        console.warn("WS erreur");
      };

      ws.onclose = () => {
        if (!stopped) {
          console.warn("WS fermé, reconnexion dans", retryMs);
          setTimeout(connect, retryMs);
          retryMs = Math.min(20000, retryMs * 1.5);
        }
      };
    }

    connect();
    return () => {
      stopped = true;
      ws && ws.close();
    };
  }, [url]);
}

export default App;
