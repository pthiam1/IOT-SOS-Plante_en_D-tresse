// #include <Arduino.h>
// const int pinHum = A0;   // Pin du capteur d'humidité
// const int buzzerPin = A1; // Buzzer connecté sur A1 (utilisé comme pin numérique)
// const unsigned int beepFreq = 2000;   // Fréquence du bip en Hz
// const unsigned long beepDuration = 200; // Durée du bip en ms
// const unsigned long loopDelay = 10000;   // Délai entre lectures en ms

// void setup() {
//   Serial.begin(9600);    // Ouvre le moniteur série
//   pinMode(buzzerPin, OUTPUT);
//   digitalWrite(buzzerPin, LOW); // État initial
// }

// void loop() {
//   int valeur = analogRead(pinHum);   // Lire la valeur du capteur

//   Serial.print("Humidite (valeur brute) : ");
//   Serial.println(valeur);

//   // Faire sonner le buzzer brièvement à chaque cycle (sur A1)
//   tone(buzzerPin, beepFreq);
//   delay(beepDuration);
//   noTone(buzzerPin);
//   digitalWrite(buzzerPin, LOW);

//   delay(loopDelay);  
// }

// test buzzer
// Test simple pour buzzer actif
// Le buzzer bippe 1 seconde puis s'arrête 1 seconde

#include <Arduino.h>

int buzzer = 8;  // Pin utilisée pour le signal (S)

void setup() {
  pinMode(buzzer, OUTPUT);
 Serial.begin(9600);
 Serial.println("Buzzer test start");
}

// joue une mélodie (Twinkle Twinkle)
const int melody[] = {
  262, 262, 392, 392, 440, 440, 392, 0,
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
      tone(buzzer, note);
      delay(dur);
      noTone(buzzer);
    }
    delay(50); // court silence entre notes
  }
}

void loop() {
  Serial.println("Playing melody");
  playMelody();
  delay(1000); // pause entre répétitions
}
