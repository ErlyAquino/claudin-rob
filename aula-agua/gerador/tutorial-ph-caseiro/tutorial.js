// Tutorial curto: calibracao caseira do pH-4502C (sem solucoes tampao), com vinagre, bicarbonato e outros itens de
// cozinha, para o sketch 01b_ph4502c_esp32_web (ESP32, GPIO 34 com divisor 1k/2k). Complementa o tutorial principal
// (../tutorial-ph4502c). Gera ../../saida/Tutorial-pH-4502C-Calibracao-Caseira.docx (gerar_tutorial.sh converte para ODT e PDF).
const path = require("path");
const { H1, H2, P, UL, OL, TAB, NOTA, CODIGO, CAPA, DOC, SUMARIO, QUEBRA, ESPACO, salvar } = require("../lib");

const AQUI = __dirname;
const LOGOS = path.join(AQUI, "..", "..", "..", "imagens", "logos");
const SAIDA = path.join(AQUI, "..", "..", "saida", "Tutorial-pH-4502C-Calibracao-Caseira.docx");
const VERDE = "E8F5E9", VERMELHO = "FDECEA";

const corpo = [
  ...CAPA({
    logosDir: LOGOS, tipo: "Tutorial",
    titulo: "Calibração caseira do sensor de pH pH‑4502C",
    subtitulo: "Como calibrar e conferir o sensor em casa, sem soluções tampão, usando vinagre, bicarbonato de sódio e outros itens de cozinha, com o sketch do ESP32 e a página no celular",
    info: [
      "**Peças:** ESP32 DevKit V1, placa pH‑4502C com sonda BNC, divisor 1 kΩ / 2 kΩ no GPIO 34",
      "**Sketch:** `01b_ph4502c_esp32_web`",
      "**De casa:** vinagre de álcool 4 %, bicarbonato de sódio, água filtrada, balança de cozinha, copos",
      "Espaço CRIA — novembro de 2026",
    ],
  }),
  ...SUMARIO(),

  // ---------------------------------------------------------------
  H1("1. Em poucas palavras"),
  P("Calibrar o sensor é descobrir a **reta** que liga a tensão no pino ao pH. Para achar uma reta bastam **dois líquidos de pH conhecido**. No laboratório eles são os tampões 7,00 e 4,00. Em casa dá para preparar dois líquidos cujo pH a química garante com boa aproximação:"),
  TAB(["Referência caseira", "pH (a 20–30 °C)", "Papel"], [
    ["**Tampão de acetato**: vinagre de álcool meio neutralizado com bicarbonato, diluído", "**4,65** (± 0,1)", "ponto ácido da calibração"],
    ["**Bicarbonato de sódio** dissolvido em água, preparado na hora", "**8,3** (± 0,1)", "ponto básico da calibração"],
    ["Leite fresco, vinagre puro, cremor tártaro", "6,7 · 2,5 · 3,56", "**conferência** (não entram na calibração)"],
  ], [0.50, 0.22, 0.28]),
  ESPACO(),
  NOTA("O caminho inteiro", [
    "**1.** Conferir o offset da placa com o BNC em curto (seção 4).",
    "**2.** Preparar as duas referências (seção 3).",
    "**3.** Mergulhar a sonda em cada uma e **anotar a tensão** `V:` (seção 5).",
    "**4.** Calcular V7 e a inclinação com duas contas (seção 6).",
    "**5.** Escrever os dois números na linha 17 do sketch, gravar e mandar o comando `r` (seção 7).",
    "**6.** Conferir com um líquido que não entrou na calibração (seção 8).",
  ], VERDE),
  ESPACO(),
  NOTA("Três avisos", [
    "**Os comandos `c7`, `c4` e `c10` não servem aqui.** Eles supõem que a sonda está num líquido de pH exatamente 7, 4 ou 10. Usar `c7` na água da torneira ou `c4` no vinagre grava uma reta errada. Por isso este roteiro faz a conta à mão e grava o resultado no sketch.",
    "**A precisão é menor que a dos tampões.** Espere um erro de **0,2 a 0,3 pH**. Serve para testar a montagem, aprender o procedimento e fazer medidas comparativas. Para a hidroponia, refaça com os tampões 7,00 e 4,00 no laboratório.",
    "**Este roteiro não foi testado em bancada.** Os valores de pH das referências vêm da química (constantes de equilíbrio) e de tabelas; as contas foram conferidas com o sketch. Anote o que observar.",
  ], VERMELHO),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("2. Por que esses líquidos servem"),
  P("Um bom ponto de calibração precisa de duas qualidades: **pH conhecido** e **pH firme**, que não mude com uma gota a mais de água ou com um resto do líquido anterior na sonda. É o que se chama de solução tampão."),
  TAB(["Líquido", "Por que o pH é conhecido", "Firmeza"], [
    ["Vinagre meio neutralizado", "quando metade do ácido acético vira acetato, o pH é igual ao pKa do ácido (4,76), menos uma pequena correção pela concentração: **4,65**", "**alta.** É um tampão de verdade, o mesmo par ácido/sal dos tampões de laboratório de pH 4,6"],
    ["Bicarbonato em água", "o bicarbonato fica a meio caminho entre o ácido carbônico e o carbonato; o pH é a média dos dois pKa (6,35 e 10,33): **8,3**. Quase não depende da quantidade", "**média.** Perde CO₂ para o ar e sobe com as horas: preparar na hora"],
    ["Vinagre de álcool puro (4 %)", "ácido fraco de concentração conhecida: **2,5**", "média. Muda pouco com diluição pequena"],
    ["Cremor tártaro em excesso na água", "a solução saturada é um **padrão oficial de pH: 3,56** a 25 °C", "alta, desde que sobre pó no fundo"],
    ["Leite fresco", "valor de tabela: **6,6 a 6,8**", "média. Serve só para conferir"],
  ], [0.24, 0.48, 0.28]),
  ESPACO(),
  NOTA("O que não serve como referência", [
    "**Água da torneira:** o pH permitido vai de 6,0 a 9,5 e muda de cidade para cidade. Não é “pH 7”.",
    "**Água destilada, filtrada ou mineral:** quase não tem sais; a sonda fica lenta e o valor passeia. Com o CO₂ do ar, a água pura marca perto de 5,6, não 7. O pH do rótulo da água mineral é medido na fonte.",
    "**Suco de limão, refrigerante, sabão, água sanitária:** o pH varia com a marca e a fruta. Bons para ver a sonda responder, ruins como ponto de calibração. Água sanitária e soda cáustica ainda atacam o vidro da sonda.",
  ]),

  // ---------------------------------------------------------------
  H1("3. Preparar as referências"),
  H2("3.1 Material"),
  UL([
    "**Vinagre de álcool** (o incolor). Confira no rótulo: **acidez 4 %**. Vinagre de maçã ou de vinho tem outros ácidos e sais; evite.",
    "**Bicarbonato de sódio** de cozinha ou de farmácia (puro; fermento químico **não** serve).",
    "**Água filtrada ou mineral**, na temperatura ambiente. Para enxaguar a sonda, a mesma água.",
    "**Balança de cozinha** (resolução de 1 g) e um copo medidor. Sem balança, veja a alternativa na seção 3.2.",
    "Uma tigela ou jarra grande (a mistura espuma), 3 ou 4 copos pequenos rotulados, papel macio.",
    "Opcional, para conferir: leite fresco, cremor tártaro (ingrediente único: bitartarato de potássio).",
  ]),
  H2("3.2 Referência A — tampão de acetato, pH 4,65"),
  OL([
    "Meça **250 mL de vinagre** de álcool 4 % numa tigela grande.",
    "Pese **7 g de bicarbonato de sódio**.",
    "Junte o bicarbonato **aos poucos**, mexendo. Espuma bastante: é o CO₂ saindo.",
    "Mexa até parar de borbulhar e não sobrar pó. Espere uns 5 minutos e mexa de novo para soltar o gás que ficou dissolvido.",
    "**Dilua:** 1 parte da mistura para 2 partes de água (por exemplo, 50 mL de mistura + 100 mL de água) no copo rotulado “A – 4,65”.",
  ]),
  P("A conta por trás: 250 mL de vinagre a 4 % têm 10 g de ácido acético (0,167 mol). Os 7 g de bicarbonato (0,083 mol) neutralizam **metade**. Sobram quantidades iguais de ácido e de acetato, e nessa condição o pH não depende do volume, só do ácido."),
  TAB(["Situação", "O que fazer", "Efeito no pH"], [
    ["Vinagre com outra acidez", "bicarbonato (g) = volume (mL) × acidez (%) × 0,007", "nenhum, se a conta for refeita"],
    ["Balança de 1 g de resolução", "dobre a receita: 500 mL de vinagre + 14 g", "erro de 1 g vira ± 0,06 pH"],
    ["Sem balança", "250 mL de vinagre + **1 colher de chá e meia, rasa** (colher medidora de 5 mL)", "incerteza maior: ± 0,15 pH"],
    ["Errou 10 % no bicarbonato", "—", "± 0,09 pH"],
  ], [0.28, 0.46, 0.26]),
  ESPACO(),
  P("Essa referência é estável: tampada, dura dias na geladeira. Use sempre na temperatura ambiente."),
  H2("3.3 Referência B — bicarbonato, pH 8,3"),
  OL([
    "Dissolva **1 colher de chá rasa** de bicarbonato (cerca de 5 g) em **250 mL de água** na temperatura ambiente. A quantidade não precisa ser exata.",
    "Mexa **devagar** até dissolver. Não use água quente e não agite: calor e agitação expulsam CO₂ e o pH sobe.",
    "Coloque no copo rotulado “B – 8,3” e **use em até 30 minutos**.",
  ]),
  H2("3.4 Líquidos de conferência"),
  TAB(["Líquido", "Preparo", "pH esperado"], [
    ["**Leite fresco** (UHT recém‑aberto)", "direto no copo, temperatura ambiente", "6,7 (6,6 a 6,8)"],
    ["**Vinagre de álcool puro**", "direto no copo, sem diluir", "2,5 (2,4 a 2,6)"],
    ["**Cremor tártaro saturado**", "2 colheres de chá em 100 mL de água, mexer por 2 min, esperar decantar; tem de **sobrar pó no fundo**. Medir no líquido claro", "3,56"],
  ], [0.28, 0.50, 0.22]),

  // ---------------------------------------------------------------
  QUEBRA(),
  H1("4. Antes de medir: conferir a placa"),
  P("Grave o sketch `01b_ph4502c_esp32_web` como ele está e abra o Monitor Serial a **115200 baud** (ou a página `http://192.168.4.1` na rede `Agua-pH`, senha `12345678`). A cada segundo aparece uma linha:"),
  CODIGO(`pH:7.21 V:1.642  neutro`, { arquivo: false, titulo: "Monitor Serial" }),
  ESPACO(),
  P("Para a calibração só interessa o **`V:`**, a tensão em volts no GPIO 34 (na página: “Tensão no pino”). O valor de pH ainda não vale nada."),
  OL([
    "**Offset da placa.** Tire a sonda e faça um curto no BNC (um clipe entre o pino central e a carcaça). O `V:` deve ficar em **1,667 ± 0,02 V**. Se não ficar, gire o potenciômetro azul **mais perto do BNC** até chegar lá. Tire o curto e encaixe a sonda.",
    "**Sonda hidratada.** Se a sonda ficou seca, deixe de molho na solução da tampa (ou, na falta, na referência A) por algumas horas antes de calibrar.",
    "**Aquecimento.** Deixe o circuito ligado, com a sonda num copo d'água, por 10 a 15 minutos.",
    "**Tudo na mesma temperatura**, a ambiente: referências, leite e água de enxágue fora da geladeira há pelo menos 1 hora.",
  ]),
  P("Valores **ideais** de `V:` em cada líquido, para saber se a montagem está no caminho certo (sonda perfeita e offset ajustado). O real pode diferir em até 0,1 V:"),
  TAB(["Líquido", "pH", "V: ideal no GPIO 34"], [
    ["vinagre puro", "2,5", "2,20 V"],
    ["cremor tártaro", "3,56", "2,07 V"],
    ["**A – acetato**", "**4,65**", "**1,94 V**"],
    ["leite", "6,7", "1,70 V"],
    ["BNC em curto (pH 7 ideal)", "7,0", "1,667 V"],
    ["**B – bicarbonato**", "**8,3**", "**1,51 V**"],
  ], [0.44, 0.22, 0.34]),
  ESPACO(),
  P("Repare no sentido: **mais ácido, mais tensão**. Se o `V:` não muda entre o vinagre e o bicarbonato, o problema é a ligação (BNC mal encaixado, divisor, fio do Po), não a calibração. Se passar de **2,45 V**, o ADC do ESP32 já não é confiável: refaça o ajuste do offset."),

  // ---------------------------------------------------------------
  H1("5. Medir as duas referências"),
  OL([
    "Tire a tampa da sonda e guarde‑a em pé, com a solução dentro. Enxágue a sonda com água e seque **encostando** o papel, sem esfregar.",
    "Mergulhe na **referência A (acetato)**: 2 a 3 cm de líquido, sem tocar o fundo. Mexa de leve uma vez para soltar bolhas e deixe parada.",
    "**Espere estabilizar:** o `V:` deve variar menos de **0,005 V em 30 s**. Leva de 1 a 2 minutos.",
    "Anote o valor: é o **V_A**. Anote também a temperatura ambiente, se tiver termômetro.",
    "Enxágue bem e seque encostando. Mergulhe na **referência B (bicarbonato)** e espere do mesmo jeito. No bicarbonato a sonda costuma demorar um pouco mais.",
    "Anote o valor: é o **V_B**.",
    "Enxágue, volte à referência A e confira: o `V:` deve repetir o V_A com diferença de até **0,01 V**. Se não repetir, espere mais e refaça as duas leituras.",
  ]),
  P("Não digite nenhum comando nesta etapa. Só anote."),

  // ---------------------------------------------------------------
  H1("6. Calcular a reta"),
  P("O sketch calcula `pH = 7 + (V − V7) / inclinação`. Faltam os dois números: a **inclinação** (volts por unidade de pH) e o **V7** (tensão que a sonda daria em pH 7)."),
  CODIGO(`inclinacao = (V_B - V_A) / (pH_B - pH_A)

V7 = V_A + (7 - pH_A) x inclinacao`, { arquivo: false, titulo: "as duas contas" }),
  ESPACO(),
  P("Exemplo com valores inventados, V_A = 1,951 V no acetato (pH 4,65) e V_B = 1,523 V no bicarbonato (pH 8,30):"),
  CODIGO(`inclinacao = (1,523 - 1,951) / (8,30 - 4,65) = -0,428 / 3,65 = -0,1173 V/pH

V7 = 1,951 + (7 - 4,65) x (-0,1173) = 1,951 - 0,276 = 1,675 V

saude da sonda = -0,1173 / -0,118 = 99 % da teorica`, { arquivo: false, titulo: "exemplo" }),
  ESPACO(),
  TAB(["Resultado", "Aceitar", "Fora disso"], [
    ["**Inclinação**", "entre **−0,100 e −0,124 V/pH** (85 % a 105 % da teórica, −0,118)", "em módulo menor que 0,100: sonda seca, suja ou velha, ou bicarbonato velho. Positiva: valores trocados na conta"],
    ["**V7**", "entre **1,60 e 1,73 V**", "refazer o ajuste do offset (seção 4); se persistir, sonda contaminada ou seca"],
  ], [0.20, 0.40, 0.40]),
  ESPACO(),
  P("Use a inclinação com **quatro casas decimais** e o V7 com **três**."),

  // ---------------------------------------------------------------
  H1("7. Gravar a calibração no ESP32"),
  P("A linha 17 do arquivo `01b_ph4502c_esp32_web.ino` guarda os valores padrão. Troque‑os pelos seus:"),
  CODIGO(`// antes
const float V7_PADRAO = 1.667, INCL_PADRAO = -0.118;

// depois (numeros do exemplo; use os seus, com ponto no lugar da virgula)
const float V7_PADRAO = 1.675, INCL_PADRAO = -0.1173;`, { arquivo: false, titulo: "01b_ph4502c_esp32_web.ino, linha 17" }),
  ESPACO(),
  OL([
    "Salve e **grave o sketch** no ESP32 (feche o Monitor Serial antes, se usar o `arduino-cli`).",
    "Abra o Monitor Serial e digite **`r`**. O sketch responde `padrao restaurado`. Esse passo é obrigatório: sem ele a placa continua usando a calibração antiga, guardada na memória (Preferences).",
    "Aperte o botão EN (reset) e leia a primeira linha: ela deve mostrar os seus números.",
  ]),
  CODIGO(`pH-4502C. V7 = 1.675 V   inclinacao = -0.1173 V/pH   (c7, c4, c10, r)`, { arquivo: false, titulo: "primeira linha depois do reset" }),
  ESPACO(),
  P("Na página do celular, os mesmos números aparecem em “V7 (calib.)” e “Inclinação” (esta em mV/pH: −117,3)."),
  NOTA("Quando voltar ao laboratório", [
    "Com os tampões 7,00 e 4,00, os comandos `c7` e `c4` regravam a calibração por cima desta, sem mexer no código. Antes de devolver o sketch ao repositório, volte a linha 17 aos valores originais (`1.667` e `-0.118`): a “saúde da sonda” que o `c4` mostra é calculada a partir do `INCL_PADRAO`.",
  ]),

  // ---------------------------------------------------------------
  H1("8. Conferir"),
  P("Uma calibração só vale depois de conferida com um líquido que **não** participou dela. Faça as conferências nesta ordem, enxaguando a sonda entre uma e outra e esperando estabilizar em cada líquido."),
  TAB(["Conferência", "O que fazer", "Aceitar"], [
    ["**1. A conta**", "voltar às referências A e B e ler o **pH** na tela", "4,65 e 8,3, com diferença de até 0,05. Prova que os números foram gravados e que a sonda repete"],
    ["**2. Ponto do meio**", "medir **leite fresco**", "**6,5 a 6,9**. Fica entre os dois pontos da calibração: é a conferência mais confiável"],
    ["**3. Ponto de fora**", "medir **vinagre puro** (ou cremor tártaro)", "vinagre: **2,2 a 2,8** · cremor tártaro: **3,4 a 3,8**. Está fora do trecho calibrado, por isso a tolerância é maior"],
    ["**4. Repetição**", "voltar à referência A no fim", "mesmo `V:` do começo, até 0,01 V de diferença"],
    ["**5. Bom senso**", "água da torneira", "algo entre 6 e 9, mudando devagar. Não é referência, mas um valor como 3 ou 11 indica erro"],
  ], [0.20, 0.36, 0.44]),
  ESPACO(),
  P("Depois do leite, lave a sonda com água morna e uma gota de detergente e enxágue bem: gordura e proteína grudam no vidro e deixam a sonda lenta."),
  H2("8.1 Acompanhar os dados"),
  UL([
    "**Monitor Serial:** observe `pH:` e `V:` juntos. Se o `V:` está parado e o pH parece errado, o problema é a calibração (conta ou referência). Se o `V:` não para, o problema é a sonda ou a ligação.",
    "**Página no celular:** os quatro valores (pH, tensão no pino, V7 e inclinação) ficam na mesma tela; bom para fotografar e guardar como registro.",
    "**Ruído:** com a sonda parada, o `V:` deve oscilar no máximo ± 0,003 V. Mais que isso: afaste o cabo da sonda de fontes e carregadores, confira o GND e não segure o cabo com a mão.",
  ]),
  H2("8.2 Se não passar"),
  TAB(["Sintoma", "Causa provável", "O que fazer"], [
    ["Leite certo, vinagre errado em mais de 0,3", "inclinação errada: bicarbonato velho ou quente, ou quantidade errada na referência A", "preparar B de novo, medir em até 30 min; refazer as contas"],
    ["Tudo deslocado para o mesmo lado", "V7 errado: referência A fora do pH (vinagre de outra acidez, bicarbonato mal pesado)", "refazer a referência A com balança; conferir o rótulo do vinagre"],
    ["Referência A não repete o `V:`", "sonda ainda derivando: fria, pouco hidratada ou suja", "esperar mais, hidratar, limpar"],
    ["`V:` acima de 2,45 V no vinagre", "offset da placa alto", "ajustar o potenciômetro (seção 4) e recalibrar"],
    ["`V:` igual em todos os líquidos", "BNC solto, sonda quebrada ou fio do Po fora do divisor", "conferir a ligação com o curto no BNC"],
    ["pH não muda depois de gravar", "faltou o comando `r`", "digitar `r` e reiniciar"],
  ], [0.30, 0.36, 0.34]),

  // ---------------------------------------------------------------
  H1("9. Ficha de registro"),
  TAB(["Item", "Valor"], [
    ["Data · temperatura ambiente", ""],
    ["`V:` com o BNC em curto (esperado 1,667 V)", ""],
    ["V_A — referência A, acetato (pH 4,65)", ""],
    ["V_B — referência B, bicarbonato (pH 8,3)", ""],
    ["V_A repetido no fim", ""],
    ["Inclinação = (V_B − V_A) / 3,65", ""],
    ["V7 = V_A + 2,35 × inclinação", ""],
    ["pH lido no leite (esperado 6,5 a 6,9)", ""],
    ["pH lido no vinagre puro (esperado 2,2 a 2,8)", ""],
    ["pH lido na água da torneira", ""],
  ], [0.62, 0.38]),
  ESPACO(),
  P("Os números 3,65 e 2,35 da ficha valem para pH_A = 4,65 e pH_B = 8,30."),

  // ---------------------------------------------------------------
  H1("10. Cuidados e limites"),
  UL([
    "**Guardar a sonda** na tampa, com a solução original. Se a solução se perdeu, use provisoriamente a referência A; **nunca** água destilada ou filtrada, que estraga a sonda aos poucos.",
    "**Não devolva** líquido usado ao recipiente da referência, e não meça direto na garrafa de vinagre ou na caixa de leite.",
    "**A calibração vale para esta montagem** (este ESP32, este divisor, esta sonda) e por cerca de uma semana de uso.",
    "**De onde vem o erro de 0,2 a 0,3 pH:** incerteza das referências caseiras (± 0,1 cada), ADC interno do ESP32 (até 0,2 pH) e temperatura. Com tampões comprados, o mesmo sketch chega a 0,2 pH; com o ADS1115 (sketch `01c`), a 0,1.",
    "**O bicarbonato é o ponto mais fraco.** Se as conferências do lado ácido passam e você só vai medir líquidos ácidos ou neutros, a calibração serve.",
  ]),
  H2("Fontes"),
  UL([
    "Tutorial “Sensor de pH pH‑4502C: instalação, calibração e uso na hidroponia” (este repositório): offset, estabilização, critérios de inclinação.",
    "Constantes a 25 °C: ácido acético, pKa 4,76; ácido carbônico, pKa 6,35 e 10,33.",
    "NIST / IUPAC: padrões primários de pH. Hidrogenotartarato de potássio saturado a 25 °C, pH 3,557.",
    "Tampão acetato 0,1 mol/L de ácido e 0,1 mol/L de sal: pH 4,65 a 25 °C (valor de tabela de laboratório).",
  ]),
];

module.exports = DOC({ titulo: "Calibração caseira do sensor de pH pH‑4502C", rodape: "Tutorial — Calibração caseira do pH‑4502C — Espaço CRIA", corpo });
if (require.main === module) salvar(module.exports, SAIDA);
