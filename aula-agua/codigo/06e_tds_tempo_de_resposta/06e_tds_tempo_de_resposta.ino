/*
  06e - Quanto tempo o TDS Meter V1.0 leva para responder depois de ligado
  Placa: DOIT ESP32 DEVKIT V1 (30 pinos)        Bibliotecas: nenhuma

  Para que serve: nos sketches 06b, 06c e 06d o sensor de condutividade fica desligado e so e
  ligado na hora da leitura, pelo GPIO 32, para nao atrapalhar a sonda de pH que esta na mesma
  agua. Este sketch mede se a espera usada neles (0,8 s) basta: liga o sensor, anota a tensao
  da saida A por 3 s, desliga e continua anotando por mais 1 s.

  A saida do sensor traz junto o zumbido da rede eletrica (60 Hz), captado pela agua. Por isso
  cada anotacao e a MEDIA de 50 ms, que sao 3 ciclos inteiros da rede: o zumbido se cancela.

  Ligacoes (as mesmas do sketch 06b, sem o DS18B20):
    TDS Meter   -  -> GND      +  -> GPIO 32      A -> GPIO 34
  So a SONDA vai na agua. Deixe a sonda parada num copo durante a medida.

  Como usar: grave, abra o Monitor Serial em 115200 e copie as linhas que comecam com "D,".
  Cada linha e:  D,<numero do ciclo>,<ms desde que ligou, no fim da janela>,<media em mV>,<menor>,<maior>
  Um ciclo novo comeca a cada 8 s. A linha "R," resume cada ciclo.

  O conversor do ESP32 nao le abaixo de uns 142 mV: com o sensor desligado a linha
  "[06e] sensor desligado" mostra 142 mV. Se mostrar mais de 160 mV, o + do sensor nao esta no
  GPIO 32 (provavelmente ficou no 3V3): o programa nao consegue desligar o sensor.
*/

const int PINO_TDS = 34;                 // saida A do sensor (ADC1)
const int PINO_ALIMENTACAO_TDS = 32;     // pino + do sensor
const uint32_t TEMPO_LIGADO_MS = 3000;   // quanto tempo o sensor fica ligado em cada ciclo
const uint32_t TEMPO_DEPOIS_MS = 1000;   // quanto tempo continua anotando depois de desligar
const uint32_t JANELA_MS = 50;           // cada anotacao: media de 50 ms (3 ciclos de 60 Hz)
const uint32_t PAUSA_ENTRE_CICLOS_MS = 4000;

uint32_t ciclo = 0;
int menorMv, maiorMv;                    // da ultima janela medida

// Media da tensao de agora ate o instante "fim" (em millis), uma leitura a cada 0,5 ms.
double mediaAte(uint32_t fim) {
  long soma = 0;
  int n = 0;
  menorMv = 9999; maiorMv = 0;
  do {
    int mv = analogReadMilliVolts(PINO_TDS);
    soma += mv; n++;
    if (mv < menorMv) menorMv = mv;
    if (mv > maiorMv) maiorMv = mv;
    delayMicroseconds(400);
  } while ((int32_t)(millis() - fim) < 0);
  return soma / double(n);
}

void setup() {
  Serial.begin(115200);
  analogSetPinAttenuation(PINO_TDS, ADC_11db);
  pinMode(PINO_ALIMENTACAO_TDS, OUTPUT);
  digitalWrite(PINO_ALIMENTACAO_TDS, LOW);
  delay(1500);
  Serial.println();
  Serial.println("[06e] tempo de resposta do TDS Meter: D,ciclo,ms,media_mV,menor_mV,maior_mV");
}

void loop() {
  ciclo++;
  double desligado = mediaAte(millis() + 300);
  Serial.printf("[06e] sensor desligado: %.0f mV%s\n", desligado,
                desligado > 160 ? "  <- o + do sensor nao esta no GPIO 32?" : "");

  // Liga e anota a subida.
  uint32_t inicio = millis();
  digitalWrite(PINO_ALIMENTACAO_TDS, HIGH);
  double aos800 = NAN, estavel = 0;
  int janelasEstaveis = 0;
  for (uint32_t t = JANELA_MS; t <= TEMPO_LIGADO_MS; t += JANELA_MS) {
    double mv = mediaAte(inicio + t);
    Serial.printf("D,%lu,%lu,%.1f,%d,%d\n", (unsigned long)ciclo, (unsigned long)t, mv, menorMv, maiorMv);
    if (t == 800) aos800 = mv;
    if (t > TEMPO_LIGADO_MS - 500) { estavel += mv; janelasEstaveis++; }   // o ultimo meio segundo
  }
  estavel /= janelasEstaveis;

  // Desliga e anota a descida (tempos acima de TEMPO_LIGADO_MS).
  digitalWrite(PINO_ALIMENTACAO_TDS, LOW);
  for (uint32_t t = TEMPO_LIGADO_MS + JANELA_MS; t <= TEMPO_LIGADO_MS + TEMPO_DEPOIS_MS; t += JANELA_MS) {
    double mv = mediaAte(inicio + t);
    Serial.printf("D,%lu,%lu,%.1f,%d,%d\n", (unsigned long)ciclo, (unsigned long)t, mv, menorMv, maiorMv);
  }
  Serial.printf("R,%lu,desligado=%.0f,aos800ms=%.0f,estavel=%.0f\n",
                (unsigned long)ciclo, desligado, aos800, estavel);
  delay(PAUSA_ENTRE_CICLOS_MS);
}
