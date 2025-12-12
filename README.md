# IOT-SOS Plante en Détresse



## Getting started

To make it easy for you to get started with GitLab, here's a list of recommended next steps.

Already a pro? Just edit this README.md and make it your own. Want to make it easy? [Use the template at the bottom](#editing-this-readme)!

## Add your files

- [ ] [Create](https://docs.gitlab.com/ee/user/project/repository/web_editor.html#create-a-file) or [upload](https://docs.gitlab.com/ee/user/project/repository/web_editor.html#upload-a-file) files
- [ ] [Add files using the command line](https://docs.gitlab.com/ee/gitlab-basics/add-file.html#add-a-file-using-the-command-line) or push an existing Git repository with the following command:

# IOT - SOS Plante en Détresse

Un projet d'IoT pour surveiller l'humidité du sol d'une plante et activer un arrosage automatique (relais) lorsque nécessaire.

Ce dépôt contient :

- le firmware Arduino/PlatformIO (lecture capteur, gestion RGB, relais, buzzer) — dossier `main/` et `src/`
- le backend Node.js (lecture série, ingestion PostgreSQL, WebSocket) — dossier `backend/`
- le frontend React (tableau de bord) — dossier `frontend/`

## Branches importantes

- `3-hardware-arduino` : branche contenant les évolutions hardware/firmware récentes (capteurs, relais, sortie JSON série).

---

## Contenu et architecture

- Firmware (PlatformIO / Arduino) : lit un capteur analogique d'humidité, pilote un relais (pompe), un buzzer et des LEDs RGB. Envoie périodiquement des lignes JSON sur le port série.
- Backend : écoute le port série, parse les lignes JSON (une ligne = un message complet), insère les données dans PostgreSQL et diffuse les valeurs en temps réel par WebSocket aux clients front.
- Frontend : dashboard React qui affiche l'état actuel, l'historique, un graphe et des paramètres d'alerte.

## Prérequis

- Node.js 18+ et npm
- Docker & docker-compose (optionnel pour la base de données)
- PlatformIO (pour builder/téléverser le firmware) ou l'IDE Arduino adapté
- Un Arduino (ou compatible) connecté en USB et le capteur d'humidité, module relais et buzzer câblés comme dans `src/main.cpp`.

## Démarrage rapide (développement)

Pré-requis locaux : PostgreSQL en écoute, ou utiliser docker-compose (dans `backend/` ou à la racine si fourni).
- SERIAL_STARTUP_DELAY : ms d'attente avant ouverture du port série (par défaut 1500)
- DATABASE_URL : chaîne de connexion PostgreSQL (ex: postgres://user:pass@localhost:5432/iot)

Exemple pour lancer le backend en dev :

# IOT - SOS Plante en Détresse

Un projet d'IoT pour surveiller l'humidité du sol d'une plante et activer un arrosage automatique (relais) lorsque nécessaire. Ce dépôt contient :

- le firmware Arduino/PlatformIO (lecture capteur, gestion RGB, relais, buzzer) — dossier `main/` et `src/`
- le backend Node.js (lecture série, ingestion PostgreSQL, WebSocket) — dossier `backend/`
- le frontend React (tableau de bord) — dossier `frontend/`

Branches importantes
- `3-hardware-arduino` : branche contenant les évolutions hardware/firmware récentes (capteurs, relais, sortie JSON série).

---

## Contenu et architecture

- Firmware (PlatformIO / Arduino) : lit un capteur analogique d'humidité, pilote un relais (pompe), un buzzer et des LEDs RGB. Envoie périodiquement des lignes JSON sur le port série.
- Backend : écoute le port série, parse les lignes JSON (une ligne = un message complet), insère les données dans PostgreSQL et diffuse les valeurs en temps réel par WebSocket aux clients front.
- Frontend : dashboard React qui affiche l'état actuel, l'historique, un graphe et des paramètres d'alerte.

## Prérequis

- Node.js 18+ et npm
- Docker & docker-compose (optionnel pour la base de données)
- PlatformIO (pour builder/téléverser le firmware) ou l'IDE Arduino adapté
- Un Arduino (ou compatible) connecté en USB et le capteur d'humidité, module relais et buzzer câblés comme dans `src/main.cpp`.

## Démarrage rapide (développement)

Pré-requis locaux : PostgreSQL en écoute, ou utiliser docker-compose (dans `backend/` ou racine si fourni). Exemple docker-compose :

1) Démarrer la base via docker-compose (si présent) :

```bash
# depuis la racine du projet
docker-compose up -d db
```

2) Backend : config & démarrage

Variables d'environnement importantes (puits de configuration) :

- SERIAL_PORT : port série (ex: /dev/ttyUSB0 ou COM3)
- SERIAL_BAUD : vitesse (par défaut 9600)
- SERIAL_STARTUP_DELAY : ms d'attente avant ouverture du port série (par défaut 1500)
- DATABASE_URL : chaîne de connexion PostgreSQL (ex: postgres://user:pass@localhost:5432/iot)

Exemple pour lancer le backend en dev :

```bash
cd backend
npm install
export SERIAL_PORT=/dev/ttyUSB0
export DATABASE_URL=postgres://postgres:password@localhost:5432/iot
node index.js
```

Le backend crée la table `sensor_data` si nécessaire et écoute le port série pour parser des lignes JSON complètes (attendre le délai de startup si la board redémarre en même temps que le backend).

3) Frontend : démarrage

```bash
cd frontend
npm install
npm run dev
```

Ouvrir l'URL fournie par Vite (par défaut http://localhost:5173).

4) Firmware (PlatformIO)

Ouvrez le projet dans PlatformIO (VS Code) et utilisez les tâches Build / Upload. Depuis la CLI PlatformIO :

```bash
# depuis la racine si platformio.ini présent
platformio run -e <env>
platformio run -e <env> --target upload
```

Assurez-vous de configurer correctement le port série et la carte dans `platformio.ini`.

## Protocole série

Le firmware envoie périodiquement des lignes JSON complètes, par exemple :

```json
{"sensor":"humidity","value":42,"relay":true}
```

Le backend attend des lignes complètes (séparées par \n). Si vous voyez des fragments JSON dans les logs, vérifiez que :

- le firmware envoie la ligne en une seule écriture (Serial.println) ;
- le backend utilise un parser basé sur readline et attend un court délai avant d'ouvrir le port si nécessaire.

## Base de données

Le backend crée la table `sensor_data` si elle n'existe pas. Si vous appliquez des migrations manuelles, veillez à rendre les ALTER TABLE idempotents (ALTER ... ADD COLUMN IF NOT EXISTS ou PL/pgSQL guards) pour éviter les erreurs du type "column already exists".

## Design & Style (frontend)

- Le frontend utilise un jeu minimal de classes CSS (défini dans `frontend/src/index.css`) pour reproduire des utilitaires de style sans Tailwind. Vous pouvez soit installer Tailwind et basculer, soit utiliser les classes existantes.
- Le thème jour/nuit est commandé par la classe `dark` sur `<html>` (le bouton ThemeToggle la bascule automatiquement).
![alt text](image.png)

## Debug & dépannage

- Si le CSS semble ne pas charger : vérifiez que `frontend/src/main.jsx` importe `index.css` (c'est fait), et que Vite a été relancé après l'installation des dépendances.
- Si le backend ne reçoit pas de données série : vérifiez le port (`dmesg` ou `ls /dev/tty*`), la vitesse, et que le firmware envoie des lignes JSON complètes.
- Si `npm run dev` échoue, exécutez `npm install` dans `frontend/` et relisez la sortie pour erreurs de dépendances manquantes.

## Contribuer

- Fork / branchez / ouvrez une merge-request. Utilisez des branches nommées claires (ex : `feature/ajout-capteur`) et faites des commits atomiques.
- Tests : ajouter des tests unitaires côté backend et snapshots côté frontend si possible.


## License

Ce projet est sous licence MIT. Voir le fichier LICENSE pour plus de détails.

## Auteurs

- Papa Abdoulaye Thiam
- Mamadou Lamine Kebe 