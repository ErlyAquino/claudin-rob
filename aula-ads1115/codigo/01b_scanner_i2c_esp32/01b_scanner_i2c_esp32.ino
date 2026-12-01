/*
  01b - Scanner I2C no ESP32: o ADS1115 esta vivo?
  Placa: ESP32 Dev Module (DevKit V1, 30 pinos)     Biblioteca: nenhuma (a Wire vem com o core)

  Igual ao 01 do Uno, trocando os pinos e a alimentacao.

  Ligacoes (ADS1115 alimentado em 3,3 V, como o ESP32 -> I2C ja no nivel certo, sem conversor de nivel):
    VDD -> 3V3   GND -> GND   SCL -> GPIO 22   SDA -> GPIO 21   ADDR -> GND (endereco 0x48)
  ATENCAO: nao ligue o VDD do modulo no VIN (5 V). Os resistores de pull-up do modulo levariam SDA e SCL
  a 5 V, e o pino do ESP32 so aceita ate 3,6 V.
  Monitor Serial a 115200 baud.
*/
#include <Wire.h>

const uint8_t PINO_SDA = 21, PINO_SCL = 22;

const char* nomeDoEndereco(uint8_t e) {
  switch (e) {
    case 0x48: return "ADS1115 com ADDR no GND";
    case 0x49: return "ADS1115 com ADDR no VDD";
    case 0x4A: return "ADS1115 com ADDR no SDA";
    case 0x4B: return "ADS1115 com ADDR no SCL";
    case 0x23: case 0x5C: return "BH1750 (luz)";
    case 0x27: case 0x3F: return "LCD com PCF8574";
    case 0x3C: case 0x3D: return "display OLED SSD1306";
    case 0x68: return "DS3231 (relogio)";
    default:   return "outro modulo";
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Wire.begin(PINO_SDA, PINO_SCL, 100000);   // 100 kHz
  Wire.setTimeOut(50);                      // ms: uma linha presa em nivel baixo nao trava a busca
  Serial.println("\nScanner I2C - SDA no GPIO 21, SCL no GPIO 22");
}

void loop() {
  uint8_t achados = 0;
  for (uint8_t e = 0x08; e <= 0x77; e++) {
    Wire.beginTransmission(e);
    if (Wire.endTransmission() == 0) {      // 0 = o modulo respondeu (ACK)
      Serial.printf("  0x%02X  %s\n", e, nomeDoEndereco(e));
      achados++;
    }
  }
  if (achados == 0) {
    Serial.println("  Nenhum modulo respondeu. Confira: VDD no 3V3, GND no GND, SDA no GPIO 21, SCL no GPIO 22,");
    Serial.println("  e se a barra de pinos do modulo esta SOLDADA (so encaixada nao faz contato).");
  } else {
    Serial.printf("  %u modulo(s) no barramento.\n", achados);
  }
  Serial.println();
  delay(3000);
}
