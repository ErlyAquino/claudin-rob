/*
  06d - Condutividade na REDE DE TELEMETRIA DO ESPACO CRIA: SO o TDS Meter V1.0 no ESP32
  Placa: DOIT ESP32 DEVKIT V1 (30 pinos)
  Bibliotecas: CriaTelemetria (telemetria-cria/firmware/biblioteca-cria) e PubSubClient

  E o sketch 06c sem o DS18B20: so o sensor de condutividade. A cada 13 s publica no broker da
  escola (telemetria-cria/mqtt/catalogo-topicos.md, projeto "teste"):
     cria/<projeto>/<no>/tds-ligado      ms      aviso: "vou ligar o sensor por este tempo"
     cria/<projeto>/<no>/condutividade   uS/cm   curva do fabricante + reta de calibracao, supondo 25 C
     cria/<projeto>/<no>/tds             ppm     solidos dissolvidos: condutividade x FATOR_TDS
     cria/<projeto>/<no>/tensao          V       saida A do sensor, antes de qualquer conta
  A tensao sai sempre, mesmo quando a condutividade fica fora da faixa: e ela que mostra se a
  sonda esta no ar (perto de 0 V) ou se o modulo saturou (perto de 2,3 V).
  O ppm nao e medido: e a condutividade convertida pelo fator 0,5, a escala dos medidores de
  TDS "de NaCl" (250 uS/cm = 125 ppm). Para agua mineral ou solucao nutritiva, o residuo real
  costuma pedir um fator entre 0,5 e 0,7.
  O servidor grava no banco e o painel mostra o no sozinho, sem mudar nada no servidor.

  Ligacoes (a ordem dos pinos esta escrita na placa:  -  +  A):
    TDS Meter   -  -> GND      +  -> GPIO 32 (ligado so durante a medida)      A -> GPIO 34
  So a SONDA vai na agua. A placa azul e o conector nao sao a prova d'agua.

  POR QUE O + VAI NO GPIO 32 E NAO NO 3V3: o sensor de condutividade aplica tensao na agua.
  Ligado o tempo todo, ele desloca a leitura da sonda de pH que esta na mesma agua em 2 a 3
  unidades de pH (ensaio de 03/12/2026: telemetria-cria/validacao/
  interferencia-ph-condutividade-2026-12-03). Por isso o programa:
    1. avisa o servidor, no topico tds-ligado, que o sensor vai ficar ligado;
    2. liga o sensor pelo GPIO 32, espera ele responder, le e desliga (cerca de 1 s);
    3. mede a cada 13 s, e nao a cada 10 s como o no do pH. Com 10 s nos dois, a medida da
       condutividade cairia sempre no mesmo ponto do ciclo do pH: ou nunca atrapalharia, ou
       atrapalharia TODAS as leituras por horas. Com 13 s ela cai cada vez num ponto diferente
       e atrapalha cerca de uma leitura de pH em cada seis, nunca duas seguidas.
  O servidor descarta do filtro do pH as leituras feitas no trecho avisado
  (telemetria-cria/servidor/src/interferencia.js).

  SEM TERMOMETRO: a condutividade sobe cerca de 2 % por grau. Este sketch nao mede a
  temperatura; ele usa o valor fixo de TEMPERATURA_DA_AGUA, abaixo. Meca a agua com um
  termometro e acerte esse numero, ou use o 06c, que mede com o DS18B20 e corrige sozinho.

  ANTES DE COMPILAR:
   1. Copie credenciais.exemplo.h (nesta pasta) para credenciais.h e preencha: Wi-Fi da rede,
      IP do servidor, MQTT_USUARIO igual ao PROJETO abaixo e a senha desse projeto.
      O credenciais.h nunca vai para o git.
   2. Escolha um NO livre (veja o painel). Dois nos com o mesmo nome se derrubam no broker.
   3. A reta de calibracao deste sensor esta em CAL_INCLINACAO e CAL_DESLOCAMENTO, abaixo.
      Outro sensor pede outra reta: volte para 1.0 e 0.0 (curva do fabricante) e calibre.
      Uma calibracao feita pela USB (py calibracao/calibrar.py --porta COM5 condutividade,
      na pasta do repositorio telemetria-cria) fica gravada no no e passa a valer no lugar.
*/
#include <CriaTelemetria.h>

#if __has_include("credenciais.h")
#include "credenciais.h"
#else
#error "Falta o credenciais.h: copie credenciais.exemplo.h com esse nome e preencha."
#endif

// ----------------------------------------------------------------- ajustes
const char* PROJETO = "teste";    // "teste" = oficinas e ensaios de bancada
const char* NO = "no13";          // troque por um numero livre no painel

// 1: o no inventa leituras, sem sensor ligado, para testar a rede e o painel. Volte para 0.
#define SIMULAR_SENSORES 0

const int PINO_TDS = 34;                       // saida A do sensor (ADC1: funciona com o Wi-Fi)
const int PINO_ALIMENTACAO_TDS = 32;           // pino + do sensor
const bool DESLIGAR_TDS_ENTRE_LEITURAS = true; // o sensor ligado atrapalha a sonda de pH
const uint32_t ESPERA_TDS_LIGADO_MS = 800;     // tempo para a saida do sensor estabilizar
const uint32_t AVISO_ANTES_DE_LIGAR_MS = 150;  // o aviso precisa chegar ao servidor antes
// Tempo que o servidor deve considerar "sensor ligado", contado do aviso: a antecedencia, a
// espera e a medida (30 leituras a cada 5 ms), com folga.
const uint32_t TEMPO_AVISADO_MS = AVISO_ANTES_DE_LIGAR_MS + ESPERA_TDS_LIGADO_MS + 200;
const uint32_t INTERVALO_MS = 13000;           // 13 s: nao coincide com os 10 s do no do pH
const double TEMPERATURA_DA_AGUA = 25.0;       // C, medida com um termometro (nao ha DS18B20)
const double COEFICIENTE_DE_TEMPERATURA = 0.02;   // 2 % por grau, referido a 25 C
const double FATOR_TDS = 0.5;                  // ppm = CE (uS/cm) x 0,5, como no sketch 06
// Reta de calibracao: medida = CAL_INCLINACAO x (valor da curva do fabricante) + CAL_DESLOCAMENTO.
// Ajustada em 01/12/2026 contra um medidor portatil de TDS&EC ja calibrado, em dois pontos:
//   agua mineral          sensor 305,95 uS/cm   medidor  300 uS/cm
//   solucao da hidroponia sensor 1813,80 uS/cm  medidor 1980 uS/cm
// Relatorio: telemetria-cria/validacao/calibracao-condutividade-2026-12-01.
const double CAL_INCLINACAO = 1.1142;
const double CAL_DESLOCAMENTO = -40.88;         // uS/cm
const double MENOR_TENSAO_V = 0.16;            // abaixo disto o ADC do ESP32 nao le
const double MAIOR_TENSAO_V = 2.25;            // fim da escala do modulo (saida ate 2,3 V)
// ----------------------------------------------------------------------

CriaNo no(PROJETO, NO);
// No modo simulado, a reta fica noutro espaco da memoria: nunca vale com o sensor de verdade.
CriaCalibracao calibracao(no, SIMULAR_SENSORES ? "cria-cal-sim" : "cria-cal");
double ultimaTensao = NAN;                     // V, da ultima leitura do sensor

// ----------------------------------------------------------------- leituras brutas
// Tensao na saida do sensor, em volts: media de 30 leituras, sem as 5 menores e as 5 maiores.
double tensaoDoTds() {
#if SIMULAR_SENSORES
  return 0.32 + random(-4, 5) / 1000.0;
#else
  const int N = 30;
  int v[N];
  for (int i = 0; i < N; i++) { v[i] = analogReadMilliVolts(PINO_TDS); delay(5); }
  for (int i = 0; i < N - 1; i++)
    for (int j = 0; j < N - 1 - i; j++)
      if (v[j] > v[j + 1]) { int t = v[j]; v[j] = v[j + 1]; v[j + 1] = t; }
  long soma = 0;
  for (int i = 5; i < N - 5; i++) soma += v[i];
  return soma / double(N - 10) / 1000.0;
#endif
}

// Condutividade a 25 C, em uS/cm, pela curva do fabricante: o "bruto" que a calibracao corrige.
// O sensor so fica ligado aqui dentro: liga, espera a saida estabilizar, le e desliga.
// A ferramenta de calibracao (calibrar.py) tambem le por esta funcao.
double condutividadeSemCalibrar() {
  if (DESLIGAR_TDS_ENTRE_LEITURAS) {
    digitalWrite(PINO_ALIMENTACAO_TDS, HIGH);
    delay(ESPERA_TDS_LIGADO_MS);
  }
  double v = ultimaTensao = tensaoDoTds();
  if (DESLIGAR_TDS_ENTRE_LEITURAS) digitalWrite(PINO_ALIMENTACAO_TDS, LOW);
  if (v < MENOR_TENSAO_V || v > MAIOR_TENSAO_V) return NAN;   // sonda no ar ou fim da escala
  double ce = 133.42 * v * v * v - 255.86 * v * v + 857.39 * v;
  return ce / (1.0 + COEFICIENTE_DE_TEMPERATURA * (TEMPERATURA_DA_AGUA - 25.0));
}

// ----------------------------------------------------------------- programa
void setup() {
  Serial.begin(115200);
  analogSetPinAttenuation(PINO_TDS, ADC_11db);
  pinMode(PINO_ALIMENTACAO_TDS, OUTPUT);
  digitalWrite(PINO_ALIMENTACAO_TDS, DESLIGAR_TDS_ENTRE_LEITURAS ? LOW : HIGH);
#if !SIMULAR_SENSORES
  // Com o sensor desligado a saida A fica perto de 0 V. Se nao ficar, o + nao esta no GPIO 32.
  delay(300);
  if (DESLIGAR_TDS_ENTRE_LEITURAS && tensaoDoTds() > MENOR_TENSAO_V)
    Serial.println("[ce] ATENCAO: o sensor parece ligado o tempo todo. O + esta no GPIO 32, e nao no 3V3?");
#endif
#if SIMULAR_SENSORES
  Serial.println("[ce] ATENCAO: SIMULAR_SENSORES esta ligado; as leituras sao inventadas.");
#endif
  Serial.printf("[ce] sem termometro: supondo a agua a %.1f C.\n", TEMPERATURA_DA_AGUA);

  // nome, unidade do bruto, funcao que le o bruto, reta inicial (inclinacao, deslocamento),
  // exige calibracao? Nao: sem calibracao gravada pela USB, vale a reta dos ajustes acima.
  calibracao.sensor("condutividade", "uS/cm", condutividadeSemCalibrar, CAL_INCLINACAO, CAL_DESLOCAMENTO, false);
  calibracao.iniciar();

  no.mostrarPublicacoes(true);                 // mostra no Monitor Serial cada leitura publicada
  no.iniciar(WIFI_SSID, WIFI_SENHA, MQTT_HOST, MQTT_PORTA, MQTT_USUARIO, MQTT_SENHA);
}

void loop() {
  calibracao.atender();                        // comandos da ferramenta de calibracao, pela USB
  no.manter();                                 // Wi-Fi, broker, hora certa e fila
  if (!no.aCada(INTERVALO_MS)) return;         // a cada 13 s, e so depois de acertar a hora

  // Avisa ANTES de ligar: o servidor deixa de fora do filtro do pH as leituras deste trecho.
  if (DESLIGAR_TDS_ENTRE_LEITURAS) {
    no.publicar("tds-ligado", TEMPO_AVISADO_MS, "ms");
    delay(AVISO_ANTES_DE_LIGAR_MS);
  }
  double condutividade = calibracao.ler("condutividade");   // liga, espera, le e desliga
  if (!isnan(ultimaTensao)) no.publicar("tensao", ultimaTensao, "V");
  if (isnan(condutividade) || condutividade < 0 || condutividade > 3000) {
    Serial.printf("[ce] condutividade fora da faixa do sensor (%.3f V na saida; vale de %.2f a %.2f V): nao publicada.\n",
                  ultimaTensao, MENOR_TENSAO_V, MAIOR_TENSAO_V);
    return;
  }
  no.publicar("condutividade", condutividade, "uS/cm");
  no.publicar("tds", condutividade * FATOR_TDS, "ppm");
}
