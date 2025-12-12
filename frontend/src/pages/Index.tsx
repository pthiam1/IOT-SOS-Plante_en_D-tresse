import { useEffect, useState, useRef } from "react";
import { StatusCard } from "@/components/StatusCard";
import { StatsGrid } from "@/components/StatsGrid";
import { HumidityChart } from "@/components/HumidityChart";
import { HistoryTable } from "@/components/HistoryTable";
import { AlertSettings } from "@/components/AlertSettings";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WateringTimeline } from "@/components/WateringTimeline";
import { extractWateringSessions } from "@/utils/wateringSessions";


declare global {
  interface Navigator {
    serial: Serial;
  }
  interface Serial {
    requestPort(): Promise<SerialPort>;
    getPorts(): Promise<SerialPort[]>;
  }
  interface SerialPort {
    open(options: { baudRate: number }): Promise<void>;
    close(): Promise<void>;
    readonly readable: ReadableStream | null;
    readonly writable: WritableStream | null;
  }
}

interface LatestData {
  value: number;
  sensor_name: string;
  created_at: string;
  relay: boolean;
}

interface AlertSettingsType {
  notifications: boolean;
  min: number;
  max: number;
  buzzerEnabled?: boolean;
  autoWatering?: boolean;
}

interface WeatherData {
  city: string;
  temperature: number;
  humidity: number;
  wind: number;
  icon: string;
  description: string;
}

function useSocket(url: string, onMessage: (msg: { type: string; payload: unknown }) => void) {
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    let ws: WebSocket | null = null;
    let retryMs = 1500;
    let stopped = false;

    function connect() {
      try {
        ws = new WebSocket(url);
      } catch {
        console.warn("WebSocket impossible -> backend OFF");
        setTimeout(connect, retryMs);
        return;
      }

      ws.onopen = () => {
        console.log("WS connecté");
        retryMs = 1500;
      };

      ws.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          onMessageRef.current?.(data);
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
      ws?.close();
    };
  }, [url]);
}

function applySettingsToArduino(settings: AlertSettingsType, port: SerialPort | null) {
  if (!port || !port.writable) {
    console.warn("Port série non disponible");
    return;
  }

  const writer = port.writable.getWriter();
  const commands: string[] = [];

  if (settings.buzzerEnabled !== undefined) {
    commands.push(`BUZZER:${settings.buzzerEnabled ? 1 : 0}\n`);
  }
  if (settings.autoWatering !== undefined) {
    commands.push(`AUTO_WATER:${settings.autoWatering ? 1 : 0}\n`);
  }
  if (settings.min !== undefined) {
    commands.push(`MIN:${settings.min}\n`);
  }
  if (settings.max !== undefined) {
    commands.push(`MAX:${settings.max}\n`);
  }

  commands.forEach(cmd => {
    writer.write(new TextEncoder().encode(cmd))
      .catch(err => console.warn("Erreur écriture série:", err));
  });

  writer.releaseLock();
  console.log("Settings envoyés à l'Arduino:", settings);
}

function Index() {
  const [latest, setLatest] = useState<LatestData | null>(null);
  const [history, setHistory] = useState<LatestData[]>([]);
  const [theme, setTheme] = useState("light");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [alertSettings, setAlertSettings] = useState<AlertSettingsType>({ notifications: true, min: 20, max: 70 });
  const [serialPort, setSerialPort] = useState<SerialPort | null>(null);
  const [serialConnected, setSerialConnected] = useState(false);

  const BACKEND_URL = "http://localhost:3000";
  const API_KEY = "287df712c295e7998523c476679f8992";

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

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
      } catch {
        console.warn("Auto-connexion série échouée");
      }
    };

    if (navigator.serial) {
      tryAutoConnect();
    }
  }, []);

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/data`)
      .then((res) => res.json())
      .then((data) => {
        const reversed = [...data].reverse();
        setHistory(reversed);
        if (reversed.length > 0) setLatest(reversed[reversed.length - 1]);
      })
      .catch(() => console.warn("API backend non disponible"));
  }, []);

  useSocket("ws://localhost:3000", (msg) => {
    if (msg.type === "new_value") {
      setLatest(msg.payload as LatestData);
      setHistory((prev) => [...prev, msg.payload as LatestData].slice(-200));
    }

    if (msg.type === "settings_update") {
      console.log("Settings updated from backend:", msg.payload);
      setAlertSettings(msg.payload as AlertSettingsType);
    }
  });

  useEffect(() => {
    if (serialConnected && serialPort) {
      applySettingsToArduino(alertSettings, serialPort);
    }
  }, [alertSettings, serialConnected, serialPort]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("sosplante:alertSettings");
      if (raw) setAlertSettings(prev => ({ ...prev, ...JSON.parse(raw) }));
    } catch {}

    const onChange = (e: CustomEvent) => {
      if (e.detail) setAlertSettings(e.detail);
    };
    window.addEventListener("alertSettingsChanged", onChange as EventListener);
    return () => window.removeEventListener("alertSettingsChanged", onChange as EventListener);
  }, []);

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/settings`)
      .then(r => r.json())
      .then(s => setAlertSettings(prev => ({ ...prev, ...s })))
      .catch(() => {});
  }, []);

  const isAlert =
    latest &&
    alertSettings &&
    (latest.value < alertSettings.min || latest.value > alertSettings.max);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
      () => fetchWeatherCity("Le Havre")
    );
  }, []);

  const fetchWeather = async (lat: number, lon: number) => {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=fr`
    );
    setWeather(formatWeather(await res.json()));
  };

  const fetchWeatherCity = async (city: string) => {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric&lang=fr`
    );
    setWeather(formatWeather(await res.json()));
  };

  const formatWeather = (data: { name: string; main: { temp: number; humidity: number }; wind: { speed: number }; weather: Array<{ icon: string; description: string }> }): WeatherData => ({
    city: data.name,
    temperature: Math.round(data.main.temp),
    humidity: data.main.humidity,
    wind: Math.round(data.wind.speed),
    icon: data.weather[0].icon,
    description: data.weather[0].description,
  });

  return (
    <div className="min-h-screen px-4 py-6 md:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Navigation */}
        <nav className="nav-gradient text-primary-foreground p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4 shadow-lg animate-fade-in">
          <div className="flex items-center gap-3">
            <span className="text-3xl animate-float">🌱</span>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              SOS Plante
              <span className="ml-2 text-sm md:text-base font-normal opacity-80">Dashboard</span>
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {navigator.serial && (
              <button
                onClick={connectSerial}
                className={serialConnected ? "btn-connect-active" : "btn-connect-inactive"}
              >
                <span className="flex items-center gap-2">
                  <span>{serialConnected ? "🔌" : "🔗"}</span>
                  {serialConnected ? "Connecté" : "Arduino"}
                </span>
              </button>
            )}
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          </div>
        </nav>

        {/* Alert Banner */}
        {isAlert && (
          <div className="alert-banner animate-slide-up">
            <div className="flex items-center gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <strong className="text-lg">Alerte Humidité !</strong>
                <p className="text-sm opacity-90">
                  Valeur actuelle : {latest?.value}% — Plage normale : {alertSettings.min}% - {alertSettings.max}%
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Status Card */}
        <StatusCard latest={latest} settings={alertSettings} />

        {/* Stats Grid */}
        <StatsGrid history={history} latest={latest} />

        {/* Chart & Settings Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <HumidityChart history={history} />
          </div>
          <div className="lg:col-span-1">
            <AlertSettings />
          </div>
        </div>

    {/* Watering Timeline Chart */}
        <WateringTimeline sessions={extractWateringSessions(history)} />

        {/* History Table */}
        <HistoryTable history={history} />

    

        {/* Weather Card */}
        <div className="weather-card animate-slide-up" style={{ animationDelay: "500ms" }}>
          <h2 className="section-title">
            <span className="section-icon">🌤️</span>
            Prévisions Météo
          </h2>
          
          {!weather ? (
            <div className="flex items-center gap-3 text-muted-foreground py-8">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              <p>Chargement des données météo...</p>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative">
                <div className="absolute inset-0 bg-accent/20 rounded-full blur-xl" />
                <img
                  src={`https://openweathermap.org/img/wn/${weather.icon}@4x.png`}
                  alt={weather.description}
                  className="relative w-28 h-28"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 flex-1">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30">
                  <span className="text-2xl">📍</span>
                  <div>
                    <p className="text-xs text-muted-foreground">Ville</p>
                    <p className="font-bold">{weather.city}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30">
                  <span className="text-2xl">🌡️</span>
                  <div>
                    <p className="text-xs text-muted-foreground">Température</p>
                    <p className="font-bold">{weather.temperature}°C</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30">
                  <span className="text-2xl">💧</span>
                  <div>
                    <p className="text-xs text-muted-foreground">Humidité</p>
                    <p className="font-bold">{weather.humidity}%</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30">
                  <span className="text-2xl">💨</span>
                  <div>
                    <p className="text-xs text-muted-foreground">Vent</p>
                    <p className="font-bold">{weather.wind} km/h</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30 col-span-2 sm:col-span-1">
                  <span className="text-2xl">⛅</span>
                  <div>
                    <p className="text-xs text-muted-foreground">Conditions</p>
                    <p className="font-bold capitalize">{weather.description}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="text-center py-6 border-t border-border/50">
          <p className="text-sm text-muted-foreground">
            © 2025 <span className="font-semibold gradient-text">SOS Plante</span> — Conçu par Papa Thiam & Lamine Kebe
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Index;
