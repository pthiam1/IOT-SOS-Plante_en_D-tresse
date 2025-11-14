int pinHum = A0;   // Pin du capteur d'humidité

void setup() {
  Serial.begin(9600);    // Ouvre le moniteur série
}

void loop() {
  int valeur = analogRead(pinHum);   // Lire la valeur du capteur

  Serial.print("Humidite (valeur brute) : ");
  Serial.println(valeur);

  delay(500);  
}
