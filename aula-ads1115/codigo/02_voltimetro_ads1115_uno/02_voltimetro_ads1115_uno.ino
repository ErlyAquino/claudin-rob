/*
  02 - Voltimetro de 4 canais com o ADS1115 no Arduino Uno
  Placa: Arduino Uno     Biblioteca: "Adafruit ADS1X15" (instala junto a Adafruit BusIO)

  O ADS1115 e um conversor analogico-digital (A/D) de 16 bits que conversa por I2C. Ele mede a tensao de cada
  entrada comparando-a com uma referencia interna e devolve um NUMERO (codigo). O sketch transforma o codigo
  em volts:   tensao = codigo x (fundo de escala / 32768).

  Ligacoes (ADS1115 alimentado em 5 V):
    VDD -> 5V   GND -> GND   SCL -> A5   SDA -> A4   ADDR -> GND (endereco 0x48)
    A0 do ADS <- cursor do potenciometro de 10 k (extremos no 5V e no GND). O MESMO cursor vai ao A0 do Uno,
                 para comparar com o conversor interno de 10 bits.
    A1 do ADS <- ponta de prova direta: de 0 a 5 V (ex.: + de duas pilhas AA; o - das pilhas no GND)
    A2 do ADS <- ponta de prova com divisor: tensao -> 10 k -> A2 -> 2 k -> GND. Mede ate 25 V (ex.: bateria 9 V)
    A3 do ADS -> GND (entrada sem uso nao fica solta: solta, ela mostra um valor qualquer)

  LIMITES: so tensao continua e positiva em relacao ao GND. Nas entradas do ADS1115, no maximo VDD + 0,3 V.
           NUNCA ligue na tomada nem em nada ligado a ela sem isolamento.

  Monitor Serial a 115200 baud. Comando: d (liga/desliga o detalhe: codigo e faixa de cada canal).
*/
#include <Adafruit_ADS1X15.h>

const float FATOR_A2 = 6.0;               // divisor da ponta de prova: (10 k + 2 k) / 2 k
const uint8_t PINO_INTERNO = A0;          // o conversor do proprio Uno, no mesmo ponto do A0 do ADS
const float VREF_UNO = 5.0;               // o Uno SUPOE que a alimentacao e 5,00 V (a USB varia de 4,75 a 5,25 V)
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
  if (!ads.begin(0x48)) {
    Serial.println(F("ERRO: ADS1115 nao responde em 0x48. Rode o sketch 01 (scanner) e confira SDA/SCL/VDD/GND."));
    while (true) delay(1000);
  }
  Serial.println(F("Voltimetro ADS1115 (16 bits) - A0: potenciometro  A1: direto  A2: divisor x6  A3: GND"));
  Serial.println(F("Comando: d = detalhe (codigo e faixa de cada canal)"));
}

void loop() {
  if (Serial.available()) { if (Serial.read() == 'd') detalhe = !detalhe; }

  float v[4];
  for (uint8_t c = 0; c < 4; c++) v[c] = lerVolts(c);
  int bruto = analogRead(PINO_INTERNO);                 // 0..1023 (10 bits)
  float vUno = bruto * VREF_UNO / 1023.0;

  Serial.print(F("A0 "));    Serial.print(v[0], 4);
  Serial.print(F(" V | A1 ")); Serial.print(v[1], 4);
  Serial.print(F(" V | A2 ")); Serial.print(v[2] * FATOR_A2, 3);
  Serial.print(F(" V | A3 ")); Serial.print(v[3], 4);
  Serial.print(F(" V || Uno A0 ")); Serial.print(vUno, 3);
  Serial.print(F(" V (dif. ")); Serial.print((vUno - v[0]) * 1000.0, 1); Serial.println(F(" mV)"));

  if (detalhe) {
    for (uint8_t c = 0; c < 4; c++) {
      float fundo = FUNDOS[ultimaFaixa[c]];
      Serial.print(F("   A")); Serial.print(c);
      Serial.print(F(": codigo ")); Serial.print(ultimoCodigo[c]);
      Serial.print(F("  faixa +-")); Serial.print(fundo, 3);
      Serial.print(F(" V  degrau ")); Serial.print(fundo / 32768.0 * 1000.0, 4);
      Serial.print(F(" mV  -> ")); Serial.print(v[c], 4); Serial.println(F(" V no pino"));
    }
    Serial.print(F("   Uno A0: codigo ")); Serial.print(bruto); Serial.println(F(" de 1023  degrau 4,89 mV"));
  }
  delay(1000);
}
