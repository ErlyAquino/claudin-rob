/*
  01 - Scanner I2C no Arduino Uno: o ADS1115 esta vivo?
  Placa: Arduino Uno     Biblioteca: nenhuma (a Wire vem com o core)

  O modulo ADS1115 nao tem LED. O jeito de saber se ele esta ligado certo e perguntar, pelo barramento I2C,
  "tem alguem no endereco tal?". Este programa pergunta a todos os enderecos e lista quem respondeu.

  Ligacoes (ADS1115 alimentado em 5 V, como o Uno):
    VDD -> 5V   GND -> GND   SCL -> A5   SDA -> A4   ADDR -> GND (endereco 0x48)
  Monitor Serial a 115200 baud.
*/
#include <Wire.h>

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
  Wire.begin();                          // no Uno: SDA = A4, SCL = A5
  Wire.setWireTimeout(25000, true);      // 25 ms: uma linha presa em nivel baixo nao trava a busca
  Serial.println(F("Scanner I2C - SDA no A4, SCL no A5"));
}

void loop() {
  uint8_t achados = 0;
  for (uint8_t e = 0x08; e <= 0x77; e++) {
    Wire.beginTransmission(e);
    if (Wire.endTransmission() == 0) {   // 0 = o modulo respondeu (ACK)
      Serial.print(F("  0x")); Serial.print(e, HEX); Serial.print(F("  ")); Serial.println(nomeDoEndereco(e));
      achados++;
    }
  }
  if (achados == 0) {
    Serial.println(F("  Nenhum modulo respondeu. Confira: VDD no 5V, GND no GND, SDA no A4, SCL no A5,"));
    Serial.println(F("  e se a barra de pinos do modulo esta SOLDADA (so encaixada nao faz contato)."));
  } else {
    Serial.print(F("  ")); Serial.print(achados); Serial.println(F(" modulo(s) no barramento."));
  }
  Serial.println();
  delay(3000);
}
