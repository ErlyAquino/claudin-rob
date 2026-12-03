// Tutorial: sensor de condutividade "TDS Meter V1.0" na hidroponia do Espaco CRIA - o que mede, por que usar na telemetria,
// CE da alface, quando repor nutriente, calibracao, montagem no ESP32, pagina no celular e no da telemetria-cria.
// Gera ../../saida/Tutorial-Sensor-de-Condutividade-TDS.docx (gerar_tutorial.sh faz as figuras e converte para ODT e PDF).
const path = require("path");
const { H1, H2, P, UL, OL, TAB, NOTA, CODIGO, CAPA, DOC, SUMARIO, QUEBRA, ESPACO, FIGURA, salvar } = require("../lib");

const AQUI = __dirname;
const LOGOS = path.join(AQUI, "..", "..", "..", "imagens", "logos");
const SAIDA = path.join(AQUI, "..", "..", "saida", "Tutorial-Sensor-de-Condutividade-TDS.docx");
const ESQ = (n) => path.join(AQUI, "..", "..", "esquemas", "saida", n + ".png");
const IMG = (n) => path.join(AQUI, n);
const INO = (n, arq) => path.join(AQUI, "..", "..", "codigo", n, arq || n + ".ino");
const VERDE = "E8F5E9", VERMELHO = "FDECEA";

// Resultados do ensaio de 03/12/2026 (convívio com a sonda de pH). O arquivo é escrito por
// telemetria-cria/validacao/interferencia-ph-condutividade-2026-12-03/exportar_para_o_tutorial.py,
// junto com as figuras ensaio_*.png desta pasta.
const E = require("./ensaio-2026-12-03.json");
const n = (x, casas = 2) => x.toFixed(casas).replace(".", ",");
const mil = (x) => Math.round(x).toLocaleString("pt-BR");
// Linhas de um arquivo, da que contém `inicio` até a primeira seguinte que contém `fim`.
function TRECHO(arquivo, inicio, fim) {
  const linhas = require("fs").readFileSync(arquivo, "utf8").replace(/\r/g, "").split("\n");
  const a = linhas.findIndex((l) => l.includes(inicio));
  const b = linhas.findIndex((l, i) => i >= a && l.includes(fim));
  if (a < 0 || b < 0) throw new Error(`trecho não encontrado em ${arquivo}: ${inicio} ... ${fim}`);
  return linhas.slice(a, b + 1).join("\n");
}
const SL = E.sempre_ligado, RS = E.resposta, AL = E.alimentacao, FN = E.final;

const corpo = [
  ...CAPA({
    logosDir: LOGOS, tipo: "Tutorial",
    titulo: "Sensor de condutividade na hidroponia: TDS Meter V1.0 com ESP32, no celular e na telemetria",
    subtitulo: "O que a condutividade elétrica diz sobre a solução nutritiva, as faixas da alface e a hora de repor nutriente ou só água, a calibração do sensor, a montagem no ESP32 e os três programas: teste, página no celular e nó da Rede de Telemetria do Espaço CRIA",
    info: [
      "**Peças:** ESP32 DevKit V1, módulo TDS Meter V1.0 com sonda, DS18B20 à prova d'água, resistor de 4,7 kΩ e solução‑padrão de 1413 µS/cm",
      "**Sketches:** `06_tds_teste_esp32`, `06b_tds_esp32_web`, `06c_tds_esp32_telemetria`, `06d_tds_esp32_telemetria_so_tds` e `06e_tds_tempo_de_resposta`",
      "Espaço CRIA — novembro de 2026; seção 12 refeita em dezembro de 2026, com o ensaio de convívio com a sonda de pH",
    ],
  }),
  ...SUMARIO(),

  // ---------------------------------------------------------------
  H1("1. Visão geral"),
  P("A planta da hidroponia não tem solo: tudo o que ela come está dissolvido na água do reservatório. A **condutividade elétrica (CE)** é a medida que diz **quanto** nutriente há nessa água. Este tutorial mostra como medir a CE com o módulo **TDS Meter V1.0** e um **ESP32**, como interpretar o número para a alface da bancada do Espaço CRIA e como levar a leitura ao celular e ao painel da Rede de Telemetria."),
  ...FIGURA(IMG("bancada_ce.png"), "A bancada NFT e o lugar da sonda de condutividade: dentro do reservatório, ao lado do sensor de temperatura e longe da sonda de pH. Desenho fora de escala.", 1.3),
  NOTA("O caminho em seis etapas", [
    "**Entender a medida (seções 2 e 3):** sais dissolvidos viram íons, e íons conduzem corrente. O módulo transforma essa condução numa tensão de 0 a 2,3 V.",
    "**Saber para que serve (seções 4 a 7):** as faixas de CE da alface, o tamanho do reservatório para 25 plantas e a regra para decidir entre repor nutriente e repor água.",
    "**Montar e testar (seções 8 e 9):** três fios no ESP32 e o sketch `06`. A leitura aparece no Monitor Serial.",
    "**Ver no celular (seção 10):** sketch `06b`. O ESP32 cria a rede `Horta-CE`, mede também a temperatura e mostra tudo em `http://192.168.4.1`.",
    "**Calibrar (seções 11 e 12):** um ponto, na solução de 1413 µS/cm, e a conferência numa segunda solução.",
    "**Publicar na telemetria (seção 13):** sketch `06c`, com a biblioteca CriaTelemetria. O nó aparece sozinho no painel.",
  ], VERDE),
  ESPACO(),
  NOTA("Quatro avisos antes de começar", [
    "**Nada deste tutorial foi testado em hardware.** Os três programas compilam, e a página do celular e o painel foram conferidos com simuladores no computador, mas nenhum sensor foi ligado. A seção 17 lista o que falta verificar.",
    "**O anúncio da compra não pôde ser aberto** (o site pede login). O texto se apoia na documentação pública do módulo TDS Meter V1.0 da Keyestudio (KS0429) e do sensor da DFRobot do qual ele é cópia (SEN0244). Confira na sua placa a ordem dos pinos, impressa ao lado do conector.",
    "**O módulo é um sensor de entrada.** A exatidão de fábrica é de ±10 % do fundo de escala, e a escala termina perto de 2,2 mS/cm. Para a alface em clima quente isso serve; a seção 3.3 discute os limites com franqueza.",
    "**Só a sonda vai na água.** A placa azul, o conector e o ESP32 não são à prova d'água e ficam numa caixa fechada, acima do reservatório.",
  ], VERMELHO),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("2. Condutividade elétrica, TDS e temperatura"),
  H2("2.1 Por que água com sais conduz corrente"),
  P("Água pura quase não conduz eletricidade. Quando um sal se dissolve, ele se separa em **íons**: partículas com carga positiva (como K⁺, Ca²⁺ e Mg²⁺) e com carga negativa (como NO₃⁻ e SO₄²⁻). Postos entre dois eletrodos com tensão, os íons positivos andam para um lado e os negativos para o outro. Esse movimento de cargas é corrente elétrica. Quanto mais íons, mais corrente passa com a mesma tensão."),
  P("A **condutância** é o inverso da resistência (G = 1/R) e se mede em siemens (S). Ela depende do tamanho e da distância dos eletrodos. Para ter um número que dependa só do líquido, divide‑se pelo formato da sonda, e o resultado é a **condutividade elétrica**, em siemens por centímetro."),
  TAB(["Unidade", "Equivale a", "Onde aparece"], [
    ["1 mS/cm (milissiemens por centímetro)", "1000 µS/cm = 1 dS/m", "livros e artigos de hidroponia. Em inglês, EC"],
    ["1 µS/cm (microssiemens por centímetro)", "0,001 mS/cm", "soluções‑padrão (1413 µS/cm) e o painel da telemetria, que escreve `uS/cm`"],
    ["1 dS/m (decissiemens por metro)", "1 mS/cm", "artigos científicos brasileiros"],
  ], [0.36, 0.24, 0.40]),
  ESPACO(),
  ...FIGURA(IMG("cadeia_ce.png"), "Da água ao número. A placa aplica corrente alternada na sonda e entrega uma tensão; o ESP32 mede a tensão e faz três contas: a curva do fabricante, o fator da calibração e a correção de temperatura.", 1.3),
  P("A placa usa **corrente alternada** na sonda. Com corrente contínua, os íons se acumulariam junto dos eletrodos, a leitura cairia com o tempo e o metal se desgastaria. Invertendo o sentido muitas vezes por segundo, esse acúmulo não chega a se formar."),
  H2("2.2 O que a CE diz e o que não diz"),
  UL(["**Diz:** o total de sais dissolvidos. Solução nutritiva mais concentrada, CE maior.",
    "**Não diz qual sal.** Uma solução com falta de cálcio e sobra de potássio pode ter a mesma CE de uma solução equilibrada. Por isso a solução é trocada inteira de tempos em tempos (seção 7.4).",
    "**Não enxerga o que não forma íons:** açúcar, ureia, matéria orgânica e quelatos pouco dissociados quase não mudam a CE.",
    "**Depende do pH só um pouco,** mas as duas medidas andam juntas no manejo: a CE diz quanto nutriente há, o pH diz se a raiz consegue absorver."]),
  H2("2.3 TDS e os tais ppm"),
  P("TDS quer dizer sólidos totais dissolvidos, em miligramas por litro, o mesmo que partes por milhão (ppm). Nenhum medidor de bolso pesa os sólidos: todos medem a **condutividade** e multiplicam por um **fator**. O problema é que o fator muda de um aparelho para outro."),
  TAB(["Fator", "De onde vem", "1,4 mS/cm vira"], [
    ["0,5", "escala de cloreto de sódio (NaCl). É o fator do código deste módulo e dos medidores mais simples", "700 ppm"],
    ["0,64", "média usada por alguns fabricantes e laboratórios", "896 ppm"],
    ["0,7", "escala “442” ou de soluções de fertilizantes; comum em medidores de hidroponia", "980 ppm"],
  ], [0.14, 0.62, 0.24]),
  ESPACO(),
  P("A Hanna explica que o fator 0,5 serve para soluções iônicas fortes e o 0,7 para as fracas, como as de fertilizantes; um artigo técnico da Premier Tech mostra a mesma solução de 1,1 dS/m lida como 550, 704 e 770 ppm em três aparelhos. A conclusão prática: **anote e compare sempre a CE**, em mS/cm ou µS/cm. Se alguém falar em ppm, pergunte qual é o fator. O nome do módulo é “TDS Meter”, mas neste tutorial ele é tratado como o que de fato é: um medidor de condutividade."),
  H2("2.4 A temperatura muda a leitura"),
  P("Em água mais quente os íons se movem com mais facilidade, e a mesma solução conduz mais. O aumento é de cerca de **2 % para cada grau Celsius**. Para que medidas feitas em dias diferentes possam ser comparadas, informa‑se a CE **referida a 25 °C**: mede‑se a temperatura junto e desfaz‑se o efeito na conta."),
  CODIGO(`CE a 25 C  =  CE lida  /  [ 1 + 0,02 x (T - 25) ]

Exemplo: solucao lida como 1496 uS/cm a 28 C
         1496 / [ 1 + 0,02 x (28 - 25) ]  =  1496 / 1,06  =  1411 uS/cm a 25 C`, { arquivo: false, titulo: "a correção de temperatura" }),
  ESPACO(),
  ...FIGURA(IMG("temperatura_ce.png"), "A solução‑padrão de 1413 µS/cm lida em várias temperaturas (valores da tabela do método 120.1 da agência ambiental dos Estados Unidos, EPA) e o resultado depois da correção de 2 % por grau.", 1.15),
  P("No reservatório da bancada, no Cabo de Santo Agostinho, a solução passa boa parte do dia acima de 25 °C. Sem a correção, uma manhã a 26 °C e uma tarde a 30 °C dariam leituras 8 % diferentes para a mesma solução. A sonda deste módulo **não tem sensor de temperatura**: por isso entra na montagem o **DS18B20** à prova d'água, o mesmo sensor do nó `horta/no1`."),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("3. O módulo TDS Meter V1.0"),
  H2("3.1 O que vem no conjunto"),
  UL(["**A placa**, com dois conectores: um de 3 pinos, que vai ao microcontrolador, e um de 2 pinos, onde entra a sonda.",
    "**A sonda**, com dois eletrodos em forma de agulha na ponta de um cabo. Cabeça e cabo são à prova d'água.",
    "**Um cabo de 3 fios** para ligar a placa ao microcontrolador."]),
  TAB(["Característica", "Valor da documentação", "O que significa aqui"], [
    ["Alimentação", "3,3 a 5,5 V", "funciona nos 3,3 V do ESP32"],
    ["Corrente", "3 a 6 mA", "pouca: pode ser alimentado por um pino do ESP32 (seção 12)"],
    ["Saída", "tensão de 0 a 2,3 V", "cabe na entrada analógica do ESP32 **sem divisor de tensão**"],
    ["Faixa de medição", "0 a 1000 ppm (fator 0,5)", "0 a 2000 µS/cm, ou 2,0 mS/cm"],
    ["Exatidão", "±10 % do fundo de escala, a 25 °C", "±100 ppm, isto é, ±200 µS/cm. Só a calibração melhora isso"],
    ["Pinos da placa", "−, + e A", "GND, alimentação e saída analógica. Confira a ordem impressa"],
    ["Sonda", "2 eletrodos, à prova d'água, sem sensor de temperatura", "não usar em água acima de 55 °C"],
    ["Placa e conectores", "não são à prova d'água", "ficam na caixa, longe de respingos"],
  ], [0.24, 0.36, 0.40]),
  ESPACO(),
  P("Os valores são os da documentação da Keyestudio (KS0429) e da DFRobot (SEN0244), que coincidem. A DFRobot informa a excitação da sonda em corrente alternada; nenhuma das duas diz qual é o chip da placa."),
  H2("3.2 A curva: da tensão à condutividade"),
  P("A tensão na saída não é proporcional à CE. O fabricante publica um polinômio do terceiro grau que faz a conversão. No código original o resultado é multiplicado por 0,5 para virar ppm; aqui ficamos com a CE, sem o 0,5."),
  CODIGO(`CE (uS/cm)  =  133,42 x V^3  -  255,86 x V^2  +  857,39 x V          (V = tensao em volts)

Exemplo: V = 1,73 V
         133,42 x 5,178  -  255,86 x 2,993  +  857,39 x 1,73
       =     690,8       -      765,8       +     1483,3        =  1408 uS/cm`, { arquivo: false, titulo: "a curva do fabricante" }),
  ESPACO(),
  ...FIGURA(IMG("curva_modulo.png"), "A curva do fabricante. A faixa verde é a região de trabalho da alface; a vermelha, à esquerda, é onde o conversor do ESP32 não distingue as tensões; a linha tracejada à direita é o fim da saída do módulo.", 1.2),
  H2("3.3 Os limites, com franqueza"),
  TAB(["Limite", "Consequência", "O que fazer"], [
    ["**Fim da escala.** A saída para em 2,3 V, o que pela curva dá cerca de 2,2 mS/cm; a faixa anunciada vai até 2,0", "serve para a alface em clima quente (1,0 a 1,8 mS/cm). **Não serve** para as recomendações mais altas (até 2,5 mS/cm) nem para tomate e pimentão (acima de 2,5)", "se a tensão passar de 2,2 V, os programas avisam que a leitura está no fim da escala"],
    ["**Exatidão de fábrica** de ±200 µS/cm", "perto de 1400 µS/cm isso é ±14 %, longe dos ±5 % que o projeto exige", "calibrar com solução‑padrão perto do ponto de uso (seção 11)"],
    ["**Curva genérica.** Um polinômio só para todas as placas e sondas", "a calibração em um ponto acerta a leitura perto de 1413 µS/cm; longe dali o erro cresce", "verificar num segundo ponto e trabalhar perto do ponto calibrado"],
    ["**Conversor do ESP32.** Não lê abaixo de cerca de 0,15 V e tem pequenos desvios de linearidade", "não mede água quase pura (abaixo de uns 130 µS/cm)", "não é problema na solução nutritiva. O nó `horta/no1` usa um conversor externo, o ADS1115"],
    ["**Sem compensação de temperatura** no módulo", "leitura 2 % maior por grau", "DS18B20 junto da sonda (seção 10)"],
    ["**Interfere na sonda de pH** quando as duas estão na mesma água", "com o sensor de condutividade ligado o tempo todo, o pH lido sobe de 2 a 3 unidades (medido em 03/12/2026)", "ligar o sensor só na hora da leitura (seção 12)"],
  ], [0.34, 0.36, 0.30]),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("4. Por que e para que usar na telemetria do Espaço CRIA"),
  H2("4.1 O lugar da condutividade no projeto"),
  P("A Rede de Telemetria do Espaço CRIA é uma plataforma aberta de monitoramento: sensores ligados a ESP32 mandam as medidas a um servidor da escola, que guarda as séries e mostra tudo num painel web. Dois projetos‑teste validam a plataforma: o monitor de qualidade do ar da sala e a **bancada hidropônica NFT de 25 posições**. A condutividade é uma das oito grandezas da bancada e uma das duas medidas que têm **critério de exatidão** no plano de trabalho."),
  TAB(["Critério de aceitação", "Exigência", "Relação com este sensor"], [
    ["Exatidão da condutividade", "**±5 %** frente a uma solução‑padrão de verificação", "é o alvo da calibração da seção 11"],
    ["Exatidão do pH", "±0,2 frente a um tampão não usado na calibração", "o sensor de condutividade não pode atrapalhar o de pH (seção 12)"],
    ["Perda de pacotes", "menos de 1 % em 24 h", "a biblioteca numera cada leitura"],
    ["Latência", "menos de 2 s até o painel, publicando a cada 10 s", "o sketch `06c` publica a cada 10 s"],
    ["Reuso", "uma pessoa de fora põe um sensor novo publicando em até 30 min", "o sketch `06c` é um exemplo desse reuso: usa só a biblioteca e o catálogo"],
  ], [0.26, 0.36, 0.38]),
  ESPACO(),
  H2("4.2 Para que serve na bancada"),
  UL(["**Saber se a solução está na concentração certa** sem depender de alguém passar com o medidor de mão. A leitura chega a cada 10 s.",
    "**Ver a tendência.** Um número sozinho diz pouco; o gráfico da semana mostra se a CE sobe (as plantas bebem mais água que nutriente), desce (comem mais do que bebem) ou fica parada.",
    "**Decidir a reposição** com dado, e não no olho: nutriente ou só água (seção 7).",
    "**Registrar o cultivo.** O painel exporta em CSV; a turma pode cruzar CE, pH, temperatura e as fotos do time‑lapse com o crescimento das plantas.",
    "**Aprender Física e Química com dado real:** corrente em líquidos, íons, resistência e condutância, efeito da temperatura, calibração e incerteza."]),
  H2("4.3 O nó horta/no1 e o nó deste tutorial"),
  P("Na bancada, a condutividade é medida pelo nó `horta/no1`, que lê também pH, temperatura, vazão, pressão e nível e protege a bomba. O programa dele usa a mesma curva deste tutorial e a mesma correção de temperatura. O tutorial monta um nó **só de condutividade e temperatura**, mais simples, para aprender, ensaiar a calibração e testar um sensor antes de levá‑lo ao nó da bancada."),
  TAB(["", "Nó `horta/no1` (o da bancada)", "Nó deste tutorial (`06c`)"], [
    ["Leitura da tensão", "conversor ADS1115 de 16 bits, por I2C", "entrada analógica do ESP32, GPIO 34"],
    ["Alimentação do sensor", "GPIO 32, ligado só na leitura", "igual: GPIO 32"],
    ["Temperatura", "DS18B20 no GPIO 4", "igual: GPIO 4"],
    ["Onde publica", "`cria/horta/no1/condutividade`", "`cria/teste/no7/condutividade` (o número do nó você escolhe)"],
    ["Calibração", "ferramenta `calibrar.py`, pela USB", "a mesma ferramenta"],
    ["Outras funções", "pH, vazão, pressão, boia, relé da bomba, relógio DS3231", "nenhuma"],
  ], [0.22, 0.39, 0.39]),
  ESPACO(),
  P("O projeto `teste` do catálogo de tópicos existe para oficinas e ensaios: qualquer nó e qualquer grandeza, sem pedir nada ao servidor. É nele que o nó do tutorial publica. Dois nós com o mesmo nome se derrubam no broker; por isso o tutorial não usa o nome `horta/no1`."),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("5. A condutividade na hidroponia da alface"),
  H2("5.1 Pouco nutriente, nutriente demais"),
  UL(["**CE baixa demais:** falta alimento. A planta cresce devagar, fica pequena e pálida.",
    "**CE alta demais:** a água com muito sal “segura” a água. A raiz tem mais dificuldade para absorver, a planta murcha nas horas quentes e as bordas das folhas novas queimam (a queima de bordas, ou tipburn). A alface é sensível a isso.",
    "**Calor piora o lado alto.** Em dia quente a planta transpira muito e precisa de muita água. Solução concentrada, nessa hora, atrapalha. É por isso que as recomendações para clima quente são mais baixas."]),
  H2("5.2 O que as fontes recomendam"),
  ...FIGURA(IMG("faixas_ce.png"), "CE recomendada para a alface em cada fonte. Laranja: recomendações para clima quente. Verde: a única fonte lida que separa por fase. A faixa vermelha é o fim da escala do módulo.", 1.3),
  TAB(["Fonte", "CE (mS/cm)", "Observações"], [
    ["Embrapa Hortaliças, Carrijo e Makishima (2000)", "1,5 a 2,5", "CE inicial da solução; não separa por fase. pH de 6,0 a 6,5"],
    ["Furlani e colaboradores, IAC (2009)", "cerca de 2,0; **1,0 ou 1,5 no verão e em clima quente**", "para o Norte e o Nordeste, os macronutrientes entram a 50 ou 75 % e os micronutrientes a 100 %"],
    ["Cometti e colaboradores, UFRRJ (2008)", "cerca de 1,0", "experimento em NFT com 30 °C de dia: metade da concentração produziu o mesmo"],
    ["Andrade, UFC (2019)", "0,9 a 1,8", "semiárido do Ceará; qualquer valor da faixa sem prejuízo fisiológico e nutricional"],
    ["Dalastra, UNESP (2017)", "0,8 → 1,3 → 1,8 → 1,3", "alface americana em NFT: até 10 dias do transplante, de 10 a 17, de 17 a 24 e de 24 a 31 dias"],
    ["Oklahoma State University (2016)", "1,2 a 1,8", "pH de 5,5 a 6,0"],
    ["Cornell CEA (2013)", "1,15 a 1,25 **acima da CE da água**", "sistema floating; pH 5,8"],
  ], [0.34, 0.26, 0.40]),
  ESPACO(),
  P("Uma tabela “berçário, fase intermediária e fase final” com valores de CE, muito repetida na internet e atribuída ao IAC, **não foi encontrada em fonte primária**; por isso não entra aqui."),
  H2("5.3 O que os experimentos mostram"),
  TAB(["Estudo", "O que comparou", "Resultado"], [
    ["Cometti e colaboradores (2008), Seropédica‑RJ, outono, 30 ± 4 °C de dia", "solução de Furlani a 100, 50, 25 e 12,5 %", "50 % (cerca de 0,98 mS/cm) deu a mesma massa que 100 % (cerca de 1,84). Com 25 %, metade do crescimento; com 12,5 %, um quinto. Oscilações de 0,5 mS/cm acima de 1,0 não mudaram a produção"],
    ["Costa e colaboradores (2001), Botucatu‑SP, fim do inverno", "1,46, 2,46 e 4,21 mS/cm, alface americana", "maior massa em 2,46. Repondo só água, a solução de 1,46 caiu até 0,6 na última semana"],
    ["Gondim e colaboradores (2010), Viçosa‑MG", "0,5, 1,0, 2,0 e 4,0 mS/cm", "máximo estimado em 2,6 mS/cm, 26,6 % acima de 0,5. Em 4,0 houve queima de bordas, plantas sem valor comercial e queda de 10,5 %"],
    ["Andrade (2019), Tauá‑CE", "0,9, 1,2, 1,5 e 1,8 mS/cm, três cultivares", "crescimento subindo com a CE dentro da faixa; consumo de água caindo de 5,9 para 4,7 L por planta no ciclo"],
  ], [0.30, 0.26, 0.44]),
  ESPACO(),
  ...FIGURA(IMG("estudo_cometti.png"), "Produção relativa da alface em NFT conforme a concentração da solução, em clima quente (Cometti e colaboradores, 2008).", 1.0),
  P("Os estudos parecem discordar, mas contam a mesma história: **o melhor valor depende do clima**. Em lugar ameno (Viçosa, Botucatu no inverno), a alface aproveita CE acima de 2,0. Em lugar quente (Seropédica, Ceará), perto de 1,0 já rende o máximo, e subir a CE só gasta adubo e arrisca queimar as bordas."),
  H2("5.4 Um ponto de partida para a bancada do Espaço CRIA"),
  P("O Cabo de Santo Agostinho é quente e úmido o ano todo, mais parecido com Seropédica e com o Ceará do que com Viçosa. Juntando as fontes, um ponto de partida razoável é o da tabela. É uma **síntese deste tutorial**, não uma recomendação oficial: o valor certo sai da observação das plantas e do registro no painel."),
  TAB(["Fase", "CE de partida", "De onde vem"], [
    ["Mudas, até uns 10 dias depois do transplante", "0,8 a 1,0 mS/cm", "Dalastra (0,8); Cometti usou solução a 25 % nas mudas; a Embrapa recomenda solução diluída nas fases iniciais"],
    ["Crescimento", "1,2 a 1,5 mS/cm", "Furlani para clima quente (1,0 ou 1,5); Dalastra (1,3); Oklahoma (a partir de 1,2)"],
    ["Fase final, antes da colheita", "1,3 a 1,6 mS/cm, sem passar de 1,8", "Dalastra (1,8 e depois 1,3); Andrade (até 1,8); Gondim sugere baixar a CE no fim para evitar a queima de bordas"],
  ], [0.34, 0.24, 0.42]),
  ESPACO(),
  P("A página do sketch `06b` já vem com a faixa de **1200 a 1600 µS/cm**, que cobre o crescimento e a fase final; troque os dois números na própria página conforme a fase. Todos esses valores ficam dentro da escala do módulo."),
  H2("5.5 A água também tem condutividade"),
  P("A água da torneira já traz sais. Furlani cita 0,2 mS/cm para a água do IAC e avisa que, entre 0,2 e 0,4, ela já pesa na conta dos nutrientes. A Universidade Cornell dá a meta **acima da CE da água**: com água de 0,3 mS/cm, “1,2 de nutriente” vira 1,5 no medidor. Antes de preparar a primeira solução, **meça a água da escola** e anote. Se a leitura ficar abaixo de 0,15 V, o ESP32 não consegue medir: use um medidor de mão para esse valor."),
  H2("5.6 CE, pH e temperatura andam juntos"),
  TAB(["Medida", "Faixa para a alface", "Ligação com a CE"], [
    ["pH", "5,5 a 6,5 (Embrapa: 6,0 a 6,5; Cornell: 5,8; Oklahoma: 5,5 a 6,0)", "acerta‑se **primeiro a CE e depois o pH**: acrescentar nutriente ou água muda o pH"],
    ["Temperatura da solução", "20 a 25 °C; acima de 30 °C é indesejável (Embrapa)", "água quente pede CE mais baixa; a leitura é sempre referida a 25 °C"],
    ["Nível do reservatório", "sempre na marca", "CE só se compara com o reservatório cheio até a mesma marca (seção 7)"],
  ], [0.22, 0.38, 0.40]),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("6. A bancada de 25 posições: reservatório e consumo"),
  H2("6.1 O que está documentado"),
  P("O repositório da telemetria descreve a bancada como **hidropônica, NFT, de 25 posições**, com bomba alimentada por fonte de 12 V, boia de nível no reservatório e os sensores do nó `horta/no1`. **Não estão documentados** o volume do reservatório, o número de canais, o espaçamento nem a vazão. As contas desta seção usam as 25 plantas e valores da literatura; **meça o reservatório da bancada** (comprimento × largura × altura da solução, em decímetros, dá o volume em litros) e refaça as contas com o número real."),
  H2("6.2 Quanto as 25 plantas bebem"),
  TAB(["Fonte", "Consumo por planta", "Para 25 plantas"], [
    ["Furlani e colaboradores (2009)", "75 a 100 mL por dia, em média", "1,9 a 2,5 L por dia"],
    ["Andrade (2019), semiárido, ciclo de 45 dias", "4,7 a 5,9 L no ciclo, cerca de 100 a 130 mL por dia", "2,6 a 3,3 L por dia"],
  ], [0.40, 0.34, 0.26]),
  ESPACO(),
  P("São médias do ciclo: planta pequena bebe bem menos, e planta adulta em dia de sol forte bebe mais. Não encontramos fonte que dê o consumo de pico; a bancada mede isso sozinha, pela queda do nível de um dia para o outro."),
  H2("6.3 O tamanho do reservatório"),
  P("Furlani e colaboradores dão o volume de solução por planta conforme o porte: 0,25 a 0,5 L para plantas de pequeno porte e 0,5 a 1,0 L para as de porte médio. Para 25 alfaces, isso dá de **6 a 25 litros** como mínimo. Cometti e colaboradores trabalharam com 2 L por planta, o que daria 50 L. Reservatório maior não melhora a planta, mas deixa tudo mais lento: a CE, o pH e a temperatura mudam menos de um dia para o outro."),
  ...FIGURA(IMG("reservatorio.png"), "Quanto a CE sobe num dia se as plantas tirarem só água e ninguém completar o nível. Conta de conservação dos sais: CE nova = CE × V ÷ (V − água consumida).", 1.15),
  NOTA("A conta da figura", ["Se as 25 plantas tiram 2,5 L de água e nenhum sal de um reservatório de 25 L, os mesmos sais ficam em 22,5 L: a CE sobe 25 ÷ 22,5 = 1,11, isto é, 11 %. Num reservatório de 12,5 L a subida é de 25 %; num de 50 L, de 5 %. Na vida real a planta tira nutriente também, e a subida é menor. A conta mostra o pior caso e por que reservatório pequeno exige reposição diária."]),
  ESPACO(),
  P("Duas consequências para a bancada: completar o nível **todo dia**, e nunca deixar o volume cair a ponto de a boia cortar a bomba. E uma para a leitura do sensor: com volume pequeno, a CE do fim da tarde pode estar 10 a 20 % acima da CE da manhã sem que haja nada errado."),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("7. Quando repor nutriente e quando repor só água"),
  H2("7.1 Primeiro a água, depois a leitura"),
  P("A planta tira água e nutriente em proporções que mudam com o clima. Por isso a CE só é comparável **com o reservatório sempre no mesmo volume**. A rotina descrita pelo IAC e pela Embrapa é feita de manhã: deixar a solução voltar toda ao reservatório, completar com água até a marca, misturar e só então medir. O que a CE mostrar depois disso é a quantidade de nutriente que resta."),
  ...FIGURA(IMG("decisao_ce.png"), "A decisão de cada manhã, depois de completar o nível com água.", 1.3),
  H2("7.2 Lendo o gráfico do painel"),
  TAB(["O que o gráfico mostra", "O que está acontecendo", "O que fazer"], [
    ["CE **sobe** ao longo do dia e o nível desce", "as plantas bebem mais água do que comem nutriente. É o normal em dia quente", "completar com **água**. Se a CE subir muito todo dia, a solução está concentrada demais para o clima: trabalhe numa faixa mais baixa"],
    ["CE **desce** de um dia para o outro, com o nível completado", "as plantas comem mais nutriente do que a água leva. Comum com plantas grandes e clima ameno", "repor **nutriente** (seção 7.3)"],
    ["CE **parada** por dias, com o nível descendo", "água e nutriente saem na mesma proporção", "completar com solução na mesma concentração, ou com água e uma dose pequena de nutriente. Nenhuma fonte lida trata desse caso; é raciocínio de conservação"],
    ["CE **desce depressa** logo depois de completar", "foi a água nova que diluiu a solução", "nada errado: é o degrau da reposição. Compare sempre leituras feitas depois de completar"],
    ["CE dá um **salto** para cima", "alguém acrescentou nutriente, ou a sonda saiu da água e voltou", "anotar no caderno a hora e a dose"],
    ["CE **cai devagar por semanas** mesmo com reposição", "sonda suja (limo ou crosta) ou calibração vencida", "limpar e conferir na solução de 1413 (seções 11 e 14)"],
  ], [0.28, 0.34, 0.38]),
  ESPACO(),
  H2("7.3 Quanto nutriente acrescentar"),
  P("A regra do IAC, reproduzida pela Embrapa, usa três soluções‑estoque concentradas: A (nitrato de potássio, fosfato monoamônico e sulfato de magnésio), B (nitrato de cálcio) e C (micronutrientes). **Para cada 0,25 mS/cm que a CE cair abaixo do valor inicial**, acrescenta‑se 1 L da solução A, 1 L da B e 50 mL da C, e mede‑se de novo. As receitas do texto são para tanques de 1000 L; o trecho lido não diz com todas as letras a que volume a dose se refere. Confira no original antes de usar."),
  P("Para um reservatório pequeno e um adubo comercial qualquer, o caminho seguro é **medir a dose da sua bancada**:"),
  OL(["Com o reservatório na marca e a CE lida, acrescente uma quantidade pequena e medida de solução‑estoque (por exemplo, 10 mL de cada parte).",
    "Deixe a bomba circular por alguns minutos e leia a CE de novo.",
    "A diferença dividida pelos mililitros é o **efeito da dose**: por exemplo, 0,04 mS/cm para cada 10 mL.",
    "Daí em diante é regra de três: faltam 0,2 mS/cm → 50 mL. Anote o número no caderno da bancada."]),
  NOTA("Outros gatilhos citados", ["Gondim e colaboradores ajustaram a solução quando a CE caiu 25 % (critério atribuído a Martinez e Silva Filho, 2006). Cometti e colaboradores não deixaram a CE variar mais de 20 %. Em valores: para um alvo de 1,4 mS/cm, 20 % são 0,28 mS/cm, perto do 0,25 do IAC."]),
  ESPACO(),
  P("E quando a CE está **alta** mesmo depois de completar o nível? Só diluindo. A conta da mistura diz quanto da solução trocar por água:"),
  CODIGO(`fracao a trocar  =  (CE atual - CE desejada)  /  (CE atual - CE da agua)

Exemplo: CE atual 1,9   desejada 1,5   agua da torneira 0,2 mS/cm
         (1,9 - 1,5) / (1,9 - 0,2)  =  0,4 / 1,7  =  0,24      ->  trocar cerca de um quarto do volume`, { arquivo: false, titulo: "diluir uma solução forte demais" }),
  ESPACO(),
  H2("7.4 Quando trocar tudo"),
  P("A CE mede o total, não o equilíbrio. Depois de muitas reposições, a solução acumula o que a planta não quis (sódio, cloreto, sulfato) e pode faltar o que ela mais consome, com a CE “certa”. As fontes divergem no prazo: a Embrapa registra que não há consenso e cita a troca a cada ciclo para culturas de ciclo curto; Furlani não fixa prazo e manda trocar quando o acúmulo ficar grande; a extensão de Oklahoma recomenda a cada duas semanas. Para a bancada escolar, **trocar a solução a cada ciclo de cultivo** e lavar o reservatório é um bom começo; folhas novas amareladas com a CE na faixa são sinal para trocar antes."),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("8. As peças e a ligação"),
  TAB(["Peça", "Quantidade", "Para que serve"], [
    ["ESP32 DevKit V1 (30 pinos) + cabo USB", "1", "lê o sensor, serve a página e fala com a telemetria"],
    ["Módulo TDS Meter V1.0 com sonda e cabo", "1", "o sensor de condutividade"],
    ["DS18B20 à prova d'água (cápsula de inox com cabo)", "1", "temperatura da solução, para a correção"],
    ["Resistor de 4,7 kΩ", "1", "exigido pelo DS18B20, entre o fio de dados e o 3V3"],
    ["Protoboard e jumpers", "—", "a montagem de bancada"],
    ["Solução‑padrão de condutividade de 1413 µS/cm", "1 frasco", "a calibração. Há sachês e frascos nas lojas de hidroponia"],
    ["Água destilada ou deionizada", "1 L", "enxaguar a sonda e preparar a segunda solução"],
    ["Copos pequenos e limpos, papel macio", "3", "um copo para cada solução"],
    ["Termômetro e, se houver, medidor de CE de mão", "1", "conferir as leituras"],
  ], [0.44, 0.14, 0.42]),
  ESPACO(),
  H2("8.1 Os pinos"),
  TAB(["Fio", "No ESP32", "Por quê"], [
    ["TDS: **−**", "GND", "terra"],
    ["TDS: **+**", "3V3 no primeiro teste; **GPIO 32** nos sketches `06b`, `06c`, `06d` e `06e`", "pelo GPIO 32 o programa liga o sensor só durante a leitura (seção 12)"],
    ["TDS: **A**", "**GPIO 34**", "entrada analógica do conversor ADC1. O ADC2 deixa de funcionar com o Wi‑Fi ligado"],
    ["DS18B20: vermelho", "3V3", "alimentação"],
    ["DS18B20: preto", "GND", "terra"],
    ["DS18B20: amarelo", "**GPIO 4**, com 4,7 kΩ entre o amarelo e o 3V3", "o barramento de um fio precisa desse resistor para funcionar"],
  ], [0.22, 0.40, 0.38]),
  ESPACO(),
  NOTA("Cuidados com a entrada analógica do ESP32", [
    "**Use os GPIO 32 a 39.** São os do ADC1. Os GPIO 34 a 39 só funcionam como entrada, o que aqui é o que se quer.",
    "**A saída do sensor não passa de 2,3 V,** abaixo dos 3,3 V que o pino aguenta: liga‑se direto, sem divisor. Vale mesmo alimentando o módulo em 5 V, mas confira com o multímetro antes da primeira ligação.",
    "**Use a função** `analogReadMilliVolts()`, que já aplica a calibração de fábrica do chip, com a atenuação de 11 dB. A documentação da Espressif dá a faixa de 150 a 3100 mV para essa atenuação.",
    "**Os GPIO 21 e 22 ficam livres** para o barramento I2C, como manda o projeto da telemetria.",
  ]),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("9. Passo 1: o primeiro teste"),
  ...FIGURA(ESQ("06_tds_teste_esp32"), "Primeiro teste: − no GND, + no 3V3 e A no GPIO 34. A sonda é ligada ao conector de 2 pinos da placa. A peça do desenho foi feita para este tutorial; a posição dos conectores na sua placa pode ser outra.", 1.2),
  CODIGO(INO("06_tds_teste_esp32"), { titulo: "06_tds_teste_esp32.ino" }),
  ESPACO(),
  OL(["Grave o sketch com a placa **ESP32 Dev Module** e abra o Monitor Serial em 115200 baud.",
    "Com a sonda **no ar**, a tensão fica no mínimo que o ESP32 lê e o programa avisa.",
    "Mergulhe a sonda num copo de **água da torneira**, até cobrir os dois eletrodos, sem encostar no fundo nem na parede. Mexa de leve para soltar bolhas e espere a leitura parar. Anote: é a CE da água da escola.",
    "Dissolva **uma pitada de sal** e veja a CE subir. Mais uma pitada, sobe de novo. É a figura 2 acontecendo.",
    "Se tiver um termômetro, escreva a temperatura da água em `TEMPERATURA` e grave de novo: a leitura muda cerca de 2 % por grau."]),
  TAB(["Trecho", "O que faz"], [
    ["`const int PINO_TDS = 34;`", "a entrada analógica. Mudou o fio, muda só aqui"],
    ["`FATOR_K`", "o resultado da calibração (seção 11). Com 1.0, vale a curva do fabricante"],
    ["`lerTensao()`", "lê 30 vezes, põe em ordem, despreza as 5 menores e as 5 maiores e tira a média das 20 do meio. Um pico de ruído não estraga a medida"],
    ["`analogReadMilliVolts()`", "devolve a tensão no pino em milivolts, já corrigida pela calibração de fábrica do ESP32"],
    ["`curvaDoModulo()`", "o polinômio da seção 3.2"],
    ["`ce / (1.0 + 0.02 * (TEMPERATURA - 25.0))`", "a correção de temperatura da seção 2.4"],
    ["`ce25 * FATOR_TDS`", "o TDS em ppm, só para comparar com um medidor de mão que use o fator 0,5"],
  ], [0.40, 0.60]),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("10. Passo 2: temperatura e a leitura no celular"),
  H2("10.1 A montagem completa"),
  ...FIGURA(ESQ("06b_tds_ds18b20_esp32"), "Montagem dos sketches `06b` e `06c`: o + do sensor passa para o GPIO 32 (fio laranja de cima), o A continua no GPIO 34 (amarelo) e entra o DS18B20, com o resistor de 4,7 kΩ entre o fio de dados (verde, no GPIO 4) e o 3V3.", 1.3),
  P("Sonda e DS18B20 ficam **juntos** na água, presos um ao outro com uma abraçadeira, para medirem a mesma solução. Se o DS18B20 não responder, o programa usa 25 °C e avisa na página."),
  H2("10.2 Como funciona"),
  P("O ESP32 cria a **própria rede Wi‑Fi** e roda um pequeno servidor web. O celular entra na rede `Horta-CE`, abre `http://192.168.4.1` e recebe uma página. A página pergunta os dados ao ESP32 a cada 2 s. Não precisa de internet nem do Wi‑Fi da escola."),
  TAB(["Rota", "Quem chama", "O que o ESP32 faz"], [
    ["`/`", "o navegador, ao abrir o endereço", "entrega a página (o texto do arquivo `pagina_tds.h`)"],
    ["`/dados`", "a página, a cada 2 s", "responde com CE, TDS, temperatura, tensão, fator K, faixa e situação"],
    ["`/calibrar?ref=1413`", "o botão Calibrar", "calcula o fator K com a leitura atual e grava na memória"],
    ["`/zerar`", "o botão Apagar a calibração", "volta o K para 1"],
    ["`/faixa?min=1200&max=1600`", "o botão Salvar a faixa", "grava a faixa desejada, em µS/cm"],
  ], [0.32, 0.28, 0.40]),
  ESPACO(),
  ...FIGURA(IMG("pagina_celular.png"), "A página em dois momentos: CE dentro da faixa (verde) e abaixo dela (azul). Capturas feitas no computador, com um simulador que serve o mesmo arquivo `pagina_tds.h` do sketch e inventa as leituras; no ESP32 de verdade a página ainda não foi testada.", 0.85),
  H2("10.3 O programa"),
  CODIGO(INO("06b_tds_esp32_web"), { titulo: "06b_tds_esp32_web.ino" }),
  ESPACO(),
  TAB(["Trecho", "O que faz"], [
    ["`comecarMedida()` e `terminarMedida()`", "a medida em dois tempos: liga o sensor e pede a temperatura; 0,8 s depois, lê os dois. Entre um e outro o `loop()` continua atendendo o celular. Com `delay()` a página travaria"],
    ["`ds18b20.setWaitForConversion(false)`", "faz o pedido de temperatura voltar na hora; a conversão leva cerca de 0,75 s e é lida depois"],
    ["`t != DEVICE_DISCONNECTED_C && t != 85.0`", "−127 °C é sensor desconectado; 85 °C é o valor de partida, antes da primeira conversão. Nos dois casos a leitura não vale"],
    ["`situacao()`", "classifica a leitura: sonda no ar, fim da escala, abaixo, dentro ou acima da faixa. A página pinta o cartão conforme a resposta"],
    ["`calibrar()`", "a conta do fator K (seção 11.3), com duas travas: tensão mínima e K entre 0,25 e 4"],
    ["`Preferences memoria`", "a memória permanente do ESP32: guarda o K e a faixa mesmo sem energia"],
    ["`snprintf(json, ...)`", "monta a resposta de `/dados` num texto só"],
    ["`servidor.handleClient()`", "no `loop()`: atende um pedido do celular, se houver, e volta logo"],
  ], [0.38, 0.62]),
  ESPACO(),
  H2("10.4 Usando"),
  OL(["Instale as bibliotecas **OneWire** e **DallasTemperature** pelo gerenciador do Arduino IDE.",
    "Grave o sketch. A pasta precisa ter os dois arquivos: o `.ino` e o `pagina_tds.h`.",
    "No Monitor Serial (115200 baud) aparecem o nome da rede, a senha e o endereço, e depois uma linha a cada medida.",
    "No celular, entre na rede **Horta‑CE** com a senha `12345678`. O celular avisa que a rede não tem internet: escolha continuar conectado. Se a página não abrir, desligue os dados móveis.",
    "No navegador, digite `http://192.168.4.1` (com `http://`, sem `https`).",
    "Ajuste a faixa desejada para a fase do cultivo e toque em Salvar a faixa."]),
  NOTA("Troque a senha", ["Quem souber a senha da rede pode apagar a calibração. Antes de deixar o ESP32 na bancada, mude `SENHA_DA_REDE` (mínimo de 8 caracteres)."]),
  ESPACO(),
  H2("10.5 A página"),
  P("O arquivo `pagina_tds.h` tem HTML (os blocos), CSS (as cores, dentro de `<style>`) e JavaScript (o que a página faz, dentro de `<script>`). A função `mostrar()` pinta a tela com a resposta do ESP32; `desenhar()` faz o gráfico das últimas 150 leituras, com a faixa desejada em verde; `pedir()` faz um pedido e chama as duas. Se o ESP32 não responder, o cartão fica vermelho com o aviso SEM CONTATO."),
  CODIGO(INO("06b_tds_esp32_web", "pagina_tds.h"), { titulo: "pagina_tds.h" }),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("11. Calibração"),
  H2("11.1 Por que calibrar"),
  P("A curva do fabricante é uma média. Cada sonda tem os eletrodos numa distância um pouco diferente, cada placa tem seus componentes, cada ESP32 mede a tensão com um pequeno erro. A calibração junta tudo isso num número só, o **fator K**, comparando a leitura com uma solução de valor conhecido. O sensor sem calibrar dá número; calibrado, dá medida."),
  H2("11.2 As soluções"),
  TAB(["Solução", "Valor a 25 °C", "Como conseguir"], [
    ["**Padrão de calibração**", "1413 µS/cm", "comprada pronta (frasco ou sachê). É a recomendada pela documentação do módulo, que a chama de 707 ppm"],
    ["A mesma, feita no laboratório", "1413 µS/cm", "cloreto de potássio (KCl) 0,01 mol/L: **0,7456 g de KCl** seco, dissolvido em água destilada até completar 1 L, a 25 °C (método EPA 120.1). Exige balança de 0,001 g e balão volumétrico"],
    ["**Segunda solução, para verificar**", "717,5 µS/cm", "o padrão de 1413 **diluído pela metade**: 50 mL do padrão e água destilada até completar 100 mL, medidos com proveta ou balão. É KCl 0,005 mol/L, que a tabela do Standard Methods 2510 dá como 717,5 µS/cm"],
    ["Outras opções para verificar", "valor do rótulo", "outra solução‑padrão comprada, ou um medidor de mão calibrado, na mesma água"],
  ], [0.28, 0.20, 0.52]),
  ESPACO(),
  P("Repare que metade da concentração **não** dá metade da condutividade: 1413 ÷ 2 seria 706,5, e a tabela dá 717,5. Em solução mais diluída os íons se atrapalham menos e cada um conduz um pouco melhor. A diferença é de 1,6 %, pequena, mas do tamanho do erro que se quer medir. A água destilada da diluição precisa ser boa, com poucos µS/cm; se houver um medidor de mão, confira antes."),
  NOTA("Cuidado com as receitas caseiras", [
    "**Sal de cozinha não é padrão.** Tem iodo, antiumectante e umidade. Uma solução de sal serve para ver a CE subir, não para calibrar. Não encontramos fonte confiável com a receita em gramas de NaCl por litro.",
    "**Água da torneira não serve para preparar padrão:** ela já tem condutividade própria.",
    "**Separe uma porção num copo** e descarte depois do uso. Nunca mergulhe a sonda no frasco e nunca devolva a solução usada.",
    "**Solução‑padrão tem validade.** Frasco aberto absorve gás carbônico e evapora. Escreva a data de abertura no rótulo.",
  ], VERMELHO),
  ESPACO(),
  H2("11.3 A conta do fator K"),
  CODIGO(`K  =  CE verdadeira da solucao, na temperatura em que ela esta  /  CE que a curva deu

Exemplo: solucao de 1413 uS/cm (a 25 C), medida a 27 C, tensao 1,69 V
   CE verdadeira a 27 C  =  1413 x [1 + 0,02 x (27 - 25)]  =  1413 x 1,04  =  1470 uS/cm
   CE pela curva         =  133,42 x 1,69^3 - 255,86 x 1,69^2 + 857,39 x 1,69  =  1362 uS/cm
   K                     =  1470 / 1362  =  1,079

Daqui em diante:   CE a 25 C  =  curva(V)  x  K  /  [1 + 0,02 x (T - 25)]`, { arquivo: false, titulo: "calibração em um ponto" }),
  ESPACO(),
  ...FIGURA(IMG("calibracao_k.png"), "À esquerda, a calibração: uma reta que passa pelo zero e pelo ponto da solução‑padrão; o K é a inclinação. À direita, a verificação numa segunda solução, com a tolerância de ±5 % do projeto (valores de exemplo).", 1.3),
  P("A reta passa pelo zero porque água sem sais não conduz. É a mesma calibração da biblioteca do fabricante e da ferramenta `calibrar.py` da telemetria, que aceita o K só entre 0,25 e 4: fora disso há algo errado com a solução, a sonda ou a fiação."),
  H2("11.4 Passo a passo, pelo celular (sketch 06b)"),
  OL(["Deixe a solução‑padrão e a água destilada na mesma sala por meia hora, para ficarem na temperatura ambiente.",
    "Lave a sonda e o DS18B20 com água destilada e seque encostando o papel, sem esfregar os eletrodos.",
    "Ponha uns 3 dedos de solução‑padrão num copo limpo e seco. Mergulhe a sonda e o DS18B20 **juntos**, no meio do copo, sem encostar no fundo nem na parede.",
    "Mexa de leve para soltar as bolhas presas nos eletrodos e espere **1 minuto** com a leitura parada.",
    "Na página, confira o campo com 1413 e toque em **Calibrar neste valor**. A linha Fator de calibração K muda e a CE passa a mostrar 1,41 mS/cm. Pelo cabo USB, o comando é `c 1413`.",
    "Anote no caderno: data, K, temperatura, marca e lote da solução."]),
  H2("11.5 A verificação em dois pontos"),
  OL(["Enxágue a sonda com água destilada e seque.",
    "Mergulhe na **segunda solução** (717,5 µS/cm, se for o padrão diluído pela metade), que não foi usada na calibração. Espere estabilizar e anote a leitura.",
    "Calcule o erro: (lido − valor da solução) ÷ valor da solução × 100.",
    "**Critério do projeto: até ±5 %.** Para 717,5, a leitura precisa ficar entre 682 e 753 µS/cm. Passou, o sensor está pronto. Não passou, veja a tabela abaixo.",
    "Volte à solução de 1413 e confira que a leitura continua em 1413 ± 2 %."]),
  TAB(["Resultado", "Causa provável", "O que fazer"], [
    ["Erro de 5 a 15 % no segundo ponto, certo em 1413", "a curva genérica não acompanha esta sonda longe do ponto calibrado", "calibrar com uma solução mais perto do ponto de trabalho, ou aceitar e anotar: a bancada trabalha perto de 1400"],
    ["Leitura que não para de andar", "bolhas nos eletrodos, solução ainda mudando de temperatura ou sonda suja", "mexer, esperar, limpar (seção 14)"],
    ["K recusado (fora de 0,25 a 4)", "solução errada ou vencida, sonda mal encaixada, fio A no pino errado", "conferir o frasco, o conector de 2 pinos e a tensão no Monitor Serial"],
    ["K muito diferente do da calibração anterior", "sonda suja ou solução contaminada", "limpar a sonda, abrir solução nova e repetir"],
  ], [0.32, 0.34, 0.34]),
  ESPACO(),
  NOTA("De quanto em quanto tempo", ["Na primeira semana, confira na solução de 1413 a cada dois ou três dias, para conhecer o sensor. Depois, **uma vez por mês**, sempre depois de limpar a sonda e antes do teste de aceitação do projeto. Se a conferência der mais de 3 % de diferença, calibre de novo."]),
  ESPACO(),
  H2("11.6 Cuidados que mudam a leitura"),
  UL(["**Longe das bordas.** A corrente entre os eletrodos se espalha pela água em volta. Perto da parede ou do fundo, parte do caminho fica bloqueada e a leitura cai. A documentação do módulo avisa: a sonda não pode ficar muito perto da borda do recipiente. Use a **mesma posição** na calibração e na medida.",
    "**Eletrodos cobertos, sem bolhas.** Bolha presa numa agulha diminui a área de contato e a leitura cai.",
    "**Líquido parado ou em movimento lento.** No reservatório, longe do jato do retorno e da entrada da bomba.",
    "**Sem tocar nos eletrodos com os dedos:** gordura isola o metal.",
    "**Calibre na montagem definitiva:** mesma placa, mesma sonda, mesmo ESP32, mesma alimentação. Trocou qualquer um deles, calibre de novo."]),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("12. A sonda de condutividade e a sonda de pH na mesma água"),
  P("O sensor de condutividade **aplica tensão na solução**. A sonda de pH mede uma tensão minúscula, de 59 mV por unidade de pH, entre o eletrodo de vidro e a solução. Com as duas na mesma água e ligadas ao mesmo circuito, a tensão da primeira aparece como erro na segunda. A documentação oficial do módulo não fala disso, mas o problema está descrito nos fóruns:"),
  TAB(["Fonte", "O que relata"], [
    ["Fórum da DFRobot (2019)", "um usuário com o sensor TDS e o de pH viu a leitura do pH despencar depois de ler o TDS e levar mais de 10 minutos para voltar. A equipe da DFRobot respondeu que os medidores de TDS e de condutividade injetam sinal elétrico no líquido e recomendou um **isolador analógico** no sensor de TDS. No relato, cortar a alimentação com transistores não tinha resolvido"],
    ["Fórum do Arduino", "usuários contam que só desconectando o medidor de TDS o pH funcionava; sugerem alimentar cada sensor só na hora da própria leitura e deixar a condutividade por último"],
    ["Atlas Scientific", "o isolador é necessário quando o sensor capta interferência de outras sondas ou de bombas na mesma água"],
  ], [0.24, 0.76]),
  ESPACO(),

  H2("12.1 O que se mediu no Espaço CRIA"),
  P(`Em ${E.data} o problema apareceu na bancada. O nó de pH (\`teste/no12\`) marcava cerca de ${n(SL.manha, 1)} na solução da horta, e o medidor manual marcava ${n(E.medidor_manual, 1)}. O nó da condutividade (\`teste/no13\`) rodava um programa de ensaio que deixava o sensor **ligado o tempo todo**, com o + no 3V3. Tirando e pondo as sondas no balde, o efeito se repetiu quatro vezes, sempre na leitura seguinte de pH, dez segundos depois:`),
  TAB(["O que foi feito", "pH lido antes", "pH lido depois"], [
    ["Sonda de pH entra no balde onde está a de condutividade", "6,5 (num copo de água mineral)", `${n(SL.manobra2)}`],
    ["Sonda de condutividade sai do balde", `${n(SL.manobra2)}`, `${n(SL.manobra3)}`],
    ["Sonda de condutividade volta ao balde", `${n(SL.manobra7_antes)}`, `${n(SL.manobra7_primeira, 1)} na leitura seguinte; ${n(SL.manobra7_fim, 1)} depois de 20 minutos`],
    ["Sonda de condutividade sai do balde de novo", `${n(SL.manobra8_antes, 1)}`, `${n(SL.manobra8_depois, 1)}`],
  ], [0.5, 0.22, 0.28]),
  ESPACO(),
  UL([`**Sozinha no balde, a sonda de pH leu entre ${n(SL.ph_sozinho_min)} e ${n(SL.ph_sozinho_max)}.** Com o sensor de condutividade ligado na mesma solução, leu de ${n(SL.deslocamento_min, 1)} a ${n(SL.deslocamento_max, 1)} unidades a mais.`,
    "**O deslocamento não é fixo.** Variou de 2 a mais de 3 unidades no mesmo dia e continuou subindo por 15 minutos depois de a sonda entrar. Não dá para corrigir subtraindo um número.",
    "**O ruído do pH não vem do sensor de condutividade.** Ele é do mesmo tamanho com a sonda de condutividade dentro ou fora do balde.",
    "**O filtro de redução de ruído do servidor não é a causa:** ele trabalha com números que o nó já publicou, e a tensão medida pelo próprio nó já vem deslocada."]),
  P("O registro completo, com as figuras e os dados, é o caderno de laboratório em `validacao/interferencia-ph-condutividade-2026-12-03/`, no repositório telemetria‑cria."),

  H2("12.2 A solução, em três partes"),
  TAB(["O que muda", "Onde", "Por quê"], [
    ["O sensor fica desligado e só é ligado durante a medida", "no nó: o + do sensor vai ao **GPIO 32**, e não ao 3V3", "desligado, o sensor não aplica tensão na solução. Ele fica ligado cerca de 1 s a cada 13 s. Os 3 a 6 mA do módulo cabem com folga num pino do ESP32"],
    ["O nó **avisa** o servidor antes de ligar o sensor", "no nó: mensagem `tds-ligado`; no servidor: `src/interferencia.js`", "a leitura de pH que cair nesse segundo pode sair deslocada. Com o aviso, o servidor sabe qual é e não a usa na estimativa"],
    ["A condutividade é medida a cada **13 s**, e não a cada 10 s", "no nó", "o nó do pH mede a cada 10 s. Com 10 s nos dois, a medida da condutividade cairia sempre no mesmo ponto do ciclo do pH: ou nunca atrapalharia, ou atrapalharia **todas** as leituras por horas"],
  ], [0.3, 0.3, 0.4]),
  ESPACO(),
  ...FIGURA(IMG("liga_desliga.png"), "O sensor de condutividade fica ligado cerca de 1 s a cada 13 s (laranja) e avisa o servidor antes (triângulo azul). A faixa cinza é o trecho que o servidor deixa fora do filtro do pH. Como o pH é lido a cada 10 s, só de vez em quando uma leitura cai nesse trecho.", 1.2),
  P(`Como 13 e 10 não têm divisor comum, a medida da condutividade avança 3 s dentro do ciclo do pH a cada vez e só volta ao mesmo ponto depois de 130 s. O trecho que o servidor descarta dura ${n(FN.trecho_descartado_s, 2)} s, menos que esses 3 s: por isso nunca caem duas leituras de pH seguidas. Em média, cai uma em cada seis.`),
  NOTA("E o nó `horta/no1`?", ["O nó da bancada lê o pH e a condutividade **no mesmo ESP32**. O programa dele lê primeiro o pH, com o sensor de condutividade desligado, e só depois liga o sensor para ler a condutividade. Não precisa do aviso nem dos 13 s. O aviso serve para quando os dois sensores estão em **nós diferentes**, como neste tutorial."]),

  H2("12.3 No programa do nó"),
  P("Os trechos abaixo são do sketch `06d_tds_esp32_telemetria_so_tds`, o que roda no nó `teste/no13`. O `06c` tem as mesmas linhas, com o termômetro a mais. Primeiro os ajustes:"),
  CODIGO(TRECHO(INO("06d_tds_esp32_telemetria_so_tds"), "const int PINO_ALIMENTACAO_TDS", "const uint32_t INTERVALO_MS"), { arquivo: false, titulo: "06d: os ajustes do liga e desliga" }),
  ESPACO(),
  TAB(["Constante", "O que faz"], [
    ["`PINO_ALIMENTACAO_TDS = 32`", "o pino que alimenta o sensor: em nível alto entrega 3,3 V; em nível baixo, 0 V"],
    ["`DESLIGAR_TDS_ENTRE_LEITURAS`", "com `true`, o sensor só é ligado na medida. Com `false`, fica ligado sempre (serve para comparar)"],
    ["`ESPERA_TDS_LIGADO_MS = 800`", `tempo entre ligar o sensor e começar a ler. O ensaio mostrou que ${n(RS.t99_s, 1)} s bastariam (seção 12.5)`],
    ["`AVISO_ANTES_DE_LIGAR_MS = 150`", "antecedência do aviso: a mensagem precisa chegar ao servidor antes da leitura de pH que será atrapalhada"],
    ["`TEMPO_AVISADO_MS`", "o tempo escrito no aviso: antecedência, espera e medida, com folga. Dá 1150 ms"],
    ["`INTERVALO_MS = 13000`", "uma medida a cada 13 s"],
  ], [0.4, 0.6]),
  ESPACO(),
  P("A leitura liga o sensor, espera, lê e desliga. Fica dentro da função de leitura, e não no `loop()`, porque a ferramenta de calibração pela USB lê o sensor por essa mesma função:"),
  CODIGO(TRECHO(INO("06d_tds_esp32_telemetria_so_tds"), "// Condutividade a 25 C, em uS/cm, pela curva do fabricante", "return ce / (1.0") + "\n}", { arquivo: false, titulo: "06d: liga, espera, lê e desliga" }),
  ESPACO(),
  P("No laço principal, o aviso sai **antes** de o sensor ligar:"),
  CODIGO(TRECHO(INO("06d_tds_esp32_telemetria_so_tds"), "void loop() {", "double condutividade = calibracao.ler"), { arquivo: false, titulo: "06d: avisa e mede" }),
  ESPACO(),
  P("A mensagem publicada é `cria/teste/no13/tds-ligado` com valor 1150 e unidade `ms`. Ela diz: “a partir de agora, o sensor fica ligado por 1150 ms”. O formato está no catálogo de tópicos do repositório telemetria‑cria, seção 4.4."),
  NOTA("O fio + precisa estar no GPIO 32", ["Com o + no 3V3 o programa não consegue desligar o sensor, e o pH continua deslocado. Ao ligar, o sketch `06d` confere: se a saída do sensor não for a zero com o pino desligado, ele escreve no Monitor Serial **“o sensor parece ligado o tempo todo”**. No ensaio foi exatamente isso que aconteceu na primeira gravação."], VERMELHO),

  H2("12.4 No servidor"),
  P("O servidor grava o aviso como qualquer leitura. O módulo `servidor/src/interferencia.js` guarda os trechos avisados e responde se uma leitura caiu dentro de algum deles:"),
  CODIGO(`// Para cada grandeza filtrada, o marcador que a atrapalha e as folgas.
export const INTERFERENCIAS = Object.freeze({
  ph: Object.freeze({ marcador: 'tds-ligado', antesMs: 300, depoisMs: 700 }),
});

// Aviso recebido: o sensor fica ligado de t ate t + duracaoMs.
registrar(t, duracaoMs) {
  janelas.push({ inicio: t, fim: t + Math.min(duracaoMs, MAIOR_DURACAO_MS) });
}
// A leitura feita em t caiu num trecho avisado (com as folgas da regra)?
cobre(t, { antesMs, depoisMs }) {
  return janelas.some((j) => t >= j.inicio - antesMs && t <= j.fim + depoisMs);
}`, { arquivo: false, titulo: "servidor/src/interferencia.js (resumo)" }),
  ESPACO(),
  UL(["**As folgas** (0,3 s antes e 0,7 s depois) cobrem a diferença entre os relógios dos dois nós e a duração da própria medida de pH, que leva 0,15 s e tem a hora marcada no fim.",
    "**A leitura que caiu no trecho não entra na estimativa** do filtro de redução de ruído. A estimativa fica como estava.",
    "**Nada se perde no banco:** a leitura bruta continua gravada. Na aba “pH com redução de ruído” do painel ela aparece como uma cruz, e o CSV tem a coluna `descartada`.",
    "**Vale para o projeto inteiro:** supõe‑se que as sondas de um projeto estão no mesmo reservatório."]),

  H2("12.5 O ensaio da correção"),
  P(`No mesmo dia, o programa novo foi gravado no nó \`teste/no13\` e as duas sondas voltaram ao balde por ${n(FN.minutos, 0)} minutos, das ${FN.entrada} às ${FN.fim}.`),
  ...FIGURA(IMG("ensaio_antes_e_depois.png"), "O pH lido pelo nó ao longo da tarde. Na primeira faixa cinza o sensor de condutividade estava no balde e ligado o tempo todo; na segunda, no balde e ligado só na medida. As cruzes são as leituras que o servidor descartou.", 1.15),
  TAB(["Pergunta", "Resposta", "Medida"], [
    ["Ligar o sensor só na medida acaba com o deslocamento do pH?", "**Sim**", `pH de ${n(FN.ph_juntas)} com as duas sondas no balde e de ${n(FN.ph_sozinha)} com a de pH sozinha. Com o sensor sempre ligado: de ${n(SL.manobra7_primeira, 1)} a ${n(SL.manobra7_max, 1)}`],
    ["0,8 s de espera bastam para o sensor responder?", "**Sim**", `na solução da horta a saída chega a 99 % do valor final em ${n(RS.t99_s, 1)} s`],
    ["Os 3,3 V de um pino do ESP32 bastam para alimentar o sensor?", "**Sim**", `diferença de ${n(AL.diferenca_mv, 0)} mV (${n(AL.diferenca_pct, 1)} %) para o pino de 3,3 V. A calibração feita no 3V3 continua valendo`],
    ["Quantas leituras de pH o servidor descarta?", `${n(FN.descartadas_pct, 0)} %`, `${FN.descartadas} de ${FN.leituras}, ${FN.seguidas === 0 ? "nunca duas seguidas" : FN.seguidas + " vezes duas seguidas"}`],
    ["A leitura de pH feita com o sensor ligado sai errada?", "**Não se viu**", `${FN.com_sensor_ligado} leituras nessa condição, com mediana a ${n(FN.desvio_com_sensor_ligado)} pH das outras. São poucas: o descarte fica como proteção`],
  ], [0.4, 0.15, 0.45]),
  ESPACO(),
  P(`O resultado mais importante é o primeiro. O efeito de 1 s de sensor ligado é muito menor que o do sensor sempre ligado, que levou minutos para chegar a 3 unidades de pH. Por isso o que resolve é **ligar o sensor só na medida**; o aviso e o descarte no servidor são uma segunda proteção, para a leitura que coincidir.`),
  ...FIGURA(IMG("ensaio_ph_por_fase.png"), "Cada leitura de pH do ensaio da correção, pelo tempo entre o aviso do nó da condutividade e a leitura. As leituras feitas com o sensor ligado (faixa roxa) ficaram junto das outras.", 1.15),
  H2("12.6 Quanto tempo o sensor leva para responder: o sketch 06e"),
  P("Para saber se a espera de 0,8 s bastava, foi escrito um programa de diagnóstico. Ele liga o sensor pelo GPIO 32, anota a saída por 3 s, desliga e continua anotando por mais 1 s. Não usa Wi‑Fi nem biblioteca: os números saem no Monitor Serial."),
  CODIGO(INO("06e_tds_tempo_de_resposta"), { titulo: "06e_tds_tempo_de_resposta.ino" }),
  ESPACO(),
  ...FIGURA(IMG("ensaio_resposta.png"), "Saída do sensor ao ser ligado (em 0 s) e desligado (em 3 s), na solução da horta e na água mineral. Cada ponto é a média de 50 ms.", 1.1),
  TAB(["Tempo depois de ligar", "Saída na solução da horta"], [
    ["0,05 s", `${n(RS.aos50_v)} V`],
    ["0,1 s", `${n(RS.aos100_v)} V`],
    ["0,2 s", `${n(RS.aos200_v)} V`],
    ["0,8 s (a espera do programa)", `${n(RS.aos800_v)} V`],
    ["de 2 a 3 s", `${n(RS.estavel_v)} V`],
  ], [0.5, 0.5]),
  ESPACO(),
  UL([`**A subida é rápida:** 99 % do valor final em ${n(RS.t99_s, 1)} s. A espera de 0,8 s tem folga de quatro vezes.`,
    `**A descida é mais lenta:** depois de desligado, a saída ainda estava em ${n(RS.depois_100_v)} V com 0,1 s e em ${n(RS.depois_1000_v)} V com 1 s. Por isso a folga do servidor é maior depois do fim avisado que antes.`,
    `**Na água mineral o ensaio não serve:** a saída fica em ${n(RS.mineral_estavel_mv, 0)} mV, colada no piso do conversor do ESP32, que nesta placa foi de ${E.piso_do_conversor_mv} mV.`,
    `**A saída traz o zumbido da rede elétrica.** Lida a cada 10 ms, ela oscilava num desenho que se repetia a cada 50 ms: são os 60 Hz da rede, captados pela água. Na solução, a diferença entre a menor e a maior amostra de uma janela de 50 ms foi de cerca de ${n(RS.zumbido_mv, 0)} mV. Os programas dos nós tiram a média de 30 amostras em 150 ms, que são 9 ciclos da rede, e por isso a leitura publicada não mostra o zumbido.`]),
  ...FIGURA(IMG("ensaio_alimentacao.png"), "Saída estável do sensor na solução da horta, com o fio + no GPIO 32 e no 3V3. A leitura caía devagar durante todo o ensaio; descontada a queda, as duas alimentações dão o mesmo valor.", 1.1),
  NOTA("O que continua em aberto", [
    `**Um ensaio longo.** O da correção durou ${n(FN.minutos, 0)} minutos. Falta conferir em 24 horas se o pH se mantém e quantas leituras são descartadas.`,
    `**O que acontece logo depois de o sensor desligar.** As ${FN.logo_depois_n} leituras de pH feitas nos 4 s seguintes ao trecho descartado saíram ${n(FN.logo_depois_diferenca)} pH abaixo das outras, e uma leitura aceita, ${n(FN.afastada_fase_s, 1)} s depois do aviso, marcou ${n(FN.afastada_ph, 1)}. É pouco dado para afirmar. Se um ensaio longo confirmar, a folga \`depoisMs\` do servidor deve aumentar.`,
    "**O ruído do pH no balde.** É seis vezes maior no balde que num copo parado, com ou sem o sensor de condutividade. O zumbido de 60 Hz é o principal suspeito, porque o balde tem a bomba ligada à tomada. Falta medir.",
    "**A condutividade contra o medidor manual,** com o sensor já ligado pelo GPIO 32.",
    "**O nó `horta/no1`,** que lê os dois sensores no mesmo ESP32, não foi ensaiado.",
    "**O isolador analógico** recomendado pela DFRobot não foi necessário neste ensaio. Se o pH voltar a desviar com o sensor ligado só na medida, é o próximo passo.",
  ], VERMELHO),
  ESPACO(),
  P("Na bancada, ponha as duas sondas **o mais longe possível** uma da outra dentro do reservatório, como na figura 1."),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("13. Passo 3: o nó na Rede de Telemetria"),
  H2("13.1 O que muda em relação ao sketch 06b"),
  P("O ESP32 deixa de criar a própria rede e entra no **Wi‑Fi da telemetria**. Em vez de servir uma página, publica as leituras no servidor da escola com a biblioteca **CriaTelemetria**, que cuida de tudo o que não é sensor: conectar e reconectar, acertar o relógio pelo servidor, numerar as leituras e guardar na memória as que não puderem ser enviadas."),
  TAB(["", "Sketch `06b` (celular)", "Sketch `06c` (telemetria)"], [
    ["Rede", "a própria, `Horta-CE`", "o Wi‑Fi da telemetria"],
    ["Quem vê", "um celular perto da bancada", "qualquer computador ou celular na rede, pelo painel"],
    ["Histórico", "as últimas 150 leituras, enquanto a página está aberta", "tudo, no banco de dados, com exportação em CSV"],
    ["Calibração", "pela página ou pelo Monitor Serial; fator K", "pela ferramenta `calibrar.py`, na USB; a reta fica no nó"],
    ["Sem calibrar", "mostra a leitura com K = 1", "**não publica** a condutividade"],
    ["Intervalo de medida", "5 s", "**13 s**, com o aviso `tds-ligado` antes de ligar o sensor (seção 12)"],
    ["Placa no Arduino IDE", "ESP32 Dev Module", "DOIT ESP32 DEVKIT V1"],
  ], [0.2, 0.4, 0.4]),
  ESPACO(),
  H2("13.2 O programa"),
  CODIGO(INO("06c_tds_esp32_telemetria"), { titulo: "06c_tds_esp32_telemetria.ino" }),
  ESPACO(),
  TAB(["Trecho", "O que faz"], [
    ["`CriaNo no(PROJETO, NO);`", "o nó. Publica em `cria/teste/no7/...`"],
    ["`CriaCalibracao calibracao(no, ...)`", "guarda a reta de cada sensor na memória do nó e atende a ferramenta de calibração pela USB"],
    ["`SIMULAR_SENSORES`", "com 1, o nó inventa leituras: serve para testar a rede e o painel antes de montar. A reta do ensaio fica noutro espaço da memória"],
    ["`condutividadeSemCalibrar()`", "a leitura “bruta”: curva do fabricante e correção de temperatura. Devolve `NAN` (não é número) se faltar a temperatura ou se a tensão estiver fora da faixa"],
    ["`calibracao.sensor(\"condutividade\", \"uS/cm\", ..., 1.0, 0.0, true)`", "registra o sensor: medida = 1 × bruto + 0 até a calibração; o `true` diz que ele **exige** calibração"],
    ["`no.iniciar(...)`", "liga Wi‑Fi, broker e relógio, com os dados do `credenciais.h`"],
    ["`no.manter()`", "em todo `loop()`: reconecta o que caiu e reenvia a fila"],
    ["`no.aCada(INTERVALO_MS)`", "verdadeiro a cada 13 s, e só depois de o relógio estar certo. São 13 s, e não os 10 s dos outros nós, para a medida não coincidir sempre com a leitura do nó do pH (seção 12.2)"],
    ["`no.publicar(\"tds-ligado\", TEMPO_AVISADO_MS, \"ms\")`", "o aviso ao servidor, 0,15 s antes de ligar o sensor: “vou ficar ligado por 1150 ms”"],
    ["`no.publicar(\"condutividade\", valor, \"uS/cm\")`", "publica a leitura, ou guarda na fila se não houver conexão"],
  ], [0.44, 0.56]),
  ESPACO(),
  NOTA("Sem termômetro: o sketch 06d", ["O `06d_tds_esp32_telemetria_so_tds` é o `06c` sem o DS18B20: só o sensor de condutividade, com a temperatura da água escrita à mão no programa e a reta de calibração também. Publica a mais a tensão da saída do sensor (`tensao`), que mostra se a sonda está no ar ou se o módulo saturou. É o programa do nó `teste/no13`, usado nos ensaios de dezembro de 2026."]),
  ESPACO(),
  P("A unidade vai escrita `uS/cm`, sem a letra grega: o catálogo de tópicos só aceita caracteres simples, para não dar erro no Arduino nem no CSV. O painel mostra µS/cm."),
  H2("13.3 Preparar e gravar"),
  OL(["**Biblioteca.** Copie a pasta `firmware/biblioteca-cria` do repositório telemetria‑cria para a pasta `libraries` do Arduino (ela aparece como CriaTelemetria) e instale a **PubSubClient**, a **OneWire** e a **DallasTemperature**.",
    "**Credenciais.** Na pasta do sketch, copie `credenciais.exemplo.h` com o nome `credenciais.h` e preencha: nome e senha do Wi‑Fi da telemetria, IP do servidor, `MQTT_USUARIO \"teste\"` e a senha do projeto `teste`, que o coordenador fornece.",
    "**Nome do nó.** Abra o painel, veja quais nós do projeto `teste` já existem e escolha um número livre em `NO`.",
    "**Primeiro sem sensor.** Mude `SIMULAR_SENSORES` para 1, grave e confira se a temperatura chega ao painel. Volte para 0.",
    "**Grave** com a placa DOIT ESP32 DEVKIT V1 e abra o Monitor Serial em 115200 baud. As linhas com `[cria]`, `[cal]` e `[ce]` dizem o que está acontecendo."]),
  CODIGO(`arduino-cli compile --fqbn esp32:esp32:esp32doit-devkit-v1 \\
    --library /caminho/telemetria-cria/firmware/biblioteca-cria \\
    aula-agua/codigo/06c_tds_esp32_telemetria`, { arquivo: false, titulo: "pela linha de comando" }),
  ESPACO(),
  NOTA("A senha nunca vai para o git", ["O arquivo `credenciais.h` está no `.gitignore` do repositório. Só o `credenciais.exemplo.h`, sem senhas, é versionado. Se uma senha for enviada ao GitHub por engano, avise o coordenador: ela precisa ser trocada no servidor."], VERMELHO),
  ESPACO(),
  H2("13.4 Calibrar o nó pela USB"),
  P("Na telemetria, a calibração é feita com o notebook ao lado, pela ferramenta `calibracao/calibrar.py` do repositório telemetria‑cria. Feche o Monitor Serial antes: a porta só aceita um programa de cada vez."),
  CODIGO(`py calibracao/calibrar.py --porta COM5 --listar            (mostra as retas gravadas no no)
py calibracao/calibrar.py --porta COM5 condutividade       (conduz a calibracao)`, { arquivo: false, titulo: "na pasta do repositório telemetria-cria (no Linux: python3 e /dev/ttyUSB0)" }),
  ESPACO(),
  OL(["A ferramenta mostra a reta atual e pede a solução de 1413 µS/cm.",
    "Mergulhe a sonda **e o DS18B20 juntos**, como na seção 11.4. A ferramenta espera estabilizar, coleta as amostras e calcula a reta, que passa pelo zero e pelo ponto da solução.",
    "Ela pede a **solução de verificação** e compara com o critério de ±5 %.",
    "Se passou, grava a reta no nó e registra os pontos em `calibracao/`, com data.",
    "A partir daí o nó publica a condutividade."]),
  P("A inclinação da reta gravada é o mesmo fator K da seção 11.3. A ferramenta acrescenta o que a página do celular não tem: espera controlada, desvio entre as amostras, verificação obrigatória e registro em arquivo."),
  H2("13.5 No painel"),
  P("O painel abre em `http://IP_DO_SERVIDOR:3000`, em qualquer aparelho da rede da telemetria. O servidor não precisa ser configurado: ele grava e mostra sozinho qualquer grandeza que siga o catálogo. O nó aparece com o estado on‑line, o tempo desde a última leitura, a perda estimada e um gráfico da última hora para cada grandeza."),
  ...FIGURA(IMG("painel_telemetria.png"), "O painel da telemetria com o nó `teste/no7`. É o painel de verdade (os arquivos de `servidor/painel` do repositório), alimentado por um simulador com leituras inventadas: a CE cai devagar e sobe num degrau quando alguém repõe nutriente. Com o servidor e o sensor reais a captura ainda não foi feita.", 1.3),
  UL(["**CSV deste nó** baixa as leituras para a planilha, no padrão brasileiro (ponto e vírgula, vírgula decimal).",
    "**Perda estimada** vem da numeração das leituras: é o critério de menos de 1 % em 24 h.",
    "**Off‑line** aparece em cerca de 8 s se o nó cair.",
    "**Para conferir sem o painel,** num computador da rede: `mosquitto_sub -h IP_DO_SERVIDOR -u teste -P SENHA -t \"cria/teste/#\" -v`."]),
  NOTA("E para levar à bancada?", ["O nó da bancada é o `horta/no1`, que já tem o sensor de condutividade previsto na entrada A1 do ADS1115 e a alimentação no GPIO 32. O sensor testado e conhecido neste tutorial é ligado lá, e a calibração é refeita no próprio `horta/no1`, com a mesma ferramenta. Um nó novo no projeto `horta` exigiria acrescentar a linha no catálogo de tópicos, por pull request."]),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("14. Cuidados com a sonda"),
  TAB(["Quando", "O que fazer"], [
    ["Toda semana", "tirar a sonda, olhar os eletrodos e enxaguar com água limpa. Limo e crosta branca baixam a leitura"],
    ["Limo ou alga", "água morna com uma gota de detergente e escova de dentes macia; enxaguar bem"],
    ["Crosta branca (sais e calcário)", "alguns minutos em vinagre diluído; enxaguar bem com água destilada"],
    ["Todo mês", "conferir na solução de 1413 µS/cm (seção 11) e anotar o resultado"],
    ["A cada troca da solução", "lavar a sonda junto com o reservatório"],
    ["Sonda fora de uso", "lavar, secar e guardar seca. Diferente da sonda de pH, ela não precisa ficar molhada"],
    ["Sempre", "conector e placa secos, dentro da caixa; cabo com um laço para baixo antes de entrar na caixa, para a água que escorre pingar antes"],
  ], [0.28, 0.72]),
  ESPACO(),
  P("Os eletrodos são de metal e ficam mergulhados numa solução de sais. A documentação diz que a corrente alternada evita a polarização, mas não encontramos fonte sobre o desgaste em imersão contínua por meses. O histórico do fator K, anotado a cada calibração, é o que vai mostrar se a sonda está mudando."),

  // ---------------------------------------------------------------
  H1("15. Problemas comuns"),
  TAB(["Sintoma", "Causa provável", "O que fazer"], [
    ["Leitura parada no mínimo, com a sonda na água", "sonda fora do conector de 2 pinos; fio A no pino errado; sensor sem alimentação", "conferir os conectores; medir a tensão entre + e − da placa"],
    ["Leitura no fim da escala", "solução acima de 2,2 mS/cm, ou curto entre os eletrodos", "diluir uma amostra pela metade com água destilada e dobrar o resultado (valor aproximado)"],
    ["Leitura pulando", "bolhas, sonda no jato do retorno, mau contato na protoboard", "mudar a sonda de lugar; refazer os jumpers"],
    ["Leitura cai quando a sonda encosta na parede", "efeito de borda", "manter a sonda no meio, sempre na mesma posição"],
    ["Temperatura 25,0 °C fixa e aviso “sem DS18B20”", "resistor de 4,7 kΩ faltando ou fio de dados no pino errado", "conferir o resistor entre o amarelo e o 3V3 e o GPIO 4"],
    ["CE muda ao longo do dia sem ninguém mexer", "evaporação e consumo de água (seção 6.3); temperatura sem correção", "normal até uns 10 a 20 %; conferir se o DS18B20 está lendo"],
    ["O pH do painel sobe 2 ou 3 unidades quando este sensor está na água", "sensor de condutividade ligado o tempo todo: fio + no 3V3, ou programa que não desliga o sensor", "passar o + para o GPIO 32 e gravar o `06c` ou o `06d` (seção 12)"],
    ["Monitor Serial: “o sensor parece ligado o tempo todo”", "o fio + não está no GPIO 32", "conferir o fio; com o pino desligado a saída A tem de ir a zero"],
    ["Na aba do pH aparecem cruzes de vez em quando", "leituras de pH feitas com este sensor ligado, que o servidor deixou fora da estimativa", "é o esperado: cerca de uma em cada seis (seção 12.4)"],
    ["O ESP32 reinicia ao ligar o Wi‑Fi", "cabo USB ou carregador fraco", "carregador de 5 V e 1 A ou mais; cabo curto"],
    ["O celular entra na rede, mas a página não abre", "dados móveis ligados, ou foi digitado `https`", "desligar os dados móveis; digitar `http://192.168.4.1`"],
    ["Monitor Serial: “condutividade sem calibrar”", "o nó `06c` exige calibração", "rodar o `calibrar.py` (seção 13.4)"],
    ["O nó não aparece no painel", "credenciais erradas; `MQTT_USUARIO` diferente do projeto; nome de nó repetido", "ler as mensagens `[cria]` no Monitor Serial"],
    ["Medidor de mão mostra outro valor em ppm", "fator diferente (0,5, 0,64 ou 0,7)", "comparar em mS/cm ou µS/cm (seção 2.3)"],
  ], [0.32, 0.34, 0.34]),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("16. Vídeos para ver o sensor funcionando"),
  P("Os links abaixo foram conferidos um a um: o título e o canal são os que o YouTube informa para cada endereço. **Os vídeos não foram assistidos**; a descrição do conteúdo vem do título e do texto que acompanha cada um. Não apareceu, na busca, nenhum vídeo em português que use este módulo com ESP32; vale procurar no YouTube por “sensor TDS ESP32” e “calibrar sensor TDS Arduino”."),
  TAB(["Vídeo e canal", "Idioma", "O que traz", "Endereço"], [
    ["“Tutorial TDS Meter DFRobot Gravity dengan board ESP32 melalui Arduino IDE”, Tech Wan", "indonésio", "o sensor da DFRobot com ESP32; trata da adaptação da biblioteca para o ESP32", "youtube.com/watch?v=5YpO9QIir24"],
    ["“how to calibrate EC TDS sensor || EC TDS sensor using ESP32 and arduino”, Project ID", "título em inglês", "calibração de sensor de CE/TDS com ESP32 e Arduino", "youtube.com/watch?v=b-xSdP-ZxNA"],
    ["“Sensor TDS Meter Arduino, UPGRADE tombol Kalibrasi dan setting alarm HH”, Tech Wan", "indonésio", "sensor TDS com Arduino, calibração gravada na memória e alarme; uso em hidroponia", "youtube.com/watch?v=fQkFe9SeV_M"],
    ["“Adding water level sensor and EC sensor to my growbox, Sagemoss Fen”, RoboGroMo", "inglês", "cita o TDS Meter V1.0 da Keyestudio como sensor de CE barato, com gráficos de testes", "youtube.com/watch?v=kz9u0H7kvOA"],
    ["“ESP32 Hydroponic System, DIY Hydroponics System using pH Sensor, EC, DS18B20, & A02YYUW Sensor”, Electronic Clinic", "inglês", "hidroponia com ESP32, pH, CE e DS18B20 juntos", "youtube.com/watch?v=YS2lf6HYxPw"],
    ["“DIY IoT Water Quality Monitoring System | TDS Sensor, ESP32 & Arduino IoT Cloud”, Neura Innovation", "inglês", "sensor TDS com ESP32 e ADS1115, como no nó `horta/no1`", "youtube.com/watch?v=mMy1FUcdX90"],
    ["“Smart Water Quality Monitoring with TDS Sensor, ESP32, ThingSpeak, and Blynk | IoT Tutorial”, Tech Trends Shameer", "inglês", "sensor TDS com ESP32 enviando dados para a nuvem", "youtube.com/watch?v=NWdImk5s6IA"],
    ["“DFROBOT TDS Meter Sensor With Arduino & LCD || Measure Water Quality in PPM || Techeonics @dfrobot”, TECHEONICS", "inglês", "o sensor da DFRobot com Arduino e visor LCD", "youtube.com/watch?v=-CXHtn1bhIg"],
    ["“¿Cómo MEDIR la CALIDAD del AGUA con un SENSOR TDS para ARDUINO? | TUTORIAL FÁCIL”, vadechips", "espanhol", "sensor TDS com Arduino", "youtube.com/watch?v=Ysq6PQtlKZw"],
    ["“Como calibrar o Medidor de bolso para EC/TDS para Hidroponia – GroLine HI98318”, Hanna Brasil", "português", "calibração de um medidor de mão comercial: não é este módulo, mas mostra o procedimento com solução‑padrão", "youtube.com/watch?v=kvS2KV-8aLw"],
  ], [0.36, 0.11, 0.28, 0.25]),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("17. O que foi e o que não foi verificado"),
  TAB(["Item", "Situação"], [
    ["Sketches `06` e `06b`", "compilam com `arduino-cli` para `esp32:esp32:esp32` (core 3.x). **Não foram gravados numa placa**"],
    ["Sketch `06c`", "compila para `esp32:esp32:esp32doit-devkit-v1` com a CriaTelemetria 0.2.0. **Não foi gravado nem ligado ao servidor**; o aviso `tds-ligado` e os 13 s foram ensaiados no `06d`, que tem as mesmas linhas"],
    ["Sketches `06d` e `06e`", "gravados no nó `teste/no13` em 03/12/2026. O `06d` ficou ligado ao servidor da escola, com as duas sondas no balde da horta"],
    ["Sensor, sonda e DS18B20", "nada foi montado. Tensões, tempos e limites vêm da documentação e do programa do `horta/no1`"],
    ["Anúncio do Mercado Livre", "não abriu sem login. O modelo foi tomado pelo nome do anúncio, TDS Meter V1.0"],
    ["Página do celular", "aberta no computador, com simulador. Não foi aberta num celular ligado a um ESP32"],
    ["Painel da telemetria", "o painel real, com leituras de um simulador. Não é captura do servidor da escola"],
    ["Calibração e critério de ±5 %", "o procedimento está descrito; **nenhuma calibração foi feita**. Só o ensaio dirá se este módulo, lido direto pelo ESP32, cumpre os ±5 %"],
    ["Segunda solução (padrão diluído pela metade)", "o valor de 717,5 µS/cm vem da tabela do Standard Methods 2510; a diluição em si não foi ensaiada, e o erro da proveta e a qualidade da água destilada entram na conta"],
    ["Ligar o sensor pelo GPIO 32", `**ensaiado em ${E.data}** (seção 12.5): evita o deslocamento do pH, 0,8 s bastam e os 3,3 V do pino bastam. O ensaio durou ${n(FN.minutos, 0)} minutos; falta um de 24 horas`],
    ["Descarte das leituras de pH no servidor", `funcionou no ensaio: ${FN.descartadas} de ${FN.leituras} leituras descartadas. Não se viu erro nas leituras feitas com o sensor ligado, então o ensaio não prova que o descarte é necessário`],
    ["Zona morta do conversor do ESP32", `o limite de 0,15 V vem da documentação da Espressif; na placa do nó \`teste/no13\` o piso medido foi de ${E.piso_do_conversor_mv} mV`],
    ["Bancada de 25 posições", "o repositório da telemetria só informa “NFT de 25 posições”. Volume do reservatório, canais e vazão precisam ser medidos"],
    ["Faixas de CE por fase (seção 5.4)", "síntese deste tutorial a partir das fontes; não é recomendação oficial"],
    ["Boletim Técnico 180 do IAC", "não foi consultado; a regra de reposição vem dos artigos de Furlani na Infobibos e da Embrapa"],
    ["Composição das soluções A, B e C", "lida num PDF digitalizado da Embrapa, com trechos pouco legíveis; conferir no original"],
    ["Vídeos", "endereço, título e canal conferidos; conteúdo não assistido"],
    ["Peças do Fritzing", "o TDS Meter e o DS18B20 com cabo foram desenhados para este tutorial; não reproduzem a placa em detalhe"],
  ], [0.34, 0.66]),

  // ---------------------------------------------------------------
  H1("18. Referências"),
  H2("Sensor, medida e calibração"),
  UL([
    "DFROBOT. Gravity: Analog TDS Sensor/Meter for Arduino (SEN0244), wiki e página do produto. wiki.dfrobot.com/Gravity__Analog_TDS_Sensor___Meter_For_Arduino_SKU__SEN0244",
    "DFROBOT. Biblioteca GravityTDS (arquivos GravityTDS.cpp e GravityTDS.h). github.com/DFRobot/GravityTDS",
    "KEYESTUDIO. KS0429 keyestudio TDS Meter V1.0. wiki.keyestudio.com/KS0429_keyestudio_TDS_Meter_V1.0",
    "U.S. ENVIRONMENTAL PROTECTION AGENCY. Method 120.1: Conductance (Specific Conductance, µmhos at 25 °C), 1982.",
    "APHA; AWWA; WEF. Standard Methods for the Examination of Water and Wastewater, método 2510 (Conductivity), tabela 2510:I, edição de 1992 (lida em cópia do Internet Archive).",
    "ESPRESSIF. Arduino‑ESP32, ADC API. docs.espressif.com/projects/arduino-esp32/en/latest/api/adc.html",
    "RANDOM NERD TUTORIALS. ESP32 ADC – Read Analog Values with Arduino IDE. randomnerdtutorials.com/esp32-adc-analog-read-arduino-ide",
    "HANNA INSTRUMENTS. What is the relationship between TDS and EC? knowledge.hannainst.com",
    "PREMIER TECH. Are you measuring electrical conductivity or total dissolved solids? Greenhouse Canada, dez. 2020.",
    "BLUELAB. What are the different conductivity scales? support.bluelab.com",
    "DFRobot Forum, tópico 19027 (2019); Arduino Forum, “Interference between pH sensor and TDS sensor”; ATLAS SCIENTIFIC, Gravity Analog Isolator.",
  ]),
  H2("Hidroponia e alface"),
  UL([
    "CARRIJO, O. A.; MAKISHIMA, N. Princípios de Hidroponia. Embrapa Hortaliças, Circular Técnica 22, 2000.",
    "FURLANI, P. R.; SILVEIRA, L. C. P.; BOLONHEZI, D.; FAQUIN, V. Cultivo hidropônico de plantas: Parte 1 – Conjunto hidráulico; Parte 2 – Solução nutritiva. Infobibos, 2009. infobibos.com.br/Artigos/2009_2/hidroponiap2",
    "COMETTI, N. N.; MATIAS, G. C. S.; ZONTA, E.; MARY, W.; FERNANDES, M. S. Efeito da concentração da solução nutritiva no crescimento da alface em cultivo hidropônico – sistema NFT. Horticultura Brasileira, 26(2):262‑267, 2008. DOI 10.1590/S0102-05362008000200027.",
    "COSTA, P. C.; DIDONE, E. B.; SESSO, T. M.; CAÑIZARES, K. A. L.; GOTO, R. Condutividade elétrica da solução nutritiva e produção de alface em hidroponia. Scientia Agricola, 58(3):595‑597, 2001.",
    "GONDIM, A. R. O.; FLORES, M. E. P.; MARTINEZ, H. E. P.; FONTES, P. C. R.; PEREIRA, P. R. G. Condutividade elétrica na produção e nutrição de alface em sistema de cultivo hidropônico NFT. Bioscience Journal, 26(6):894‑904, 2010.",
    "ANDRADE, R. R. Efeito da concentração da solução nutritiva em cultivares de alface em sistema hidropônico tipo NFT, em clima semiárido. Tese, UFC, 2019 (lida em parte).",
    "DALASTRA, C. Nutrição e produção de alface americana em função da vazão, periodicidade de exposição e condutividade elétrica da solução nutritiva em sistema hidropônico. Tese, UNESP Ilha Solteira, 2017 (lida em parte).",
    "BRECHNER, M.; BOTH, A. J. Hydroponic Lettuce Handbook. Cornell Controlled Environment Agriculture, 2013.",
    "SINGH, H.; DUNN, B. Electrical Conductivity and pH Guide for Hydroponics. Oklahoma State University Extension, HLA‑6722, 2016.",
  ]),
  H2("Projeto"),
  UL([
    "Telemetria‑cria: `README.md`, `mqtt/catalogo-topicos.md`, `firmware/horta-no1/` (programa e README), `firmware/biblioteca-cria/README.md`, `calibracao/README.md` e `validacao/README.md`.",
    "Telemetria‑cria, ensaio de 03/12/2026: `validacao/interferencia-ph-condutividade-2026-12-03/` (caderno de laboratório, dados e análise), `servidor/src/interferencia.js` e `mqtt/catalogo-topicos.md`, seção 4.4.",
    "Tutoriais irmãos, na pasta `aula-agua/saida`: pH‑4502C (instalação e calibração) e timer da bomba da hidroponia.",
  ]),
];

module.exports = DOC({ titulo: "Sensor de condutividade na hidroponia: TDS Meter V1.0 com ESP32", rodape: "Tutorial — Sensor de condutividade (TDS Meter V1.0) — Espaço CRIA", corpo });
if (require.main === module) salvar(module.exports, SAIDA);
