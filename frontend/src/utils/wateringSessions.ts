// Utilitaire pour extraire les sessions d'arrosage (début/fin) à partir de l'historique
// On considère qu'une session commence quand relay passe de false à true, et finit quand true -> false

export interface WateringSession {
  start: string; // ISO string
  end: string;   // ISO string
  duration: number; // en minutes
}

export function extractWateringSessions(history: Array<{ created_at: string; relay: boolean }>): WateringSession[] {
  const sessions: WateringSession[] = [];
  let currentStart: string | null = null;

  for (let i = 1; i < history.length; ++i) {
    const prev = history[i - 1];
    const curr = history[i];
    // Début session : relay passe de false à true
    if (!prev.relay && curr.relay) {
      currentStart = curr.created_at;
    }
    // Fin session : relay passe de true à false
    if (prev.relay && !curr.relay && currentStart) {
      const end = curr.created_at;
      const duration = (new Date(end).getTime() - new Date(currentStart).getTime()) / 60000;
      sessions.push({ start: currentStart, end, duration });
      currentStart = null;
    }
  }
  return sessions;
}
