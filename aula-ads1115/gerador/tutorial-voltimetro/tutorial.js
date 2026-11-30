// Tutorial: testar o ADS1115 (conversor A/D de 16 bits, I2C) montando um voltimetro de 4 canais, primeiro no Arduino Uno
// e depois trocando pelo ESP32. O que e o ADS1115, por que usar, como funciona e o principio do voltimetro.
// Gera ../../saida/Tutorial-ADS1115-Voltimetro.docx (gerar_tutorial.sh faz as figuras e converte para ODT e PDF).
const path = require("path");
const { H1, H2, P, UL, OL, TAB, NOTA, CODIGO, CAPA, DOC, SUMARIO, QUEBRA, ESPACO, FIGURA, salvar } = require("../lib");

const AQUI = __dirname;
const LOGOS = path.join(AQUI, "..", "..", "..", "imagens", "logos");
const SAIDA = path.join(AQUI, "..", "..", "saida", "Tutorial-ADS1115-Voltimetro.docx");
const ESQ = (n) => path.join(AQUI, "..", "..", "esquemas", "saida", n + ".png");
const IMG = (n) => path.join(AQUI, n);
const VERDE = "E8F5E9", VERMELHO = "FDECEA";

const corpo = [
  ...CAPA({
    logosDir: LOGOS, tipo: "Tutorial",
    titulo: "ADS1115: testando o conversor de 16 bits com um voltímetro",
    subtitulo: "O que é o ADS1115, por que usá‑lo no lugar do conversor da placa, como ele funciona e como montar um voltímetro de 4 canais, primeiro no Arduino Uno e depois no ESP32, com leitura no celular",
    info: [
      "**Peças:** módulo ADS1115, Arduino Uno, ESP32 DevKit V1, potenciômetro de 10 kΩ, resistores de 10 kΩ e 2 kΩ, 2 pilhas AA, bateria de 9 V",
      "**Sketches:** `01_scanner_i2c_uno`, `02_voltimetro_ads1115_uno`, `01b_scanner_i2c_esp32`, `02b_voltimetro_ads1115_esp32`, `02c_voltimetro_ads1115_esp32_web`",
      "**Biblioteca:** Adafruit ADS1X15",
      "Espaço CRIA — novembro de 2026",
    ],
  }),
  ...SUMARIO(),

  // ---------------------------------------------------------------
  H1("1. Em poucas palavras"),
  P("O **ADS1115** é um chip que mede tensão. Ele recebe uma tensão em cada uma das suas quatro entradas, transforma em um número e entrega esse número ao Arduino ou ao ESP32 por dois fios (barramento I²C). É um **conversor analógico‑digital**, ou conversor A/D, como o que já existe dentro das placas, só que muito mais fino: divide a escala em **32 768 degraus**, contra 1 024 do Uno."),
  P("O módulo não tem LED nem mostrador. Para saber se está funcionando é preciso conversar com ele. Este tutorial faz isso em duas etapas, e a mesma montagem serve para as duas placas:"),
  NOTA("O caminho inteiro", [
    "**Etapa 1 — Arduino Uno (seção 7).** Ligar quatro fios, rodar o **scanner I²C** e ver o endereço `0x48` aparecer. Depois, montar o **voltímetro**: potenciômetro, pilhas e bateria de 9 V, com a leitura no Monitor Serial.",
    "**Etapa 2 — ESP32 (seção 8).** Trocar a placa, mudar a alimentação do módulo para 3,3 V e os fios do I²C para os GPIOs 21 e 22. Mesmo scanner, mesmo voltímetro, e por fim o mostrador na **página do celular**.",
    "**Conferir (seção 9).** Comparar com um multímetro e com o conversor da própria placa.",
  ], VERDE),
  ESPACO(),
  NOTA("Três avisos", [
    "**Só tensão contínua, baixa e positiva.** Pilhas, baterias e fontes de até 12 V. **Nunca a tomada**, nem nada ligado a ela sem isolamento. O polo negativo do que se mede vai sempre ao GND.",
    "**No ESP32, o módulo é alimentado em 3,3 V.** Com o VDD em 5 V, os fios SDA e SCL também vão a 5 V e podem queimar o ESP32 (seção 8.1).",
    "**Nada deste tutorial foi testado em hardware.** Os cinco sketches compilam e os esquemas foram conferidos pino a pino com a folha de dados, mas nenhuma placa foi ligada. As saídas mostradas são exemplos calculados.",
  ], VERMELHO),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("2. O que é o ADS1115"),
  P("O mundo físico é **analógico**: uma tensão pode valer 2,5 V, 2,51 V, 2,5037 V, qualquer valor. O microcontrolador só entende **números inteiros**. O conversor A/D é a ponte entre os dois: ele mede a tensão e responde com o número do degrau em que ela caiu."),
  P("O ADS1115 é um conversor A/D fabricado pela Texas Instruments. Vem soldado numa plaquinha de 10 pinos, com os resistores e o capacitor de que precisa."),
  ...FIGURA(IMG("pinagem.png"), "Os 10 pinos do módulo. Dois são de energia, quatro conversam com a placa e quatro são as entradas de medida.", 1.15),
  TAB(["Característica", "Valor", "O que significa"], [
    ["Resolução", "16 bits", "65 536 degraus de −32 768 a +32 767. Medindo em relação ao GND só a metade positiva é usada: **32 768 degraus**"],
    ["Entradas", "4 (A0 a A3)", "quatro tensões em relação ao GND, ou duas diferenças entre pares de entradas"],
    ["Faixas de medida", "6, de ±0,256 V a ±6,144 V", "um amplificador interno ajusta a escala ao tamanho do sinal (seção 4.2)"],
    ["Menor degrau", "0,0078 mV a 0,1875 mV", "conforme a faixa escolhida"],
    ["Alimentação (VDD)", "2,0 a 5,5 V", "funciona em 5 V (Uno) e em 3,3 V (ESP32)"],
    ["Tensão nas entradas", "de GND − 0,3 V a VDD + 0,3 V", "**o limite que não pode ser ultrapassado**"],
    ["Comunicação", "I²C, 4 endereços", "dois fios (SDA e SCL); até quatro módulos no mesmo par de fios"],
    ["Velocidade", "8 a 860 medidas por segundo", "padrão: 128 por segundo (8 ms por medida)"],
    ["Consumo", "0,15 mA", "desprezível"],
    ["Erro de ganho", "0,01 % típico, 0,15 % máximo", "em 2,5 V, no pior caso, 4 mV"],
  ], [0.24, 0.30, 0.46]),
  ESPACO(),
  P("O módulo não tem LED. **Ficar apagado ao ligar é o normal.** Outra coisa que confunde: a barra de pinos costuma vir solta na embalagem, e só encaixada nos furos ela não faz contato confiável. Precisa estar **soldada**."),

  // ---------------------------------------------------------------
  H1("3. Por que usar o ADS1115"),
  P("O Uno e o ESP32 já têm conversor A/D. Para ler um potenciômetro ou um sensor de luz, eles bastam. O ADS1115 entra quando a medida precisa ser **fina e confiável**."),
  TAB(["", "Arduino Uno", "ESP32", "ADS1115"], [
    ["Bits", "10", "12", "**16** (15 em relação ao GND)"],
    ["Degraus", "1 024", "4 096", "**32 768**"],
    ["Menor degrau", "4,89 mV", "0,81 mV", "**0,19 mV** na faixa mais larga; 0,008 mV na mais fina"],
    ["Com o que compara", "a alimentação de 5 V, que na USB varia de 4,75 a 5,25 V", "referência interna, com calibração de fábrica", "**referência interna de precisão**"],
    ["Linearidade", "boa", "ruim nos extremos: confiável só de 0,15 a 2,45 V", "**muito boa** em toda a faixa"],
    ["Ruído", "baixo", "alto com o Wi‑Fi ligado", "**baixo**: o conversor faz uma média a cada medida"],
    ["Ajuste de escala", "não tem", "atenuação fixa", "**6 faixas**, trocadas pelo programa"],
    ["Velocidade", "cerca de 9 000 medidas/s", "dezenas de milhares", "até 860 medidas/s: **mais lento**"],
  ], [0.20, 0.25, 0.25, 0.30]),
  ESPACO(),
  ...FIGURA(IMG("degraus.png"), "Um trecho de 20 mV visto pelos três conversores. A linha tracejada é a tensão real; cada conversor só consegue informar o degrau em que ela caiu. Os degraus do ADS1115 são tão pequenos que a linha verde quase se confunde com a real.", 1.15),
  H2("3.1 O problema da referência"),
  P("Todo conversor A/D mede por comparação: ele informa que fração de uma **tensão de referência** a entrada representa. No Uno, a referência é a própria alimentação. O programa faz a conta supondo 5,00 V, mas a USB de um computador pode entregar 4,85 V. Nesse caso **toda leitura sai 3 % maior do que a real**, e nada no programa avisa."),
  P("O ADS1115 tem a referência dentro do chip, e ela não depende da alimentação. Por isso ele serve de voltímetro de verdade, e o conversor do Uno não: é o que o experimento da seção 7.5 mostra."),
  H2("3.2 Onde ele entra no Espaço CRIA"),
  UL([
    "**Sensor de pH.** A sonda entrega 59 mV por unidade de pH; depois da placa pH‑4502C são 177 mV. Com o degrau de 4,89 mV do Uno, cada degrau vale 0,03 pH. Com o ADS1115, 0,001 pH. O sketch `01c_ph4502c_esp32_ads1115_web` da aula de água usa esta mesma montagem.",
    "**Rede de Telemetria.** O nó `horta/no1` lê o pH, a condutividade e a pressão da solução nutritiva por um ADS1115, porque o conversor interno do ESP32 sofre com o ruído do Wi‑Fi.",
    "**Vários sensores analógicos em poucos pinos.** Quatro entradas ocupam só os dois fios do I²C, que ainda podem ser divididos com outros módulos.",
  ]),
  P("Quando **não** usar: sinais rápidos (áudio, por exemplo), em que 860 medidas por segundo é pouco, e leituras em que 10 bits já sobram."),

  // ---------------------------------------------------------------
  H1("4. Como ele funciona"),
  ...FIGURA(IMG("blocos.png"), "O caminho do sinal dentro do chip. A tensão entra por uma das quatro entradas e sai como um número pelo I²C.", 1.15),
  H2("4.1 Chave seletora (multiplexador)"),
  P("O chip tem **um só conversor** e quatro entradas. Uma chave eletrônica escolhe qual entrada vai ser medida a cada vez. Ler as quatro entradas são quatro medidas, uma depois da outra. A chave também permite medir a **diferença** entre duas entradas (A0 − A1, por exemplo), o que é útil quando nenhum dos dois pontos é o GND."),
  H2("4.2 Amplificador de ganho programável (PGA)"),
  P("Antes de medir, o sinal passa por um amplificador cujo ganho o programa escolhe. Na prática, ele define o **fundo de escala**: a maior tensão que os 32 768 degraus representam. É a chave seletora de escala do multímetro."),
  ...FIGURA(IMG("faixas.png"), "As seis faixas, com o nome usado na biblioteca. Quanto menor a faixa, menor o degrau. As linhas tracejadas lembram que a tensão na entrada nunca pode passar da alimentação do módulo.", 1.15),
  P("Duas consequências. Primeiro, **um sinal pequeno deve ser medido numa faixa pequena**: 0,2 V na faixa de 6,144 V usa só 1 067 degraus; na faixa de 0,256 V usa 25 600. Segundo, **a faixa não é o limite de segurança**. A faixa de ±6,144 V não autoriza ligar 6 V na entrada: o limite continua sendo VDD + 0,3 V."),
  H2("4.3 Conversor delta‑sigma"),
  P("Os conversores do Uno e do ESP32 fazem uma comparação em poucas etapas e respondem rápido. O do ADS1115 trabalha de outro jeito: durante cada medida ele compara a entrada com a referência **milhares de vezes**, anota a cada vez só “maior” ou “menor” e, no fim, calcula a média dessas respostas. É como pesar um objeto mil vezes numa balança simples e tirar a média: demora mais, mas o resultado é muito mais fino, e o ruído rápido se cancela."),
  P("É por isso que ele é lento (8 ms por medida no ajuste padrão) e é por isso que as leituras quase não tremem."),
  H2("4.4 Referência interna"),
  P("É a tensão fixa, gerada dentro do chip, com que tudo é comparado. Ela não muda quando a alimentação muda. É o “metro padrão” do voltímetro."),
  H2("4.5 Interface I²C"),
  P("O resultado é um número de 16 bits, e ele viaja por dois fios: **SDA** (dados) e **SCL** (relógio, que marca o ritmo). Cada módulo no barramento tem um **endereço**; a placa chama pelo endereço e só aquele módulo responde. No ADS1115 o endereço é escolhido pelo pino ADDR: ligado ao GND, `0x48`."),
  P("Como o que viaja é número, e não tensão, o comprimento dos fios e o ruído no caminho **não alteram a medida**. Ou o número chega certo, ou a comunicação falha e o programa percebe."),
  H2("4.6 Do número aos volts"),
  P("O chip devolve um **código**. A conta para chegar à tensão é sempre a mesma:"),
  CODIGO(`degrau = fundo de escala / 32768
tensao = codigo x degrau

exemplo, na faixa de 4,096 V:
  degrau = 4,096 / 32768 = 0,000125 V = 0,125 mV
  codigo = 20026
  tensao = 20026 x 0,125 mV = 2503,25 mV = 2,5033 V`, { arquivo: false, titulo: "a conta que a biblioteca faz em computeVolts()" }),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("5. O voltímetro: princípio de funcionamento"),
  P("Um voltímetro digital, o multímetro inclusive, tem três partes: uma **referência** de tensão conhecida, um **conversor** que compara a entrada com ela, e um **mostrador**. O ADS1115 traz as duas primeiras; o Monitor Serial ou a página do celular fazem a terceira."),
  TAB(["Parte do multímetro", "No nosso voltímetro"], [
    ["Pontas de prova (vermelha e preta)", "um fio na entrada (A1 ou A2) e o GND"],
    ["Chave de escala (2 V, 20 V, 200 V)", "as faixas do amplificador, trocadas pelo sketch (**escala automática**)"],
    ["Divisor interno para tensões altas", "os resistores de 10 kΩ e 2 kΩ na entrada A2"],
    ["Conversor A/D e referência", "o ADS1115"],
    ["Mostrador", "Monitor Serial ou página no celular"],
  ], [0.42, 0.58]),
  ESPACO(),
  H2("5.1 Medir sem atrapalhar"),
  P("Um voltímetro é ligado **em paralelo** com o que se quer medir, e deve desviar o mínimo de corrente, para não alterar o circuito. As entradas do ADS1115 se comportam como um resistor de alguns milhões de ohms ligado ao GND: a corrente desviada é de microampères. Para pilhas, fontes e sensores isso é desprezível."),
  H2("5.2 Escala automática"),
  P("O sketch faz o que um multímetro com escala automática faz: uma primeira medida na faixa mais larga, para saber o tamanho do sinal, e depois a medida de verdade na **menor faixa em que ele cabe com folga** (até 80 % do fundo de escala). Assim cada tensão é lida com o menor degrau possível."),
  H2("5.3 Medir mais que a alimentação: o divisor"),
  P("A entrada não pode passar de VDD + 0,3 V. Para medir 9 V ou 12 V, a tensão é reduzida antes por dois resistores em série: o **divisor de tensão**. A entrada fica ligada no meio deles e recebe uma fração fixa; o sketch multiplica de volta."),
  ...FIGURA(IMG("divisor.png"), "A ponta de prova da entrada A2. Com 10 kΩ e 2 kΩ, o pino recebe um sexto da tensão.", 1.1),
  TAB(["Placa", "VDD do módulo", "Máximo no pino", "Máximo na ponta com divisor", "Limite recomendado"], [
    ["Arduino Uno", "5 V", "5 V", "30 V", "**25 V**"],
    ["ESP32", "3,3 V", "3,3 V", "19,8 V", "**18 V**"],
  ], [0.18, 0.18, 0.18, 0.26, 0.20]),
  ESPACO(),
  P("Os resistores comuns têm tolerância de 5 %. O fator real pode ser 5,6 ou 6,4 em vez de 6. A seção 7.5 mostra como medir o fator do seu divisor e corrigir a constante `FATOR_A2`."),
  NOTA("O que este voltímetro não mede", [
    "**Tensão alternada** (tomada, transformador): o chip espera tensão contínua, e a rede elétrica mata.",
    "**Tensão negativa** em relação ao GND. Bateria invertida na entrada direta (A1) pode danificar o chip: confira a polaridade antes de encostar.",
    "**Circuitos sem GND em comum.** O negativo do que se mede vai ao GND da montagem.",
    "**Com o módulo desligado**, o limite das entradas cai para 0,3 V. Ligue a placa antes de encostar as pontas, e tire as pontas antes de desligar.",
  ], VERMELHO),

  // ---------------------------------------------------------------
  H1("6. Material"),
  TAB(["Item", "Qtd.", "Observação"], [
    ["Módulo ADS1115", "1", "com a barra de 10 pinos **soldada**"],
    ["Arduino Uno + cabo USB", "1", "etapa 1"],
    ["ESP32 DevKit V1 (30 pinos) + cabo USB", "1", "etapa 2"],
    ["Protoboard de 400 furos", "1", ""],
    ["Potenciômetro de 10 kΩ", "1", "fonte de tensão ajustável"],
    ["Resistor de 10 kΩ e resistor de 2 kΩ", "1 de cada", "divisor da entrada A2. Sem o de 2 kΩ: dois de 1 kΩ em série"],
    ["Suporte com 2 pilhas AA", "1", "cerca de 3 V"],
    ["Bateria de 9 V com clipe", "1", "ou fonte de até 12 V"],
    ["Jumpers", "15", ""],
    ["Multímetro", "1", "para conferir. Sem ele o tutorial funciona, mas a conferência fica incompleta"],
  ], [0.44, 0.14, 0.42]),
  ESPACO(),
  P("No computador: Arduino IDE ou `arduino-cli`, com a biblioteca **Adafruit ADS1X15** (o gerenciador instala junto a Adafruit BusIO)."),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("7. Etapa 1 — Arduino Uno"),
  H2("7.1 Quatro fios e o scanner"),
  P("Comece só com o módulo. Nas trilhas compridas da protoboard, o **5V** do Uno vai à trilha + (linha vermelha) e o **GND** à trilha − (linha azul)."),
  ...FIGURA(ESQ("01_scanner_ads1115_uno"), "Uno e ADS1115. Vermelho: 5 V. Preto: GND. Verde: SCL. Azul: SDA.", 1.3),
  TAB(["Pino do ADS1115", "Vai para", "Cor na figura"], [
    ["VDD", "trilha + (5V do Uno)", "vermelho"],
    ["GND", "trilha − (GND do Uno)", "preto"],
    ["SCL", "**A5** do Uno", "verde"],
    ["SDA", "**A4** do Uno", "azul"],
    ["ADDR", "trilha −", "preto"],
    ["ALRT, A0 a A3", "soltos por enquanto", ""],
  ], [0.30, 0.44, 0.26]),
  ESPACO(),
  P("Grave o sketch `01_scanner_i2c_uno` e abra o Monitor Serial a **115200 baud**. O programa pergunta a cada endereço do barramento se há alguém ali:"),
  CODIGO(`Scanner I2C - SDA no A4, SCL no A5
  0x48  ADS1115 com ADDR no GND
  1 modulo(s) no barramento.`, { arquivo: false, titulo: "saída esperada" }),
  ESPACO(),
  P("Apareceu o `0x48`: o módulo está alimentado, os dois fios estão certos e o chip responde. Se a lista veio vazia, veja a seção 10 antes de seguir. Um teste a mais: passe o fio do ADDR da trilha − para a trilha +. O endereço deve mudar para `0x49`. Volte o fio ao GND."),
  H2("7.2 Montagem do voltímetro"),
  ...FIGURA(ESQ("02_voltimetro_ads1115_uno"), "O voltímetro no Uno. Amarelo: cursor do potenciômetro, para o A0 do ADS1115 e para o A0 do Uno. Laranja: pilhas, para o A1. Roxo: meio do divisor, para o A2. Vermelho fino, à direita: positivo da bateria de 9 V, para o resistor de 10 kΩ.", 1.25),
  TAB(["Entrada", "O que está ligado", "Para quê"], [
    ["**A0**", "cursor (pino do meio) do potenciômetro; os extremos nas trilhas + e −. O mesmo cursor vai ao **A0 do Uno**", "tensão ajustável de 0 a 5 V, lida pelos dois conversores ao mesmo tempo"],
    ["**A1**", "positivo das 2 pilhas AA; o negativo na trilha −", "ponta de prova **direta**: de 0 a 5 V"],
    ["**A2**", "meio do divisor: positivo da bateria → 10 kΩ → **A2** → 2 kΩ → trilha −; negativo da bateria na trilha −", "ponta de prova **com divisor**: até 25 V"],
    ["**A3**", "trilha −", "entrada sem uso. Deve marcar zero"],
  ], [0.12, 0.52, 0.36]),
  ESPACO(),
  NOTA("Antes de ligar as pilhas e a bateria", [
    "Confira a polaridade: **positivo na entrada, negativo na trilha −**.",
    "A bateria de 9 V vai **só** no resistor de 10 kΩ. Encostada direto numa entrada ou na trilha +, ela queima o módulo.",
    "Ligue o Uno pela USB **antes** de conectar as pilhas e a bateria.",
  ]),
  H2("7.3 O sketch"),
  P("Grave `02_voltimetro_ads1115_uno`. A cada segundo sai uma linha (valores de exemplo):"),
  CODIGO(`Voltimetro ADS1115 (16 bits) - A0: potenciometro  A1: direto  A2: divisor x6  A3: GND
Comando: d = detalhe (codigo e faixa de cada canal)
A0 2.5033 V | A1 3.0500 V | A2 9.420 V | A3 0.0000 V || Uno A0 2.581 V (dif. 77.3 mV)`, { arquivo: false, titulo: "Monitor Serial, 115200 baud" }),
  ESPACO(),
  P("Digite `d` e envie para ligar o detalhe. Cada canal passa a mostrar o código que o chip devolveu, a faixa que a escala automática escolheu e o tamanho do degrau:"),
  CODIGO(`   A0: codigo 20026  faixa +-4.096 V  degrau 0.1250 mV  -> 2.5033 V no pino
   A1: codigo 24400  faixa +-4.096 V  degrau 0.1250 mV  -> 3.0500 V no pino
   A2: codigo 25120  faixa +-2.048 V  degrau 0.0625 mV  -> 1.5700 V no pino
   A3: codigo 1  faixa +-0.256 V  degrau 0.0078 mV  -> 0.0000 V no pino
   Uno A0: codigo 528 de 1023  degrau 4,89 mV`, { arquivo: false, titulo: "com o detalhe ligado" }),
  ESPACO(),
  P("Vale conferir uma linha na calculadora: 20026 × 0,125 mV = 2 503,25 mV. No A2, o pino recebe 1,570 V e o sketch mostra 1,570 × 6 = 9,42 V."),
  H2("7.4 O trecho central do programa"),
  CODIGO(`float lerVolts(uint8_t canal) {
  ads.setGain(GANHOS[0]);                              // 1a medida: faixa mais larga (6,144 V)
  float v = ads.computeVolts(ads.readADC_SingleEnded(canal));
  uint8_t f = 0;
  while (f < 5 && fabs(v) < 0.8 * FUNDOS[f + 1]) f++;  // menor faixa com folga
  ads.setGain(GANHOS[f]);
  long soma = 0;
  for (uint8_t i = 0; i < N_MEDIA; i++)                // media de 4 medidas
    soma += ads.readADC_SingleEnded(canal);
  ultimoCodigo[canal] = soma / N_MEDIA;
  ultimaFaixa[canal] = f;
  return ads.computeVolts(ultimoCodigo[canal]);        // codigo x degrau
}`, { arquivo: false, titulo: "02_voltimetro_ads1115_uno.ino" }),
  ESPACO(),
  TAB(["Função da biblioteca", "O que faz"], [
    ["`ads.begin(0x48)`", "procura o módulo no endereço; devolve falso se ele não responde"],
    ["`ads.setGain(GAIN_ONE)`", "escolhe a faixa do amplificador"],
    ["`ads.readADC_SingleEnded(0)`", "mede a entrada A0 em relação ao GND e devolve o código"],
    ["`ads.computeVolts(codigo)`", "multiplica o código pelo degrau da faixa em uso"],
    ["`ads.readADC_Differential_0_1()`", "mede a diferença A0 − A1 (não usado aqui; seção 12)"],
  ], [0.40, 0.60]),
  ESPACO(),
  H2("7.5 Experimentos"),
  OL([
    "**Gire o potenciômetro** devagar, de ponta a ponta. O A0 vai de 0 até a tensão da USB. Observe com o detalhe ligado: a faixa muda sozinha conforme a tensão cresce.",
    "**Compare os dois conversores.** Pare o potenciômetro no meio e olhe a coluna `Uno A0` e a diferença. Meça com o multímetro entre o cursor e o GND: qual dos dois está mais perto?",
    "**Descubra a tensão real da USB.** Gire o potenciômetro até o fim, do lado do 5 V. O A0 mostra a alimentação de verdade (por exemplo, 4,85 V). É esse o número que o Uno deveria usar no lugar de 5,00. Troque a constante `VREF_UNO` por ele, grave de novo e veja a diferença cair.",
    "**Veja os degraus do Uno.** Gire o potenciômetro o mínimo possível. O A0 do ADS1115 muda na quarta casa; o `Uno A0` pula de 5 em 5 mV.",
    "**Meça as pilhas** no A1. Duas pilhas novas dão de 3,0 a 3,2 V; gastas, menos de 2,6 V.",
    "**Meça a bateria de 9 V** no A2. Nova, marca perto de 9,5 V; abaixo de 7 V está no fim.",
    "**Calibre o divisor.** Tire as pilhas do A1 e ligue o positivo delas no lugar da bateria, no resistor de 10 kΩ. Anote o que o A2 mostra. O fator certo é `6 × (tensão lida antes no A1) / (tensão lida agora no A2)`. Corrija `FATOR_A2` no sketch.",
    "**Solte o fio do A3.** A entrada solta passa a mostrar um valor qualquer, que muda quando se aproxima a mão. Entrada sem uso vai ao GND.",
  ]),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("8. Etapa 2 — trocando pelo ESP32"),
  H2("8.1 O que muda"),
  P("A protoboard fica como está: potenciômetro, pilhas, divisor e bateria não mudam de lugar. Mudam os fios que vão à placa."),
  TAB(["", "Arduino Uno", "ESP32 DevKit V1"], [
    ["Trilha +", "5V", "**3V3**"],
    ["Trilha −", "GND", "GND"],
    ["SCL", "A5", "**GPIO 22**"],
    ["SDA", "A4", "**GPIO 21**"],
    ["Cursor do potenciômetro", "A0 do ADS1115 e A0 do Uno", "A0 do ADS1115 e **GPIO 34**"],
    ["Máximo na entrada direta (A1)", "5 V", "**3,3 V**"],
    ["Máximo na ponta com divisor (A2)", "25 V", "**18 V**"],
    ["Conversor da placa, para comparar", "10 bits", "12 bits"],
  ], [0.38, 0.31, 0.31]),
  ESPACO(),
  NOTA("Por que 3,3 V e não 5 V", [
    "Os fios SDA e SCL ficam em repouso na tensão de alimentação do módulo, puxados por dois resistores que já vêm na plaquinha. Com o VDD em 5 V, eles ficam em 5 V, e o pino do ESP32 só aceita até 3,6 V.",
    "Com o VDD em 3,3 V, o I²C já nasce no nível certo e o módulo liga direto no ESP32. O preço: as entradas passam a aceitar só até 3,3 V.",
    "Para alimentar o ADS1115 em 5 V com o ESP32 é preciso um **conversor de nível lógico** nos fios SDA e SCL. É o que o nó `horta/no1` faz; o tutorial do conversor de nível, na aula de água, explica.",
  ], VERMELHO),
  H2("8.2 Passo a passo da troca"),
  OL([
    "Desligue a USB. **Tire as pilhas e a bateria** da protoboard.",
    "Tire o Uno e os cinco fios que iam a ele (5V, GND, A4, A5 e A0).",
    "Ligue o ESP32: **3V3** na trilha +, **GND** na trilha −, **GPIO 22** no SCL, **GPIO 21** no SDA, **GPIO 34** no cursor do potenciômetro.",
    "Confira com o multímetro, com o ESP32 na USB: **3,3 V** entre as trilhas + e −. Se marcar 5 V, o fio está no VIN: corrija antes de continuar.",
    "Grave `01b_scanner_i2c_esp32` e confirme o `0x48`.",
    "Recoloque as pilhas e a bateria e grave `02b_voltimetro_ads1115_esp32`.",
  ]),
  ...FIGURA(ESQ("01b_scanner_ads1115_esp32"), "ESP32 e ADS1115. Laranja: 3,3 V. Preto: GND. Verde: SCL (GPIO 22). Azul: SDA (GPIO 21).", 1.2),
  ...FIGURA(ESQ("02b_voltimetro_ads1115_esp32"), "O voltímetro no ESP32. A protoboard é a mesma da figura do Uno; a trilha + agora é 3,3 V e o cursor do potenciômetro vai ao GPIO 34.", 1.15),
  H2("8.3 Voltímetro no Monitor Serial"),
  CODIGO(`Voltimetro ADS1115 (16 bits) - A0: potenciometro  A1: direto  A2: divisor x6  A3: GND
Comando: d = detalhe (codigo e faixa de cada canal)
A0 1.6502 V | A1 3.0500 V | A2 9.420 V | A3 0.0000 V || ESP32 GPIO34 1.662 V (dif. +11.8 mV)`, { arquivo: false, titulo: "Monitor Serial, 115200 baud (valores de exemplo)" }),
  ESPACO(),
  P("Repita os experimentos da seção 7.5 com duas diferenças. O potenciômetro agora vai de 0 a 3,3 V. E a comparação é com o conversor de 12 bits do ESP32: gire o potenciômetro até os extremos e veja a diferença crescer **abaixo de 0,15 V e acima de 2,5 V**, onde o conversor do ESP32 deixa de ser linear. No meio da faixa os dois concordam em poucos milivolts."),
  P("As pilhas novas (até 3,2 V) ainda cabem na entrada direta. Qualquer coisa acima de 3,3 V vai pela ponta com divisor."),
  H2("8.4 Voltímetro no celular"),
  P("O sketch `02c_voltimetro_ads1115_esp32_web` usa a mesma montagem e acrescenta a página Wi‑Fi das outras aulas."),
  OL([
    "Grave o sketch (os arquivos `monitor_wifi.h` e `pagina_web.h` já estão na pasta dele).",
    "No celular, entre na rede **Voltimetro-ADS**, senha `12345678`.",
    "Abra `http://192.168.4.1` no navegador.",
  ]),
  P("O número grande é o A0, e o gráfico mostra as últimas leituras dele: gire o potenciômetro e acompanhe a curva. Os outros canais aparecem embaixo. Os valores estão em **milivolts**, porque a página mostra uma casa decimal: `2503.3 mV` é 2,5033 V. Se alguma entrada chegar a 3,3 V, a faixa de alerta fica vermelha."),

  // ---------------------------------------------------------------
  H1("9. Como conferir"),
  TAB(["Conferência", "Como fazer", "Aceitar"], [
    ["Módulo presente", "scanner I²C", "`0x48` na lista"],
    ["Zero", "entrada A3 no GND", "0,0000 V, com variação de até ± 0,0002 V"],
    ["Fundo de escala", "potenciômetro no fim, do lado +", "igual à tensão entre as trilhas medida com o multímetro, até 0,5 %"],
    ["Ponto do meio", "potenciômetro parado; multímetro entre o cursor e o GND", "diferença de até 0,5 % (12 mV em 2,5 V): é a precisão de um multímetro comum"],
    ["Estabilidade", "potenciômetro parado por 1 minuto", "a leitura do A0 varia menos de 1 mV"],
    ["Divisor", "bateria de 9 V no A2 e no multímetro", "até 8 % de diferença antes de corrigir o `FATOR_A2`; até 1 % depois"],
    ["Conversor da placa", "coluna `Uno A0` ou `ESP32 GPIO34`", "Uno: diferença proporcional ao erro da USB. ESP32: poucos mV no meio da faixa"],
  ], [0.22, 0.38, 0.40]),
  ESPACO(),
  P("Quando o ADS1115 e o multímetro discordam em menos de 0,5 %, não dá para dizer qual está certo: os dois têm essa ordem de precisão. O que o teste mostra é que o módulo está **funcionando e medindo em volts de verdade**."),

  // ---------------------------------------------------------------
  H1("10. Erros comuns"),
  TAB(["Sintoma", "Causa provável", "Correção"], [
    ["Scanner não acha nada", "barra de pinos sem solda; SDA e SCL trocados; VDD ou GND fora da trilha", "soldar; conferir A4/A5 (Uno) ou 21/22 (ESP32); medir a tensão entre VDD e GND no módulo"],
    ["Scanner acha `0x49`, `0x4A` ou `0x4B`", "ADDR ligado em outro ponto", "ADDR na trilha −, ou trocar o endereço no `ads.begin()`"],
    ["`ERRO: ADS1115 nao responde`", "o mesmo que acima", "rodar o scanner primeiro"],
    ["Leitura parada em 0,0000 V", "ponta no GND, ou fio na entrada errada", "conferir a ordem dos pinos: A0 é o sétimo, contando do VDD"],
    ["Leitura que passeia sozinha", "entrada solta", "toda entrada sem uso vai ao GND"],
    ["A2 mostra 6 vezes mais (ou menos) que o esperado", "ponta ligada direto, sem o divisor, ou resistores trocados", "10 kΩ do lado da bateria, 2 kΩ do lado do GND"],
    ["Leitura travada perto de 5 V ou 3,3 V", "entrada acima do limite", "**desligar a ponta já**; usar a entrada com divisor"],
    ["Valores negativos pequenos no A3", "normal: o zero do chip tem erro de poucos degraus", "nada a fazer"],
    ["ESP32 reinicia ou esquenta", "VDD do módulo no VIN (5 V)", "desligar; VDD no 3V3"],
    ["Erro de compilação `Adafruit_ADS1X15.h`", "biblioteca não instalada", "instalar “Adafruit ADS1X15” pelo gerenciador"],
  ], [0.30, 0.34, 0.36]),

  // ---------------------------------------------------------------
  H1("11. Ficha de registro"),
  TAB(["Medida", "Uno", "ESP32"], [
    ["Endereço achado pelo scanner", "", ""],
    ["Tensão entre as trilhas + e − (multímetro)", "", ""],
    ["A0 com o potenciômetro no fim, do lado +", "", ""],
    ["A0 com o potenciômetro no meio", "", ""],
    ["O mesmo ponto no multímetro", "", ""],
    ["O mesmo ponto no conversor da placa", "", ""],
    ["A1: 2 pilhas AA", "", ""],
    ["A2: bateria de 9 V", "", ""],
    ["Bateria de 9 V no multímetro", "", ""],
    ["`FATOR_A2` corrigido", "", ""],
    ["A3 no GND", "", ""],
  ], [0.52, 0.24, 0.24]),

  // ---------------------------------------------------------------
  H1("12. Para ir além"),
  UL([
    "**Medida diferencial.** Ligue as pilhas entre A0 e A1 (sem GND) e use `ads.readADC_Differential_0_1()`. O resultado pode ser negativo: é para isso que servem os códigos de −32 768 a −1.",
    "**Mais velocidade ou menos ruído.** `ads.setDataRate(RATE_ADS1115_860SPS)` mede mais rápido e com mais ruído; `RATE_ADS1115_8SPS`, o contrário.",
    "**Dois módulos.** Um com ADDR no GND (`0x48`) e outro com ADDR no VDD (`0x49`), nos mesmos dois fios: oito entradas.",
    "**Mostrador próprio.** Um display OLED ou LCD I²C no mesmo barramento transforma a montagem num voltímetro independente do computador.",
    "**De volta ao pH.** O sketch `01c_ph4502c_esp32_ads1115_web`, da aula de água, usa a entrada A0 com um divisor de 1 kΩ e 2 kΩ para ler a placa de pH.",
  ]),

  // ---------------------------------------------------------------
  H1("13. O que não foi verificado e fontes"),
  UL([
    "**Hardware:** nada foi montado. Os sketches compilam (Uno e ESP32) com a Adafruit ADS1X15 2.6.2; falta gravar, ver o `0x48` e comparar com um multímetro.",
    "**Saídas de exemplo:** foram calculadas a partir das contas do sketch, não copiadas de um Monitor Serial.",
    "**O seu módulo:** o texto assume a plaquinha comum de 10 pinos, com resistores de pull‑up no SDA e no SCL. Confira a serigrafia.",
    "**Escala automática:** trocar de faixa muda um pouco a resistência de entrada do chip. Com fontes de baixa resistência (pilhas, potenciômetro, o divisor) o efeito é menor que 0,1 %.",
  ]),
  H2("Fontes"),
  UL([
    "Texas Instruments. ADS111x: Ultra‑Small, Low‑Power, I²C‑Compatible, 860‑SPS, 16‑Bit ADCs (folha de dados SBAS444): faixas, limites das entradas, erro de ganho, endereços.",
    "Adafruit. Biblioteca Adafruit ADS1X15 (versão 2.6.2): nomes das funções e dos ganhos.",
    "Microchip. ATmega328P (folha de dados): conversor A/D de 10 bits com a alimentação como referência.",
    "Espressif. ESP32 Series Datasheet e documentação do ADC: faixa linear e limite de tensão dos pinos.",
    "NXP. UM10204: I²C‑bus specification and user manual.",
    "Este repositório: `aula-agua/codigo/01c_ph4502c_esp32_ads1115_web` e o tutorial do conversor de nível lógico.",
  ]),
];

module.exports = DOC({ titulo: "ADS1115: testando o conversor de 16 bits com um voltímetro", rodape: "Tutorial — ADS1115 e voltímetro — Espaço CRIA", corpo });
if (require.main === module) salvar(module.exports, SAIDA);
