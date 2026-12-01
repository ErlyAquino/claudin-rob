/*
  01d - pH na REDE DE TELEMETRIA DO ESPACO CRIA: pH-4502C no ESP32, SEM o ADS1115
  Placa: DOIT ESP32 DEVKIT V1 (30 pinos)
  Bibliotecas: CriaTelemetria (telemetria-cria/firmware/biblioteca-cria) e PubSubClient

  Para que serve: deixar o pH medindo por horas pelo conversor A/D do proprio ESP32 e depois
  comparar com a mesma sonda lida pelo ADS1115 (sketch 01c e no horta/no1). A cada 10 s publica
  no broker da escola (telemetria-cria/mqtt/catalogo-topicos.md, projeto "teste"):
     cria/<projeto>/<no>/ph        pH    pela reta de referencia abaixo, ou pela calibracao (c7 e c4)
     cria/<projeto>/<no>/tensao    V     tensao REAL do Po (divisor desfeito): pH 7 = ~2,5 V
     cria/<projeto>/<no>/ruido     mV    espalhamento das amostras de uma leitura, referido ao Po
  A tensao e o ruido sao os que mostram a diferenca entre o conversor do ESP32 (12 bits,
  ruidoso, nao linear) e o ADS1115 (16 bits).
  O servidor grava no banco e o painel mostra o no sozinho, sem mudar nada no servidor.

  Ligacoes (as mesmas do sketch 01b):
    pH-4502C   V+ -> VIN (5 V)   G -> GND   Po -> 1 k -> GPIO 34 -> 2 k -> GND   (DIVISOR!)
    O Po vai de 0 a 5 V; o divisor 1k/2k entrega 0 a 3,33 V ao ESP32 (maximo do pino: 3,6 V).

  Calibracao, pelo Monitor Serial (115200), igual a dos sketches 01b e 01c:
    c7 (ou c6.86)          sonda no tampao perto de 7: grava o V7. Sempre este primeiro.
    c4, c10 (ou c9.18 ...) sonda no tampao acido ou basico: grava a inclinacao.
    r                      apaga a calibracao: volta a valer a reta de referencia.
  Sem calibracao gravada vale a reta de referencia: a da folha de dados com o pH 7 corrigido em
  +0,3 pH, porque nas medidas de conferencia desta sonda a reta da folha leu 0,3 pH abaixo.
  A calibracao fica no mesmo lugar da memoria do sketch 01b ("ph"): se a placa ja foi calibrada
  com o 01b, e com este divisor, ela continua valendo aqui.

  ANTES DE COMPILAR:
   1. Copie credenciais.exemplo.h (nesta pasta) para credenciais.h e preencha: Wi-Fi da rede,
      IP do servidor, MQTT_USUARIO igual ao PROJETO abaixo e a senha desse projeto.
      O credenciais.h nunca vai para o git.
   2. Escolha um NO livre (veja o painel). Dois nos com o mesmo nome se derrubam no broker.
*/
#include <CriaTelemetria.h>
#include <Preferences.h>

#if __has_include("credenciais.h")
#include "credenciais.h"
#else
#error "Falta o credenciais.h: copie credenciais.exemplo.h com esse nome e preencha."
#endif

// ----------------------------------------------------------------- ajustes
const char* PROJETO = "teste";    // "teste" = oficinas e ensaios de bancada
const char* NO = "no12";          // troque por um numero livre no painel

// 1: o no inventa leituras, sem sensor ligado, para testar a rede e o painel. Volte para 0.
#define SIMULAR_SENSORES 0

const int PINO_PH = 34;                        // ADC1 (o ADC2 para de funcionar com o Wi-Fi ligado)
const float FATOR_DIVISOR = 1.5;               // (1 k + 2 k) / 2 k: do pino para o Po
const uint32_t INTERVALO_MS = 10000;           // uma publicacao a cada 10 s
// Cada leitura: N_AMOSTRAS a cada 5 ms (150 ms = 9 ciclos da rede de 60 Hz); ordena, descarta as
// DESCARTE mais altas e as DESCARTE mais baixas e tira a media do resto.
const int N_AMOSTRAS = 30, DESCARTE = 5;
// Reta de referencia, no PINO. Folha de dados: 2/3 de 2,5 V e de -0,177 V/pH (por causa do
// divisor), ou seja, V7 = 1,667 V. Nas medidas de conferencia ela leu 0,3 pH ABAIXO em todos os
// pontos; para somar 0,3 pH, o V7 sobe 0,3 x 0,118 V: 1,667 + 0,035 = 1,702 V.
const float CORRECAO_PH = 0.3;
const float INCL_PADRAO = -0.118;
const float V7_PADRAO = 1.667 - CORRECAO_PH * INCL_PADRAO;
// ----------------------------------------------------------------------

CriaNo no(PROJETO, NO);
Preferences prefs;
float V7 = V7_PADRAO, INCLINACAO = INCL_PADRAO;   // em volts no pino, como no sketch 01b
bool calibrado = false;
float espalhamento = 0;                        // V no pino, da ultima leitura

// ----------------------------------------------------------------- leitura
// Tensao no pino, em volts, ja com a calibracao de fabrica do ADC do ESP32.
float lerTensao() {
#if SIMULAR_SENSORES
  espalhamento = 0.004 + random(0, 30) / 10000.0;
  return 1.70 + random(-30, 31) / 10000.0;
#else
  int v[N_AMOSTRAS];
  for (int i = 0; i < N_AMOSTRAS; i++) { v[i] = analogReadMilliVolts(PINO_PH); delay(5); }
  for (int i = 0; i < N_AMOSTRAS - 1; i++)     // ordena (bolha: 30 numeros, rapido o bastante)
    for (int j = 0; j < N_AMOSTRAS - 1 - i; j++)
      if (v[j] > v[j + 1]) { int t = v[j]; v[j] = v[j + 1]; v[j + 1] = t; }
  long soma = 0;
  for (int i = DESCARTE; i < N_AMOSTRAS - DESCARTE; i++) soma += v[i];
  espalhamento = (v[N_AMOSTRAS - 1 - DESCARTE] - v[DESCARTE]) / 1000.0;
  return (soma / float(N_AMOSTRAS - 2 * DESCARTE)) / 1000.0;
#endif
}
float lerTensaoCalibracao() {                  // 10 leituras seguidas (~1,5 s) para gravar um ponto
  float soma = 0;
  for (int i = 0; i < 10; i++) soma += lerTensao();
  return soma / 10;
}
float tensaoParaPH(float v) { return 7.0 + (v - V7) / INCLINACAO; }

// ----------------------------------------------------------------- calibracao
void salvar() {
  prefs.begin("ph", false); prefs.putFloat("v7", V7); prefs.putFloat("incl", INCLINACAO); prefs.end();
  calibrado = true;
}
void carregar() {
  prefs.begin("ph", true);
  calibrado = prefs.isKey("v7");
  V7 = prefs.getFloat("v7", V7_PADRAO); INCLINACAO = prefs.getFloat("incl", INCL_PADRAO);
  prefs.end();
}
void apagar() {
  prefs.begin("ph", false); prefs.clear(); prefs.end();
  V7 = V7_PADRAO; INCLINACAO = INCL_PADRAO; calibrado = false;
}

void atenderSerial() {
  if (!Serial.available()) return;
  String cmd = Serial.readStringUntil('\n'); cmd.trim(); cmd.replace(',', '.');
  if (cmd == "r") { apagar(); Serial.println("[ph] calibracao apagada: volta a valer a reta de referencia."); return; }
  if (!cmd.startsWith("c") || cmd.length() < 2) return;
  float phTampao = cmd.substring(1).toFloat();
  if (phTampao < 1 || phTampao > 13) { Serial.println("[ph] valor de tampao invalido (use c7, c4, c9.18 ...)"); return; }
  Serial.printf("[ph] lendo o tampao pH %.2f por ~2 s, nao mexa na sonda...\n", phTampao);
  float v = lerTensaoCalibracao();
  if (fabs(phTampao - 7.0) <= 0.5) {           // ponto neutro: acerta o V7 mantendo a inclinacao
    V7 = v - INCLINACAO * (phTampao - 7.0); salvar();
    Serial.printf("[ph] V7 gravado: %.3f V no pino (Po = %.3f V)\n", V7, V7 * FATOR_DIVISOR);
  } else {                                     // ponto acido ou basico: inclinacao a partir do V7
    INCLINACAO = (v - V7) / (phTampao - 7.0); salvar();
    Serial.printf("[ph] inclinacao: %.4f V/pH no pino (%.0f %% da teorica)\n", INCLINACAO, 100.0 * INCLINACAO / INCL_PADRAO);
  }
}

// ----------------------------------------------------------------- programa
void setup() {
  Serial.begin(115200);
  Serial.setTimeout(50);                       // comandos chegam inteiros; sem isto readStringUntil espera 1 s
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);              // ate ~3,1 V; confiavel entre 0,15 e 2,45 V
  carregar();
#if SIMULAR_SENSORES
  Serial.println("[ph] ATENCAO: SIMULAR_SENSORES esta ligado; as leituras sao inventadas.");
#endif
  if (calibrado) Serial.printf("[ph] calibrado: V7 = %.3f V   inclinacao = %.4f V/pH (no pino)\n", V7, INCLINACAO);
  else Serial.printf("[ph] reta de referencia (folha de dados %+.1f pH): V7 = %.3f V   inclinacao = %.4f V/pH (no pino)\n", CORRECAO_PH, V7, INCLINACAO);

  no.mostrarPublicacoes(true);                 // mostra no Monitor Serial cada leitura publicada
  no.iniciar(WIFI_SSID, WIFI_SENHA, MQTT_HOST, MQTT_PORTA, MQTT_USUARIO, MQTT_SENHA);
}

void loop() {
  atenderSerial();                             // c7, c4, c<pH do tampao>, r
  no.manter();                                 // Wi-Fi, broker, hora certa e fila
  if (!no.aCada(INTERVALO_MS)) return;         // a cada 10 s, e so depois de acertar a hora

  float v = lerTensao();
  // Abaixo de 0,15 V ou acima de 2,45 V o ADC do ESP32 nao e confiavel: fio solto ou Po saturado.
  if (v < 0.15 || v > 2.45) {
    Serial.printf("[ph] tensao de %.3f V no pino, fora da faixa do ADC: confira o divisor e o Po.\n", v);
    return;                                    // leitura com falha nao e publicada
  }
  no.publicar("tensao", v * FATOR_DIVISOR, "V");
  no.publicar("ruido", espalhamento * FATOR_DIVISOR * 1000.0, "mV");
  float ph = tensaoParaPH(v);
  if (ph < 0 || ph > 14) { Serial.printf("[ph] pH %.2f fora de 0 a 14: refaca a calibracao.\n", ph); return; }
  no.publicar("ph", ph, "pH");
}
