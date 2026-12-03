# claudin-rob — kit de aulas de Arduino/ESP32/IoT (Espaço Cria)

Repositório com 7 sequências didáticas completas (sketches compilados, esquemas Fritzing, scripts Python e guias
Aluno/Professor em DOCX/ODT/PDF) e um gerador reproduzível para tudo isso. Este arquivo é a referência para
**instalar todas as dependências em outra máquina** (o alvo principal é **Linux Mint**; o Windows original está
documentado no README.md) e para saber como cada peça é regenerada.

> Atalho: em Linux Mint/Ubuntu rode `bash setup-linux-mint.sh` (instala tudo listado abaixo e baixa os modelos).
> Depois, `bash verificar.sh` compila todos os sketches e testa o Python para confirmar.

## 1. Estrutura

| Pasta | Conteúdo |
|---|---|
| `aula-servos/` | Servomotores SG90 → Servo Mini Arm (6 encontros) |
| `aula-leds/` | LEDs, botão, pot, RGB, semáforo, ESP32 + web (4 aulas) |
| `aula-distancia/` | HC-SR04, serial + Python ao vivo, buzzer, alarme de ré, ESP32 web, WhatsApp/e-mail (6 aulas) |
| `aula-sensores/` | DS18B20, DHT11, MQ-2, MQ-135, BME680, pH-4502C — Uno e ESP32 com monitor Wi-Fi (6 aulas) |
| `aula-esp32cam/` | ESP32-CAM OV3660: stream, PIR+SD, Drive/Telegram, OpenCV, MediaPipe gestos→LEDs (5 aulas); `05_cam_timelapse_telemetria`: time-lapse no microSD a cada 10 min, nó da telemetria-cria (`fotos`, `pendentes`), upload por `POST /api/imagens/<no>` e página ao vivo no IP da câmera (precisa da CriaTelemetria e de `credenciais.h`) |
| `aula-ar/` | Qualidade do ar: DHT11 (módulo 3 pinos), DHT22/AM2302, MQ-2, MQ-135, MH-Z19C — teste individual Uno/ESP32 + monitor completo (Uno via gateway USB, ESP32 via CriaTelemetria → painel da telemetria-cria) |
| `aula-agua/` | Monitor de água: pH-4502C, YF-S201/ZJ-S201 (vazão, efeito Hall), HX710B+MPS20N0040D (pressão → nível) e ADS1115 (ADC 16 bits, como no nó `horta/no1` da telemetria-cria) — teste individual Uno/ESP32 + projeto com LED RGB e buzzer (Uno e ESP32 com monitor Wi-Fi). Também o timer da bomba da hidroponia com módulo relé (sketches `05*`: Uno com `millis()`, EEPROM e DS3231; ESP32 com página Wi-Fi), tutorial em `gerador/tutorial-timer-bomba/` (`bash gerar_tutorial.sh`; esquemas só dele: `python esquemas.py --so 05`). E o sensor de condutividade TDS Meter V1.0 com DS18B20 no ESP32 (sketches `06*`: teste, página Wi-Fi e nó da telemetria com CriaTelemetria), tutorial em `gerador/tutorial-tds/` (`bash gerar_tutorial.sh`; capturas da página e do painel: `capturar_paginas.sh`; esquemas: `python esquemas.py --so 06`). Nos nós da telemetria (`06c` e `06d`, este sem o DS18B20) o sensor é ligado pelo GPIO 32 só durante a medida, o nó publica o aviso `tds-ligado` antes de ligar e mede a cada 13 s, para não deslocar o pH da sonda que está na mesma água; `06e_tds_tempo_de_resposta` mede pela serial o tempo de resposta do sensor. A seção 12 do tutorial cita o ensaio de 03/12/2026: os números vêm de `gerador/tutorial-tds/ensaio-2026-12-03.json` e as figuras `ensaio_*.png`, escritos por `telemetria-cria/validacao/interferencia-ph-condutividade-2026-12-03/exportar_para_o_tutorial.py`. E o sensor de temperatura DS18B20 (TO-92 e sonda à prova d'água, dados no GPIO 4 com 4,7 kΩ ao 3V3) no ESP32 (sketches `07*`: teste com leitura do endereço, página Wi-Fi com ajuste do zero e nó da telemetria; OneWire + DallasTemperature), tutorial em `gerador/tutorial-ds18b20/` (`bash gerar_tutorial.sh`; capturas: `capturar_paginas.sh`; esquemas: `python esquemas.py --so 07`). E o nível do reservatório por pressão com o módulo HX710B + MPS20N0040D no ESP32 (sketches `10*`: teste, página Wi-Fi e nó da telemetria; sem biblioteca), tutorial em `gerador/tutorial-hx710b/` (`bash gerar_tutorial.sh`; capturas: `capturar_paginas.sh`; esquema: `python esquemas.py --so 10`). E o sensor de luz BH1750 (placa GY-302, I2C nos GPIO 21/22) no ESP32 (sketches `08*`: teste, página Wi-Fi com soma da luz das últimas 24 h e nó da telemetria com `iluminancia` e `dli-estimado`; biblioteca BH1750), tutorial em `gerador/tutorial-bh1750/` (`bash gerar_tutorial.sh`; capturas: `capturar_paginas.sh`; esquemas: `python esquemas.py --so 08`). E o sensor de vazão YF-S201 no ESP32 (sketches `09*`: teste, página Wi-Fi com calibração pelo balde e alerta de bomba sem vazão, e nó da telemetria com `vazao`, `volume` e `circulacao`; sem biblioteca, pulsos por interrupção no GPIO 27), tutorial em `gerador/tutorial-yfs201/` (`bash gerar_tutorial.sh`; capturas: `capturar_paginas.sh`; esquemas: `python esquemas.py --so 09`). E dois nós de ensaio da telemetria com um só sensor (projeto `teste`, precisam de `credenciais.h`): `01d_ph4502c_esp32_telemetria` (pH-4502C pelo ADC do ESP32, sem ADS1115; publica `ph`, `tensao` e `ruido`) e `06d_tds_esp32_telemetria_so_tds` (TDS Meter sem DS18B20, água suposta a 25 °C; publica `condutividade`, `tds` e `tensao`, com a reta de calibração de 01/12/2026 nas constantes `CAL_*`) |
| `aula-ads1115/` | ADS1115 (conversor A/D de 16 bits, I2C): scanner I2C e voltímetro de 4 canais com escala automática, no Uno (`01`, `02`) e no ESP32 (`01b`, `02b`, `02c` com página Wi-Fi); ADS em 5 V no Uno e em 3,3 V no ESP32. Tutorial único (sem guias Aluno/Professor) em `gerador/tutorial-voltimetro/` (`bash gerar_tutorial.sh`); esquemas: `python esquemas.py`. Biblioteca Adafruit ADS1X15 |
| `aula-tapo/` | Câmera Tapo C200/TC70: instalação, app, microSD/nuvem/NVR, RTSP/ONVIF, ESP32 atuador (relé/buzzer/RGB), gestos + reconhecimento facial (6 aulas) |
| `apresentacao-telemetria/` | Apresentação interativa do projeto telemetria-cria (29 slides, pptxgenjs): `gerador/gerar_slides.js` → `saida/*.pptx`; `gerador/gerar_tudo.sh` converte para PDF/ODP e gera a apostila DOCX/ODT (`gerar_docx.js`). Imagens das peças em `imagens/pecas` vêm dos SVG do Fritzing (`gerador/raster.js`, sharp). Precisa de `npm install` em `gerador/` e da skill pptx do Claude (`PPTX_SKILL_DIR`, para `apply_theme.js`) |
| `revisao-enem-fisica/` | Revisão de Física do ENEM (provas 2021–2025 analisadas): PDF em LaTeX (`tex/`, pdflatex 2×) e apresentação interativa ODP/PPTX (`apresentacao/gerador/gerar_tudo.sh`, pptxgenjs); ver o README da pasta |
| `python-dados/` | Ambiente Python (uv) usado por TODOS os scripts Python das aulas (`pyproject.toml` + `uv.lock`) |
| `iot-stack/` | docker-compose InfluxDB 2 + Grafana + ponte MQTT→InfluxDB (opcional, laboratório) |
| `ferramentas/fritzing/user-parts/` | Peças Fritzing extras (ESP32 DevKit, ESP32-CAM, DHT11, BME680, módulo MQ, PIR, módulo relé KY-019, e `cria_dht11_mod3`, `cria_dht22_fios`, `cria_mhz19b`, `cria_mhz19c` geradas por `ferramentas/fritzing/gerar_pecas_ar.py`; `cria_yfs201`, `cria_hx710b`, `cria_ads1115`, `cria_tds` (TDS Meter V1.0) e `cria_ds18b20_sonda` (DS18B20 à prova d'água; a peça `DS18B20_fixed` do core não renderiza) e `cria_ds18b20_to92` (DS18B20 TO-92 visto pela face plana: GND, DQ, VDD) por `gerar_pecas_agua.py`; `cria_ds3231` é a peça ZS-042 do core com o grupo `id="breadboard"`, usada no timer da bomba; `cria_bh1750` (GY-302) por `gerar_pecas_luz.py`) |
| `imagens/logos/` | Logos da capa dos guias (só na 1ª página) |

Cada `aula-*/` tem: `codigo/` (sketches `.ino`, um por pasta, + headers comuns), `esquemas/` (gerador Fritzing:
`esquemas.py`, `fzgen.py`, `fzparse.py`, `export.py` → `saida/*.fzz` e `*.png`), `gerador/` (guias: `guia-aluno.js`,
`guia-professor.js`, `lib.js`, `gerar.js`, `converter.sh`/`.ps1`) e `saida/` (Guia-do-Aluno-*.docx/odt/pdf e
Guia-do-Professor-*). `aula-distancia/python/`, `aula-esp32cam/python/` e `aula-tapo/python/` têm os scripts Python.

## 2. Dependências — lista completa

### 2.1 Sistema (apt no Linux Mint)
| Pacote | Para quê |
|---|---|
| `git`, `curl`, `unzip`, `build-essential` | base |
| `python3` (≥ 3.13 — usar o do `uv`, ver 2.3), `python3-venv` | scripts |
| `nodejs` (≥ 18; usamos 24) + `npm` | gerador dos guias (docx-js) |
| `libreoffice-writer`, `libreoffice-draw` | DOCX→ODT/PDF e SVG→PNG dos esquemas |
| `fonts-crosextra-carlito`, `fonts-liberation` | **obrigatório para os guias**: Carlito tem as métricas da Calibri (fonte do corpo); o código usa Liberation Mono. Sem a Carlito o LibreOffice substitui por Noto Sans (mais larga) e toda a paginação do ODT/PDF muda |
| `poppler-utils` (`pdftoppm`, `pdfinfo`, `pdftotext`) | conferência dos PDFs |
| `pandoc` | leitura de DOCX (opcional) |
| `fritzing` + `fritzing-parts` | exportar os esquemas (`fritzing --svg`); no Mint vem 0.9.3b (funciona) |
| `mosquitto`, `mosquitto-clients` | broker MQTT das aulas de IoT |
| `docker.io` + `docker-compose-v2` (opcional; **não** existe `docker-compose-plugin` no apt do Ubuntu/Mint — esse nome é do repositório da Docker) | InfluxDB + Grafana (`iot-stack/`); depois `sudo usermod -aG docker $USER` e logout/login |
| `dialout` no grupo do usuário (`sudo usermod -aG dialout $USER`) | acesso às portas seriais `/dev/ttyUSB*` / `/dev/ttyACM*` |
| Opcionais GUI: `arduino-ide` (AppImage/flatpak), `thonny`, `putty`, `sqlitebrowser`, Node-RED (`npm i -g node-red`), Cursor, Claude Code (`npm i -g @anthropic-ai/claude-code`) | ambiente completo do laboratório |

Drivers USB-serial: no Linux o CH340 e o CP210x já vêm no kernel (`ch341`, `cp210x`); só o grupo `dialout` é necessário.

### 2.2 Arduino CLI — cores e bibliotecas (obrigatório para compilar/gravar)
Instalar: `curl -fsSL https://raw.githubusercontent.com/arduino/arduino-cli/master/install.sh | sh` (fica em `~/bin`).
```
arduino-cli config init
arduino-cli config add board_manager.additional_urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core update-index
arduino-cli core install arduino:avr        # 1.8.8  (Uno/Nano)
arduino-cli core install esp32:esp32        # 3.3.12 (ESP32 Dev Module, AI Thinker ESP32-CAM)
```
Bibliotecas (`arduino-cli lib install "<nome>"`), versões usadas na compilação de referência:

| Biblioteca | Versão | Aulas |
|---|---|---|
| ESP32Servo | 3.2.1 | servos (ESP32) |
| Servo | 1.3.0 | servos (Uno) — **não vem com o core AVR**, instalar com `arduino-cli lib install Servo` |
| EEPROM, Preferences, WiFi, WebServer, WiFiClientSecure, HTTPClient, SD_MMC, FS, esp_camera, esp_http_server | vêm com os cores | várias |
| OneWire | 2.3.8 | sensores (DS18B20) |
| DallasTemperature | 4.0.6 | sensores (DS18B20) |
| DHT sensor library | 1.4.7 | sensores (DHT11) |
| Adafruit Unified Sensor | 1.1.15 | DHT, BME680 |
| Adafruit BusIO | 1.17.4 | BME680 |
| Adafruit BME680 Library | 2.0.6 | sensores (BME680) |
| MQUnifiedsensor | 3.0.0 | sensores (MQ-2, MQ-135) |
| Adafruit ADS1X15 | 2.6.2 | aula-agua 01c e aula-ar 03c (ADS1115; depende de Adafruit BusIO). pH, YF-S201 e HX710B da aula-agua não usam biblioteca (protocolo/contas no sketch) |
| BH1750 (Christopher Laws) | 1.3.0 | aula-agua 08* (sensor de luz GY-302; a mesma do nó `horta/no2` da telemetria-cria) |
| PubSubClient | 2.8 | desafios MQTT |
| ArduinoJson | 7.4.3 | desafios |
| LiquidCrystal I2C, Adafruit SSD1306, Adafruit GFX Library, NewPing | 1.1.2 / 2.5.17 / 1.12.6 / 1.9.7 | extras/desafios |
| ESP Mail Client (Mobizt) | 3.4.24 | opcional (o sketch de e-mail usa SMTP manual, sem lib) |
| CriaTelemetria | 0.2.0 | aula-ar 06b — não está no gerenciador: `ln -s /dados/Projetos/telemetria-cria/firmware/biblioteca-cria ~/Arduino/libraries/CriaTelemetria` (depende de PubSubClient). O MH-Z19C e os MQ da aula-ar não usam biblioteca (protocolo e contas no sketch) |

FQBNs usados: `arduino:avr:uno`, `esp32:esp32:esp32`, `esp32:esp32:esp32cam`, `esp32:esp32:esp32doit-devkit-v1` (nó da telemetria, aula-ar 06b; precisa de `credenciais.h` copiado de `credenciais.exemplo.h`, fora do git). (aula-tapo: `esp32:esp32:esp32`; ESPmDNS vem no core.)
Gravar: `arduino-cli upload -p /dev/ttyUSB0 --fqbn esp32:esp32:esp32 <pasta_do_sketch>`.

### 2.3 Python (todos os scripts) — pasta `python-dados/`, gerenciada por **uv**
Instalar uv: `curl -LsSf https://astral.sh/uv/install.sh | sh`. Depois `cd python-dados && uv sync` (usa `uv.lock`;
baixa o Python 3.13 se preciso). Rodar scripts com `uv run python <script>` a partir de `python-dados/`
(ex.: `uv run python ../aula-distancia/python/plot_distancia.py --simular`).

Pacotes (em `pyproject.toml`): pyserial, matplotlib, numpy, pandas, scipy, scikit-learn, seaborn, plotly, jupyterlab,
ipywidgets, openpyxl, paho-mqtt, influxdb-client, streamlit, dash, fastapi, uvicorn[standard], requests,
**opencv-python (5.x)**, **mediapipe (≥ 1.0 — API `mediapipe.tasks`)**.
Sem uv: `pip install pyserial matplotlib numpy requests opencv-python mediapipe paho-mqtt influxdb-client streamlit`.

Arquivos de modelo (NÃO estão no git — o `setup-linux-mint.sh` baixa; ~17 MB) em `aula-esp32cam/python/modelos/`:
- `gesture_recognizer.task` — https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/latest/gesture_recognizer.task
- `hand_landmarker.task` — https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task
- `haarcascade_frontalface_default.xml` — https://raw.githubusercontent.com/opencv/opencv/4.x/data/haarcascades/haarcascade_frontalface_default.xml
- `face_detection_yunet_2023mar.onnx` — https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx
  (o OpenCV 5 removeu `cv2.CascadeClassifier`; `reconhecer_imagem.py` usa o Haar se existir e a API estiver disponível, senão o YuNet)

E em `aula-tapo/python/modelos/` (reconhecimento facial OpenCV, ~47 MB; o setup baixa):
- `face_detection_yunet_2023mar.onnx` — https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx
- `face_recognition_sface_2021dec.onnx` — https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_recognition_sface/face_recognition_sface_2021dec.onnx
- `gesture_recognizer.task` — cópia do modelo acima (mesmo arquivo)

A aula Tapo usa também: VLC (`apt install vlc`, opcional) e, para o desafio ONVIF, `uv add onvif-zeep`.

### 2.4 Node (gerador dos guias)
Em cada `aula-*/gerador/`: `npm install docx@9` (único pacote; `package.json` já aponta `docx ^9.7`). Node 18+.

### 2.5 Fritzing (esquemas)
- App: `sudo apt install fritzing fritzing-parts` (Mint 22.x instala **1.0.1**, testado; Mint 21 traz 0.9.3b) — ou a build
  portátil usada no Windows (GitHub fritzing-app, release CD-548). O gerador chama `fritzing --svg <pasta>`; caminho
  ajustável por `FRITZING_BIN`. Precisa de sessão gráfica (`DISPLAY`), mesmo em modo `--svg`.
- Biblioteca core: `/usr/share/fritzing/parts` (apt) — ajustável por `FRITZING_PARTS` (precisa das subpastas `core/` e `svg/core/`).
  O pacote Debian do 1.0.1 copia isso para `~/.local/lib/fritzing/fritzing-parts/` na 1ª execução (não mexer lá).
- Peças extras do curso: copie `ferramentas/fritzing/user-parts/*` para `~/Documents/Fritzing/parts/` (cria `user/` e
  `svg/user/{breadboard,schematic,pcb,icon}`) — ou aponte `FRITZING_USER_PARTS`. Já incluem o patch de `id="breadboard"` do BME680.
  **Atenção (Linux):** o Fritzing procura as peças em `$(xdg-user-dir DOCUMENTS)/Fritzing/parts` — em sistema em português
  isso é `~/Documentos/Fritzing/parts`. Sem a cópia lá, o export dá `module id ESP32-CAM_1 not found in database` e a peça
  some do PNG. O `setup-linux-mint.sh` copia para as duas pastas; o `fzgen.py` também procura nas duas.
- Conversão SVG→PNG: LibreOffice (`soffice`), ajustável por `SOFFICE_BIN`.

### 2.6 Serviços externos (só para as aulas que os usam; credenciais NUNCA no git)
CallMeBot (WhatsApp), Gmail com senha de app (SMTP), Google Apps Script (Drive), bot do Telegram, rede Wi-Fi com internet.
Preencha as constantes no topo dos sketches 05 (distância), 03 (esp32cam) na hora da aula.

### 2.7 Hardware por aula (resumo)
Arduino Uno/Nano, ESP32 Dev Module (DevKit V1, 30 pinos), ESP32-CAM AI-Thinker (OV3660/OV2640) + adaptador USB-serial 5 V
ou base ESP32-CAM-MB, microSD, SG90 (180°) ×4 + Servo Mini Arm impresso, potenciômetros 10k, botões, LEDs + RGB, buzzer
passivo MH-FMD, HC-SR04, HC-SR501 (PIR), DS18B20, DHT11, MQ-2, MQ-135, BME680, pH-4502C + sonda BNC + tampões, resistores
(220 Ω, 1 k, 2 k, 4,7 k, 10 k), capacitor 470 µF, fonte 5 V 2 A, protoboards e jumpers.

## 3. Como regenerar cada coisa
```
# compilar um sketch
arduino-cli compile --fqbn arduino:avr:uno aula-leds/codigo/02_semaforo
arduino-cli compile --fqbn esp32:esp32:esp32cam aula-esp32cam/codigo/01_cam_foto_stream

# esquemas Fritzing de uma aula  (gera .fzz, exporta SVG pelo Fritzing e converte para PNG)
cd aula-sensores/esquemas && python esquemas.py            # --sem-export para só gerar os .fzz

# guias de uma aula  (DOCX -> ODT + PDF)
cd aula-sensores/gerador && bash converter.sh               # Windows: powershell -File converter.ps1

# scripts Python
cd python-dados && uv run python ../aula-esp32cam/python/gestos_leds.py --webcam --sem-esp
```
Os sketches do ESP32 das aulas de sensores e ESP32-CAM precisam dos headers comuns (`monitor_wifi.h`, `pagina_web.h`,
`camera_aithinker.h`) **dentro da pasta de cada sketch** — já estão copiados; se editar o header, copie de novo.

## 4. Convenções e armadilhas conhecidas
- Guias no LibreOffice (Linux, 24.2): todo `spacing.line` precisa de `lineRule: LineRuleType.AUTO` (sem isso vira entrelinha
  fixa: logos cortadas, título da capa sobreposto); o estilo `Normal` tem de ser declarado em `paragraphStyles` (o LibreOffice
  não leva o `docDefaults` para o ODT e a entrelinha 1,15 some). Já corrigido no `lib.js` de `aula-sensores` — os `lib.js` das
  outras aulas ainda são a versão antiga; copie o de sensores antes de regerar. Capa: logos em faixas (`ORDEM_LOGOS`, `LOGO_H`).
- Guias: `lib.js` monta o sumário manualmente (o LibreOffice não atualiza campos TOC) e aplica quebras de página no
  título seguinte (`pageBreakBefore`), evitando páginas em branco. Figuras aceitam PNG e JPG. Logos só na capa.
- Fritzing: pinos de trilha da protoboard pulam as colunas 8, 14, 20, … (helper `rz()`); resistores ocupam 4 colunas
  (400 mil); peças só renderizam se o SVG tiver grupo `id="breadboard"`; SVG com unidade `px` = 72 dpi; alguns fzp usam
  `svgId ≠ connectorId` (mapeado em `fzparse.bbmap`).
- ESP32 core 3.x: PWM com `ledcAttach/ledcWrite` (não `ledcSetup`); `tone()` existe; ADC 12 bits; pot no 3V3; sinais
  de 5 V (HC-SR04 ECHO, MQ AO, pH Po) exigem divisor 1 k/2 k.
- ESP32-CAM: PSRAM necessária acima de VGA; SD em modo 1-bit libera GPIO 4/12/13; GPIO 0 ao GND só para gravar.
- Portas seriais: uma por programa (fechar o Monitor Serial antes do Python). No Linux: grupo `dialout`.
- Windows (máquina original): Fritzing portátil em `C:\Ferramentas\Fritzing`; detalhes de WSL2/Docker no README.md.
