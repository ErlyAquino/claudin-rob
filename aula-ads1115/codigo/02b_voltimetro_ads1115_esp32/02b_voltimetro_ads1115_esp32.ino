/*
  02b - Voltimetro de 4 canais com o ADS1115 no ESP32
  Placa: ESP32 Dev Module (DevKit V1, 30 pinos)     Biblioteca: "Adafruit ADS1X15" (instala junto a Adafruit BusIO)

  O mesmo voltimetro do sketch 02, trocando o Uno pelo ESP32. Mudam a alimentacao e os pinos do I2C;
  as contas sao as mesmas.

  Ligacoes (ADS1115 alimentado em 3,3 V -> I2C ja no nivel do ESP32, sem conversor de nivel):
    VDD -> 3V3   GND -> GND   SCL -> GPIO 22   SDA -> GPIO 21   ADDR -> GND (endereco 0x48)
    A0 do ADS <- cursor do potenciometro de 10 k (extremos no 3V3 e no GND). O MESMO cursor vai ao GPIO 34,
                 para comparar com o conversor interno de 12 bits do ESP32.
    A1 do ADS <- ponta de prova direta: de 0 a 3,3 V (ex.: + de duas pilhas AA; o - das pilhas no GND)
    A2 do ADS <- ponta de prova com divisor: tensao -> 10 k -> A2 -> 2 k -> GND. Mede ate 18 V (ex.: bateria 9 V)
    A3 do ADS -> GND (entrada sem uso nao fica solta)

  LIMITES: so tensao continua e positiva em relacao ao GND. Nas entradas do ADS1115, no maximo VDD + 0,3 V = 3,6 V.
           NUNCA ligue o VDD do modulo no VIN (5 V) com o I2C direto no ESP32. NUNCA ligue na tomada.

  Monitor Serial a 115200 baud. Comando: d (liga/desliga o detalhe: codigo e faixa de cada canal).
*/
#include <Adafruit_ADS1X15.h>

const uint8_t PINO_SDA = 21, PINO_SCL = 22;
const float FATOR_A2 = 6.0;               // divisor da ponta de prova: (10 k + 2 k) / 2 k
const uint8_t PINO_INTERNO = 34;          // ADC1 do ESP32, no mesmo ponto do A0 do ADS
const uint8_t N_MEDIA = 4;

// As seis faixas do amplificador de ganho programavel (PGA): fundo de escala em volts.
const adsGain_t GANHOS[] = {GAIN_TWOTHIRDS, GAIN_ONE, GAIN_TWO, GAIN_FOUR, GAIN_EIGHT, GAIN_SIXTEEN};
const float FUNDOS[]     = {6.144,          4.096,    2.048,    1.024,     0.512,      0.256};

Adafruit_ADS1115 ads;
bool detalhe = false;
int16_t ultimoCodigo[4];
uint8_t ultimaFaixa[4];

// Escala automatica, como num multimetro: uma leitura na faixa mais larga, para saber a ordem de grandeza;
// depois a media de N_MEDIA leituras na menor faixa em que a tensao cabe com folga (80 % do fundo).
float lerVolts(uint8_t canal) {
  ads.setGain(GANHOS[0]);
  float v = ads.computeVolts(ads.readADC_SingleEnded(canal));
  uint8_t f = 0;
  while (f < 5 && fabs(v) < 0.8 * FUNDOS[f + 1]) f++;
  ads.setGain(GANHOS[f]);
  long soma = 0;
  for (uint8_t i = 0; i < N_MEDIA; i++) soma += ads.readADC_SingleEnded(canal);
  ultimoCodigo[canal] = soma / N_MEDIA;
  ultimaFaixa[canal] = f;
  return ads.computeVolts(ultimoCodigo[canal]);
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Wire.begin(PINO_SDA, PINO_SCL);
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);         // conversor interno: ate ~3,1 V; confiavel entre 0,15 e 2,45 V
  if (!ads.begin(0x48, &Wire)) {
    Serial.println("ERRO: ADS1115 nao responde em 0x48. Rode o sketch 01b (scanner) e confira SDA/SCL/VDD/GND.");
    while (true) delay(1000);
  }
  Serial.println("Voltimetro ADS1115 (16 bits) - A0: potenciometro  A1: direto  A2: divisor x6  A3: GND");
  Serial.println("Comando: d = detalhe (codigo e faixa de cada canal)");
}

void loop() {
  if (Serial.available()) { if (Serial.read() == 'd') detalhe = !detalhe; }

  float v[4];
  for (uint8_t c = 0; c < 4; c++) v[c] = lerVolts(c);
  float vEsp = analogReadMilliVolts(PINO_INTERNO) / 1000.0;   // ja com a calibracao de fabrica do ADC

  Serial.printf("A0 %.4f V | A1 %.4f V | A2 %.3f V | A3 %.4f V || ESP32 GPIO34 %.3f V (dif. %+.1f mV)\n",
                v[0], v[1], v[2] * FATOR_A2, v[3], vEsp, (vEsp - v[0]) * 1000.0);

  if (detalhe) {
    for (uint8_t c = 0; c < 4; c++) {
      float fundo = FUNDOS[ultimaFaixa[c]];
      Serial.printf("   A%u: codigo %6d  faixa +-%.3f V  degrau %.4f mV  -> %.4f V no pino\n",
                    c, ultimoCodigo[c], fundo, fundo / 32768.0 * 1000.0, v[c]);
    }
  }
  delay(1000);
}
