# aula-ads1115 — testando o ADS1115 com um voltímetro (Uno e ESP32)

Tutorial para testar o módulo ADS1115 (conversor A/D de 16 bits, I²C, 4 entradas): o que é, por que usar,
como funciona e um voltímetro de 4 canais, primeiro no Arduino Uno e depois trocando pelo ESP32.

**Nada foi testado em hardware.** Os sketches compilam e os esquemas foram conferidos com a folha de dados.

| Pasta | Conteúdo |
|---|---|
| `codigo/01_scanner_i2c_uno`, `01b_scanner_i2c_esp32` | scanner I²C: o módulo responde em `0x48`? |
| `codigo/02_voltimetro_ads1115_uno` | voltímetro no Uno (Serial), com escala automática e comparação com o `analogRead` |
| `codigo/02b_voltimetro_ads1115_esp32` | o mesmo no ESP32 (ADS1115 em 3,3 V, SDA 21, SCL 22, comparação com o GPIO 34) |
| `codigo/02c_voltimetro_ads1115_esp32_web` | o mesmo, com página no celular (`monitor_wifi.h`, `pagina_web.h`) |
| `esquemas/` | gerador Fritzing (`python esquemas.py`) → `saida/*.fzz` e `*.png` |
| `gerador/tutorial-voltimetro/` | `tutorial.js` (texto), `figuras.py` (diagramas), `gerar_tutorial.sh` |
| `saida/` | `Tutorial-ADS1115-Voltimetro.docx/odt/pdf` |

Montagem do voltímetro (igual nas duas placas): A0 = cursor de um potenciômetro de 10 kΩ (e o conversor da placa),
A1 = ponta direta (2 pilhas AA), A2 = ponta com divisor 10 kΩ / 2 kΩ (bateria de 9 V), A3 = GND.

Biblioteca: Adafruit ADS1X15 (2.6.2) + Adafruit BusIO.

```
arduino-cli compile --fqbn arduino:avr:uno codigo/02_voltimetro_ads1115_uno
arduino-cli compile --fqbn esp32:esp32:esp32 codigo/02c_voltimetro_ads1115_esp32_web
cd esquemas && python esquemas.py
cd gerador && npm install && bash tutorial-voltimetro/gerar_tutorial.sh
```
