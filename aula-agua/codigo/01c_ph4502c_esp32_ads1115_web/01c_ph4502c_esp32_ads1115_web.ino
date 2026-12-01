/*
  01c - pH-4502C no ESP32 lido pelo ADS1115 (conversor A/D de 16 bits, I2C) + monitor Wi-Fi
  Placa: ESP32 Dev Module     Biblioteca: "Adafruit ADS1X15" (instala junto a Adafruit BusIO)
  Arquivos extras: monitor_wifi.h, pagina_web.h

  Por que um A/D externo? O ADC interno do ESP32 tem 12 bits, e nao linear, so e confiavel entre ~0,15 e 2,45 V
  e sofre com o ruido do Wi-Fi. O ADS1115 tem 16 bits (65 536 niveis, 15 bits + sinal), e linear, tem um
  amplificador de ganho programavel (PGA) e conversa por I2C: a leitura chega como NUMERO, nao como tensao
  sujeita a ruido no fio. E o conversor que os nos da Rede de Telemetria do Espaco CRIA usam para o pH e a
  condutividade (no horta/no1).

  Ligacoes (ADS1115 alimentado em 3,3 V, como o ESP32 -> I2C ja no nivel certo, sem conversor de nivel):
    ADS1115   VDD -> 3V3   GND -> GND   SCL -> GPIO 22   SDA -> GPIO 21   ADDR -> GND (endereco 0x48)
    pH-4502C  V+ -> VIN (5 V)   G -> GND   Po -> 1 k -> A0 do ADS1115 -> 2 k -> GND  (divisor: as entradas do
              ADS1115 nao podem passar de VDD + 0,3 V = 3,6 V; o Po vai ate 5 V)
  O sketch desfaz o divisor (x 1,5) e mostra a tensao REAL do Po: pH 7 = ~2,5 V, igual ao Uno.
  (No no horta/no1 da telemetria o ADS1115 e alimentado em 5 V, le o Po direto, e um conversor de nivel
   logico protege o I2C do ESP32 - veja o guia.)
  Comandos (Serial 115200): c7, c4, c10 ou o pH exato do tampao (c6.86, c9.86 ...), r.   Celular: rede "Agua-pH-ADS" -> http://192.168.4.1
*/
#include <Adafruit_ADS1X15.h>
#include <Preferences.h>
#include "monitor_wifi.h"

const uint8_t CANAL_PH = 3;               // entrada do ADS1115 ligada ao divisor do Po (0 = A0 ... 3 = A3)
const float FATOR_DIVISOR = 1.5;          // (1 k + 2 k) / 2 k
const float V7_PADRAO = 2.50, INCL_PADRAO = -0.177;
const float PH_MIN_OK = 6.5, PH_MAX_OK = 8.5;
float V7 = V7_PADRAO, INCLINACAO = INCL_PADRAO;
Adafruit_ADS1115 ads;
bool adsPresente = false;
Preferences prefs;
unsigned long ultimaLeitura = 0;

// Leitura em duas etapas contra o ruido:
//  1) rajada de N_RAJADA conversoes a 128 SPS (~160 ms = ~10 ciclos da rede de 60 Hz); ordena e descarta as
//     DESCARTE mais altas e as DESCARTE mais baixas (picos do Wi-Fi e da rede eletrica) e tira a media do resto;
//  2) media movel exponencial entre as leituras de 1 s (ALFA): o eletrodo de pH e lento (segundos), entao
//     filtrar no tempo nao esconde nada real e tira a "dança" do ultimo digito.
// O espalhamento (max - min das amostras aproveitadas) vai para o Serial: se passar de ~5 mV o problema e
// de montagem (terra, fonte, outro sensor na mesma agua), nao de codigo.
const int N_RAJADA = 20, DESCARTE = 4;
const float ALFA = 0.25;                  // 0,25 = ~4 s para acompanhar uma mudanca
float vFiltrada = NAN, espalhamento = 0;

float lerTensao() {                       // tensao REAL do Po (divisor desfeito); NAN se o ADS1115 nao responder
  if (!adsPresente) return NAN;
  int16_t a[N_RAJADA];
  for (int i = 0; i < N_RAJADA; i++) {
    ads.startADCReading(MUX_BY_CHANNEL[CANAL_PH], false);
    unsigned long t0 = millis();
    while (!ads.conversionComplete()) { if (millis() - t0 > 25) return NAN; delay(1); }   // fio solto nao trava o loop
    a[i] = ads.getLastConversionResults();
  }
  for (int i = 0; i < N_RAJADA - 1; i++)  // ordena (bolha: 20 numeros, rapido o bastante)
    for (int j = 0; j < N_RAJADA - 1 - i; j++)
      if (a[j] > a[j + 1]) { int16_t t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; }
  long soma = 0;
  for (int i = DESCARTE; i < N_RAJADA - DESCARTE; i++) soma += a[i];
  const float VOLTS_POR_NIVEL = ads.computeVolts(1000) / 1000.0;     // 0,125 mV no ganho 1
  espalhamento = (a[N_RAJADA - 1 - DESCARTE] - a[DESCARTE]) * VOLTS_POR_NIVEL * FATOR_DIVISOR;
  return (float)soma / (N_RAJADA - 2 * DESCARTE) * VOLTS_POR_NIVEL * FATOR_DIVISOR;
}
float lerTensaoCalibracao() {             // 10 rajadas seguidas (~2 s) para gravar um ponto de calibracao
  float soma = 0;
  for (int i = 0; i < 10; i++) { float v = lerTensao(); if (isnan(v)) return NAN; soma += v; }
  return soma / 10;
}
float tensaoParaPH(float v) { return 7.0 + (v - V7) / INCLINACAO; }
void salvar()   { prefs.begin("phads", false); prefs.putFloat("v7", V7); prefs.putFloat("incl", INCLINACAO); prefs.end(); }
void carregar() { prefs.begin("phads", true);  V7 = prefs.getFloat("v7", V7); INCLINACAO = prefs.getFloat("incl", INCLINACAO); prefs.end(); }

void setup() {
  Serial.begin(115200);
  Serial.setTimeout(50);               // comandos chegam inteiros; sem isto readStringUntil espera 1 s
  Wire.begin(21, 22);
  adsPresente = ads.begin(0x48, &Wire);
  if (adsPresente) {
    ads.setGain(GAIN_ONE);                // +-4,096 V de fundo de escala: 1 LSB = 0,125 mV (o pino chega a 3,33 V)
    ads.setDataRate(RATE_ADS1115_128SPS);
    Serial.println("ADS1115 em 0x48: ok  (ganho 1: 0,125 mV por nivel)");
  } else Serial.println("ERRO: ADS1115 nao responde em 0x48 - confira SDA/SCL/VDD e o ADDR no GND");
  carregar();
  Serial.printf("V7 = %.3f V   inclinacao = %.4f V/pH   (c7, c4, c10, c<pH do tampao>, r)\n", V7, INCLINACAO);
  monitorIniciar("Agua-pH-ADS");
}

void loop() {
  monitorAtender();
  if (Serial.available()) {
    // c7, c4, c10 ou o valor do seu tampao: c6.86, c9.18, c9.86, c4.01 ...  Sempre um tampao perto de 7 primeiro.
    String cmd = Serial.readStringUntil('\n'); cmd.trim(); cmd.replace(',', '.');
    if (cmd == "r") { V7 = V7_PADRAO; INCLINACAO = INCL_PADRAO; salvar(); vFiltrada = NAN; Serial.println("padrao restaurado"); }
    else if (cmd.startsWith("c") && cmd.length() > 1) {
      float phTampao = cmd.substring(1).toFloat();
      Serial.printf("lendo o tampao pH %.2f por ~2 s, nao mexa na sonda...\n", phTampao);
      float v = lerTensaoCalibracao();
      if (isnan(v)) Serial.println("sem leitura do ADS1115");
      else if (phTampao < 1 || phTampao > 13) Serial.println("valor de tampao invalido (use c7, c4, c9.86 ...)");
      else if (fabs(phTampao - 7.0) <= 0.5) {           // ponto neutro: acerta o V7 mantendo a inclinacao
        V7 = v - INCLINACAO * (phTampao - 7.0); salvar(); vFiltrada = NAN;
        Serial.printf("V7 gravado: %.4f V (Po = %.4f V no tampao %.2f)\n", V7, v, phTampao);
      } else {                                          // ponto acido ou basico: calcula a inclinacao a partir do V7
        INCLINACAO = (v - V7) / (phTampao - 7.0); salvar(); vFiltrada = NAN;
        Serial.printf("inclinacao: %.4f V/pH (%.0f %% da teorica)\n", INCLINACAO, 100.0 * INCLINACAO / INCL_PADRAO);
      }
    }
  }
  if (millis() - ultimaLeitura < 1000) return;
  ultimaLeitura = millis();
  float v = lerTensao();
  if (isnan(v)) { monitorPublicar(jsonMonitor("pH (ADS1115)", item("Falha", 1, ""), true, "ADS1115 nao responde")); return; }
  vFiltrada = isnan(vFiltrada) ? v : vFiltrada + ALFA * (v - vFiltrada);
  float ph = tensaoParaPH(vFiltrada);
  bool alerta = ph < PH_MIN_OK || ph > PH_MAX_OK;
  Serial.printf("pH:%.2f V_Po:%.4f V bruto:%.4f V espalhamento:%.1f mV (%.2f pH)\n",
                ph, vFiltrada, v, espalhamento * 1000, fabs(espalhamento / INCLINACAO));
  monitorPublicar(jsonMonitor("pH-4502C pelo ADS1115",
    item("pH", ph, "") + "," + item("Tensao do Po", vFiltrada, "V") + "," + item("V7 (calib.)", V7, "V") + "," + item("Inclinacao", INCLINACAO * 1000, "mV/pH"),
    alerta, "pH fora da faixa 6,5-8,5"));
}
