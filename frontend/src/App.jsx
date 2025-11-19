import { useEffect, useState } from 'react';

function App() {
  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState([]);

  // Charger l'historique au démarrage
  useEffect(() => {
    fetch('http://localhost:3000/api/data')
      .then(res => res.json())
      .then(data => {
        setHistory(data.reverse()); // plus ancien -> plus récent
        if (data.length > 0) {
          setLatest(data[0]);
        }
      })
      .catch(err => console.error('Erreur fetch /api/data', err));
  }, []);

  // Connexion WebSocket
  useEffect(() => {
    const ws = new WebSocket('ws://localhost:3000');

    ws.onopen = () => {
      console.log('WebSocket connecté');
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'new_value') {
          const row = msg.payload;
          setLatest(row);
          setHistory(prev => [...prev, row].slice(-50));
        }
      } catch (err) {
        console.error('Erreur message WS', err);
      }
    };

    ws.onerror = (err) => {
      console.error('WebSocket error', err);
    };

    return () => {
      ws.close();
    };
  }, []);

  return (
    <div style={{ fontFamily: 'sans-serif', padding: '1.5rem', maxWidth: 800, margin: '0 auto' }}>
      <h1>SOS Plante en Détresse 🌱</h1>
      <p>Surveillance de l&apos;humidité du sol en temps réel (Arduino → Node → PostgreSQL → React).</p>

      <section style={{ marginTop: '1.5rem', padding: '1rem', border: '1px solid #ddd', borderRadius: 8 }}>
        <h2>Humidité actuelle</h2>
        {latest ? (
          <>
            <p>
              Capteur : <strong>{latest.sensor_name}</strong>
            </p>
            <p>
              Valeur brute : <strong>{latest.value}</strong>
            </p>
            <p>
              Reçue le :{' '}
              <strong>{new Date(latest.created_at).toLocaleString()}</strong>
            </p>
          </>
        ) : (
          <p>En attente des premières données...</p>
        )}
      </section>

      <section style={{ marginTop: '1.5rem' }}>
        <h2>Dernières mesures</h2>
        {history.length === 0 ? (
          <p>Pas encore d&apos;historique.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left' }}>Date / Heure</th>
                <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left' }}>Capteur</th>
                <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left' }}>Valeur</th>
              </tr>
            </thead>
            <tbody>
              {history.slice().reverse().map(row => (
                <tr key={row.id}>
                  <td style={{ borderBottom: '1px solid #eee' }}>
                    {new Date(row.created_at).toLocaleString()}
                  </td>
                  <td style={{ borderBottom: '1px solid #eee' }}>{row.sensor_name}</td>
                  <td style={{ borderBottom: '1px solid #eee' }}>{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default App;
