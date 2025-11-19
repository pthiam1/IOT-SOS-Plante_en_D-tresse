#include <Arduino.h>

// Capteur d'humidité
int sensorPin = A0;

// LED RGB (PWM)
int redPin = 9;
int greenPin = 10;
int bluePin = 11;

// Relais (signal connecté sur A1)
int relayPin = A1;
// Certains modules relais sont "active LOW" (S à LOW active le relais).
// Configurez ci-dessous selon votre module. Par défaut on met true (typique des modules 5V).
const bool relayActiveLow = true;
bool relayState = false; // false = off, true = on (sens logique humain)

// Active ou désactive le relais en tenant compte de la logique (active-low ou active-high)
void setRelay(bool on) {
  relayState = on;
  int level = (on ? (relayActiveLow ? LOW : HIGH) : (relayActiveLow ? HIGH : LOW));
  digitalWrite(relayPin, level);
}

// Buzzer (utiliser une pin différente de la pompe)
int buzzerPin = 8;
const unsigned int beepFreq = 2000;   // Fréquence du bip en Hz
const unsigned long beepDuration = 200; // Durée du bip en ms

// Seuils en pourcentage
int seuilBas = 40;    // sous 40% -> sol sec
int seuilHaut = 70;   // au-dessus de 70% -> bien arrosé

void setup() {
  Serial.begin(9600);

  pinMode(redPin, OUTPUT);
  pinMode(greenPin, OUTPUT);
  pinMode(bluePin, OUTPUT);

  pinMode(relayPin, OUTPUT);
  pinMode(buzzerPin, OUTPUT);

  // Etat initial
  setRelay(false);
  digitalWrite(buzzerPin, LOW);
}

void setColor(int r, int g, int b) {
  analogWrite(redPin, r);
  analogWrite(greenPin, g);
  analogWrite(bluePin, b);
}

// Mélodie (Twinkle Twinkle) pour le buzzer entre les deux seuils
const int melody[] = {
  262, 262, 392, 392, 440, 440,
  392, 0,
  349, 349, 330, 330, 294, 294, 262
};
const int noteDurations[] = {
  400, 400, 400, 400, 400, 400, 800, 400,
  400, 400, 400, 400, 400, 400, 800
};
const int melodyLength = sizeof(melody) / sizeof(melody[0]);

void playMelody() {
  for (int i = 0; i < melodyLength; ++i) {
    int note = melody[i];
    int dur = noteDurations[i];
    if (note == 0) {
      delay(dur); // pause
    } else {
      tone(buzzerPin, note);
      delay(dur);
      noTone(buzzerPin);
    }
    delay(50); // court silence entre notes
  }
}

void loop() {
  int value = analogRead(sensorPin);

  // Convertir en pourcentage (plage matérielle approximative 0..700)
  int humidityPercent = map(value, 700, 0, 100, 0);
  humidityPercent = constrain(humidityPercent, 0, 100);

  // --- Gestion de l’état du sol et du buzzer ---
  if (humidityPercent < seuilBas) {
    // Sol trop sec : alerte buzzer + arrosage
    setColor(255, 0, 0);           // Rouge
    // Activer le relais pour la pompe
    setRelay(true);                // Arrosage activé

    // Alerte : 3 bips courts
    for (int i = 0; i < 3; ++i) {
      tone(buzzerPin, beepFreq);
      delay(beepDuration);
      noTone(buzzerPin);
      delay(100);
    }
  }
  else if (humidityPercent <= seuilHaut) {
    // Entre les seuils : mélodie (indique état correct)
  setColor(0, 255, 0);           // Vert
  setRelay(false);               // Arrosage OFF
    // activation du module

    playMelody();
  }
  else {
    // Trop humide : pas de buzzer
  setColor(0, 0, 255);           // Bleu
  setRelay(false);
    noTone(buzzerPin);
    digitalWrite(buzzerPin, LOW);
  }

  // Envoi JSON vers Node.js (ajout de l'état du relais)
  Serial.print("{\"sensor\":\"humidity\", \"value\": ");
  Serial.print(humidityPercent);
  Serial.print(", \"relay\": ");
  if (relayState) Serial.print("true"); else Serial.print("false");
  Serial.println("}");

  delay(1000);
}
