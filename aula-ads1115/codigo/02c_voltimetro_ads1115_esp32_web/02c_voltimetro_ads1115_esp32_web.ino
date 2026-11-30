/*
  02c - Voltimetro ADS1115 no ESP32 com mostrador no celular
  Placa: ESP32 Dev Module (DevKit V1, 30 pinos)     Biblioteca: "Adafruit ADS1X15" (instala junto a Adafruit BusIO)
  Arquivos extras na mesma pasta: monitor_wifi.h, pagina_web.h

  A mesma montagem e as mesmas contas do sketch 02b. O ESP32 cria a rede Wi-Fi "Voltimetro-ADS" e mostra as
  tensoes numa pagina, com o grafico do canal A0 (gire o potenciometro e veja a curva).

  Ligacoes (ADS1115 alimentado em 3,3 V):
    VDD -> 3V3   GND -> GND   SCL -> GPIO 22   SDA -> GPIO 21   ADDR -> GND (endereco 0x48)
    A0 <- cursor do potenciometro (e GPIO 34)   A1 <- ponta direta (0 a 3,3 V)
    A2 <- ponta com divisor 10 k / 2 k (ate 18 V)   A3 -> GND

  A pagina mostra uma casa decimal; por isso os valores vao em MILIVOLTS (2503.1 mV = 2,5031 V).
  Celular: rede "Voltimetro-ADS" (senha 12345678) -> http://192.168.4.1      Monitor Serial a 115200 baud.
*/
#include <Adafruit_ADS1X15.h>
#include "monitor_wifi.h"

const uint8_t PINO_SDA = 21, PINO_SCL = 22;
const float FATOR_A2 = 6.0;               // divisor da ponta de prova: (10 k + 2 k) / 2 k
const uint8_t PINO_INTERNO = 34;
const uint8_t N_MEDIA = 4;
const float LIMITE_ENTRADA = 3.3;         // acima disto a entrada esta no limite do ADS1115 em 3,3 V

const adsGain_t GANHOS[] = {GAIN_TWOTHIRDS, GAIN_ONE, GAIN_TWO, GAIN_FOUR, GAIN_EIGHT, GAIN_SIXTEEN};
const float FUNDOS[]     = {6.144,          4.096,    2.048,    1.024,     0.512,      0.256};

Adafruit_ADS1115 ads;
bool adsPresente = false;
unsigned long ultimaLeitura = 0;

float lerVolts(uint8_t canal) {           // escala automatica: veja o sketch 02b
  ads.setGain(GANHOS[0]);
  float v = ads.computeVolts(ads.readADC_SingleEnded(canal));
  uint8_t f = 0;
  while (f < 5 && fabs(v) < 0.8 * FUNDOS[f + 1]) f++;
  ads.setGain(GANHOS[f]);
  long soma = 0;
  for (uint8_t i = 0; i < N_MEDIA; i++) soma += ads.readADC_SingleEnded(canal);
  return ads.computeVolts((int16_t)(soma / N_MEDIA));
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Wire.begin(PINO_SDA, PINO_SCL);
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);
  adsPresente = ads.begin(0x48, &Wire);
  Serial.println(adsPresente ? "ADS1115 em 0x48: ok" : "ERRO: ADS1115 nao responde em 0x48 - confira SDA/SCL/VDD/GND");
  monitorIniciar("Voltimetro-ADS");
}

void loop() {
  monitorAtender();                       // atende o celular sem parar
  if (millis() - ultimaLeitura < 1000) return;
  ultimaLeitura = millis();
  if (!adsPresente) {
    monitorPublicar(jsonMonitor("Voltimetro ADS1115", item("Falha", 1, ""), true, "ADS1115 nao responde"));
    return;
  }
  float v[4];
  for (uint8_t c = 0; c < 4; c++) { v[c] = lerVolts(c); monitorAtender(); }
  float vEsp = analogReadMilliVolts(PINO_INTERNO) / 1000.0;
  bool alerta = v[0] > LIMITE_ENTRADA || v[1] > LIMITE_ENTRADA || v[2] > LIMITE_ENTRADA;

  Serial.printf("A0 %.4f V | A1 %.4f V | A2 %.3f V | A3 %.4f V || ESP32 GPIO34 %.3f V\n", v[0], v[1], v[2] * FATOR_A2, v[3], vEsp);
  monitorPublicar(jsonMonitor("Voltimetro ADS1115",
    item("A0 (potenciometro)", v[0] * 1000, "mV") + "," + item("A1 (direto)", v[1] * 1000, "mV") + "," +
    item("A2 (divisor x6)", v[2] * FATOR_A2 * 1000, "mV") + "," + item("A3 (GND)", v[3] * 1000, "mV") + "," +
    item("GPIO 34 (ADC do ESP32)", vEsp * 1000, "mV") + "," + item("Diferenca", (vEsp - v[0]) * 1000, "mV"),
    alerta, "entrada no limite de 3,3 V: desligue a ponta de prova"));
}
