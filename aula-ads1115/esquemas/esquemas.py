"""Esquemas de montagem (Fritzing) da aula do ADS1115: scanner I2C e voltimetro, no Arduino Uno e no ESP32.
python esquemas.py              -> saida/*.fzz + *.png  (precisa de sessao grafica para o Fritzing)
python esquemas.py --sem-export -> so os .fzz
Peca do ADS1115 (cria_ads1115): ferramentas/fritzing/gerar_pecas_agua.py
Trilhas de baixo da protoboard: W (linha vermelha) = alimentacao (5 V no Uno, 3V3 no ESP32), X (linha azul) = GND."""
import os, sys
from fzgen import *
from export import export

UNO, ESP32 = "arduino_Uno_Rev3(fix)", "esp32_p30_w11_9de09df6ee672a047957b8e804927eb5_1"
HALF = "13f88e58b86d08d73d112f0fb05e6968"
RES, POT = "ResistorModuleID", "3234DFDC00PotentiometerModuleID"
ADS = "cria_ads1115"                                   # c0 VDD c1 GND c2 SCL c3 SDA c4 ADDR c5 ALRT c6 A0 c7 A1 c8 A2 c9 A3
PILHAS, BAT9V = "1000AFDF10011leg", "77c36646df552e9fe72f360837f556ccleg"   # c0 -, c1 +
LARANJA_3V3 = "#ff7033"
COL = 2                                                # coluna do VDD do ADS1115; A0 = COL+6 ... A3 = COL+9

def rz(col): return col + 1 if col % 6 == 2 else col      # trilhas pulam as colunas 8, 14, 20...
SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "saida")

def base(placa):
    """Placa + protoboard de 400 furos. Devolve (sketch, placa, protoboard, cor da alimentacao, pinos SCL, SDA e analogico)."""
    sk = Sketch()
    if placa == "uno":
        p = sk.add(Part(UNO, "Arduino Uno", 0, 70)); bb = sk.add(Part(HALF, "Protoboard", 330, 20))
        cor = VERMELHO
        sk.wire(p, "connector87", bb, "pin3W", cor)        # 5V
        sk.wire(p, "connector88", bb, "pin3X", PRETO)
        return sk, p, bb, cor, "A5/SCL", "A4/SDA", "A0"
    p = sk.add(Part(ESP32, "ESP32 DevKit V1", 0, 40)); bb = sk.add(Part(HALF, "Protoboard", 180, 30))
    cor = LARANJA_3V3
    sk.wire(p, "3V3", bb, "pin3W", cor)
    sk.wire(p, "connector1", bb, "pin3X", PRETO)
    return sk, p, bb, cor, "D22", "D21", "D34"

def ads(sk, p, bb, cor, scl, sda):
    """ADS1115 na linha J: VDD na trilha W (+), GND e ADDR na trilha X (-) (0x48), SCL (verde) e SDA (azul) na placa."""
    m = sk.add(Part(ADS, "ADS1115", 0, 0))
    sk.mount(m, "connector0", bb, f"pin{COL}J", others=[(f"connector{i}", f"pin{COL+i}J") for i in range(1, 10)])
    sk.wire(bb, f"pin{COL}F", bb, f"pin{rz(COL)}W", cor)
    sk.wire(bb, f"pin{COL+1}F", bb, f"pin{rz(COL+1)}X", PRETO)
    sk.wire(bb, f"pin{COL+2}H", p, scl, VERDE)
    sk.wire(bb, f"pin{COL+3}I", p, sda, AZUL)
    sk.wire(bb, f"pin{COL+4}F", bb, f"pin{rz(COL+4)}X", PRETO)

def resistor(sk, bb, valor, rotulo, c0, linha):
    r = sk.add(Part(RES, rotulo, 0, 0, props={"resistance": valor}))
    sk.mount(r, "connector0", bb, f"pin{c0}{linha}", others=[("connector1", f"pin{c0+4}{linha}")])

def voltimetro(placa, nome, x_fontes):
    sk, p, bb, cor, scl, sda, analogico = base(placa)
    ads(sk, p, bb, cor, scl, sda)
    a0, a1, a2, a3 = COL + 6, COL + 7, COL + 8, COL + 9
    # A0: potenciometro de 10 k na metade de baixo (extremos nas trilhas, cursor no A0 do ADS e no conversor da placa)
    pot = sk.add(Part(POT, "Potenciômetro 10 kΩ", 0, 0))
    sk.mount(pot, "leg1", bb, "pin15B", others=[("wiper", "pin17B"), ("leg2", "pin19B")])
    sk.wire(bb, "pin15A", bb, "pin15X", PRETO)
    sk.wire(bb, "pin19A", bb, "pin19W", cor)
    sk.wire(bb, "pin17C", bb, f"pin{a0}I", AMARELO)
    sk.wire(bb, "pin17D", p, analogico, AMARELO)
    # A1: ponta de prova direta (duas pilhas AA, embaixo da protoboard): desce pela coluna 12
    sk.wire(bb, f"pin{a1}G", bb, "pin12E", LARANJA)
    pilhas = sk.add(Part(PILHAS, "2 pilhas AA", bb.x + x_fontes, bb.y + 335, rot=270))
    sk.wire(pilhas, "connector1", bb, "pin12A", LARANJA)
    sk.wire(pilhas, "connector0", bb, "pin11X", PRETO)
    # A2: ponta de prova com divisor 10 k / 2 k (bateria de 9 V, embaixo da protoboard)
    resistor(sk, bb, "10k", "10 kΩ", 22, "D")
    resistor(sk, bb, "2k", "2 kΩ", 26, "C")
    sk.wire(bb, "pin30A", bb, "pin30X", PRETO)
    sk.wire(bb, "pin26E", bb, f"pin{a2}G", ROXO)
    bat = sk.add(Part(BAT9V, "Bateria 9 V", bb.x + x_fontes + 190, bb.y + 300))
    sk.wire(bat, "connector1", bb, "pin22A", VERMELHO)
    sk.wire(bat, "connector0", bb, "pin23X", PRETO)
    # A3: sem uso, no GND
    sk.wire(bb, f"pin{a3}F", bb, f"pin{rz(a3)}X", PRETO)
    return sk.save(SAIDA, nome)

ROXO = "#8e44ad"

def e1():
    sk, p, bb, cor, scl, sda, _ = base("uno"); ads(sk, p, bb, cor, scl, sda)
    return sk.save(SAIDA, "01_scanner_ads1115_uno")
def e1b():
    sk, p, bb, cor, scl, sda, _ = base("esp32"); ads(sk, p, bb, cor, scl, sda)
    return sk.save(SAIDA, "01b_scanner_ads1115_esp32")
def e2():  return voltimetro("uno", "02_voltimetro_ads1115_uno", 20)
def e2b(): return voltimetro("esp32", "02b_voltimetro_ads1115_esp32", 20)

TODOS = (e1, e1b, e2, e2b)

if __name__ == "__main__":
    os.makedirs(SAIDA, exist_ok=True)
    for f in os.listdir(SAIDA): os.remove(os.path.join(SAIDA, f))
    for fn in TODOS: print("gerado", fn())
    if "--sem-export" not in sys.argv:
        for p in export(SAIDA): print("png", p, os.path.getsize(p) // 1024, "KB")
