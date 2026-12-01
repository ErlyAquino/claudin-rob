"""Diagramas proprios do tutorial do ADS1115 (matplotlib; nada copiado da web).
  pinagem.png   a plaquinha vista de cima e a funcao dos 10 pinos
  blocos.png    o caminho do sinal dentro do chip: chave seletora, amplificador, conversor, referencia e I2C
  degraus.png   o mesmo trecho de tensao visto por 10 bits (Uno), 12 bits (ESP32) e 16 bits (ADS1115)
  faixas.png    as seis faixas do amplificador e o tamanho do degrau em cada uma
  divisor.png   a ponta de prova com divisor 10 k / 2 k
Uso (a partir de python-dados/):  uv run python ../aula-ads1115/gerador/tutorial-voltimetro/figuras.py
"""
import os
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker
from matplotlib.patches import FancyBboxPatch, Rectangle, Circle, FancyArrowPatch

AQUI = os.path.dirname(os.path.abspath(__file__))
AZUL, LARANJA, CINZA, VERDE, VERM = "#1f4e79", "#c55a11", "#595959", "#2e7d32", "#c0392b"
plt.rcParams["font.family"] = "DejaVu Sans"


def salvar(fig, nome):
    fig.savefig(os.path.join(AQUI, nome), dpi=200, facecolor="white")
    plt.close(fig)
    print("figura:", nome)


def tela(w, h, xmax, ymax):
    fig, ax = plt.subplots(figsize=(w, h))
    ax.set_xlim(0, xmax); ax.set_ylim(0, ymax); ax.axis("off")
    fig.subplots_adjust(left=0.01, right=0.99, top=0.99, bottom=0.01)
    return fig, ax


def caixa(ax, x, y, w, h, texto, cor="#deeaf6", borda=AZUL, fs=8.5, negrito=False, cortexto="black"):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.08", fc=cor, ec=borda, lw=1.3, zorder=3))
    ax.text(x + w / 2, y + h / 2, texto, zorder=4, ha="center", va="center", fontsize=fs,
            fontweight="bold" if negrito else "normal", color=cortexto)


def seta(ax, p0, p1, cor=CINZA, lw=1.5, estilo="-|>", rad=0.0):
    ax.add_patch(FancyArrowPatch(p0, p1, arrowstyle=estilo, mutation_scale=12, color=cor, lw=lw,
                                 connectionstyle=f"arc3,rad={rad}", shrinkA=0, shrinkB=0, zorder=5))


def fio(ax, pts, cor="black", lw=2.0, ls="-", z=2):
    xs, ys = zip(*pts)
    ax.plot(xs, ys, color=cor, lw=lw, ls=ls, zorder=z, solid_capstyle="round", solid_joinstyle="round")


# ---------------------------------------------------------------- 1: pinagem
def pinagem():
    fig, ax = tela(7.6, 4.3, 15.2, 8.6)
    x0, y0, w, h = 2.1, 4.9, 11.0, 3.3
    ax.add_patch(FancyBboxPatch((x0, y0), w, h, boxstyle="round,pad=0.02,rounding_size=0.15", fc="#1d4e89", ec="#0f2f57", lw=2, zorder=2))
    ax.add_patch(Rectangle((x0 + w / 2 - 0.9, y0 + 1.5), 1.8, 1.1, fc="#111", ec="black", zorder=3))
    ax.text(x0 + w / 2, y0 + 2.05, "ADS1115", color="white", ha="center", va="center", fontsize=8.5, fontweight="bold", zorder=4)
    ax.text(x0 + w / 2, y0 + 2.95, "conversor A/D de 16 bits · I²C · 4 entradas", color="white", ha="center", va="center", fontsize=8, zorder=4)
    nomes = ["VDD", "GND", "SCL", "SDA", "ADDR", "ALRT", "A0", "A1", "A2", "A3"]
    funcoes = ["alimentação\n2,0 a 5,5 V", "terra\n(comum)", "relógio\ndo I²C", "dados\ndo I²C", "escolhe o\nendereço", "alerta\n(sem uso)",
               "entrada\n0", "entrada\n1", "entrada\n2", "entrada\n3"]
    cores = [VERM, "#333", VERDE, AZUL, CINZA, CINZA, LARANJA, LARANJA, LARANJA, LARANJA]
    xs = [x0 + 0.75 + (w - 1.5) / 9 * i for i in range(10)]
    for x, n, f, c in zip(xs, nomes, funcoes, cores):
        ax.add_patch(Rectangle((x - 0.2, y0 + 0.2), 0.4, 0.4, fc="#e8d28a", ec="#7a5c12", lw=1.2, zorder=4))
        ax.text(x, y0 + 0.95, n, color="white", ha="center", va="center", fontsize=8, fontweight="bold", zorder=5)
        fio(ax, [(x, y0 + 0.2), (x, 3.9)], cor=c, lw=1.6)
        ax.text(x, 3.75, f, ha="center", va="top", fontsize=7.2, color=c)
    # grupos
    for xa, xb, t, c in [(xs[0], xs[1], "energia", VERM), (xs[2], xs[5], "conversa com a placa", AZUL), (xs[6], xs[9], "o que se quer medir", LARANJA)]:
        fio(ax, [(xa - 0.45, 2.35), (xa - 0.45, 2.15), (xb + 0.45, 2.15), (xb + 0.45, 2.35)], cor=c, lw=1.4)
        ax.text((xa + xb) / 2, 1.75, t, ha="center", va="center", fontsize=8.5, fontweight="bold", color=c)
    ax.text(7.6, 0.75, "ADDR no GND: endereço 0x48  ·  no VDD: 0x49  ·  no SDA: 0x4A  ·  no SCL: 0x4B", ha="center", fontsize=8.2, color=CINZA)
    salvar(fig, "pinagem.png")


# ---------------------------------------------------------------- 2: blocos internos
def blocos():
    fig, ax = tela(7.6, 4.1, 15.2, 8.2)
    ax.add_patch(Rectangle((2.3, 1.0), 10.2, 6.6, fc="#f6f9fc", ec=AZUL, lw=1.4, ls="--", zorder=0))
    ax.text(7.4, 7.25, "dentro do ADS1115", ha="center", fontsize=9, color=AZUL, fontweight="bold")
    for i, n in enumerate(["A0", "A1", "A2", "A3"]):
        y = 6.2 - i * 1.0
        ax.text(0.35, y, n, ha="left", va="center", fontsize=9, fontweight="bold", color=LARANJA)
        seta(ax, (1.0, y), (2.8, y), cor=LARANJA)
    caixa(ax, 2.8, 2.7, 1.9, 4.0, "1\nchave\nseletora\n(MUX)\n\nescolhe\numa\nentrada", fs=8)
    caixa(ax, 5.3, 3.7, 2.0, 2.0, "2\namplificador\nde ganho\nprogramável\n(PGA)", cor="#fff3e0", borda=LARANJA, fs=8)
    caixa(ax, 7.9, 3.7, 2.0, 2.0, "3\nconversor\ndelta-sigma\n16 bits", cor="#e8f5e9", borda=VERDE, fs=8)
    caixa(ax, 10.5, 3.7, 1.7, 2.0, "5\ninterface\nI²C", cor="#eeeeee", borda=CINZA, fs=8)
    caixa(ax, 7.9, 1.4, 2.0, 1.3, "4\nreferência\ninterna de tensão", cor="#fdecea", borda=VERM, fs=7.8)
    seta(ax, (4.7, 4.7), (5.3, 4.7)); seta(ax, (7.3, 4.7), (7.9, 4.7)); seta(ax, (9.9, 4.7), (10.5, 4.7))
    seta(ax, (8.9, 2.7), (8.9, 3.7), cor=VERM)
    seta(ax, (12.2, 5.1), (13.4, 5.1), cor=AZUL, estilo="<|-|>"); ax.text(13.5, 5.1, "SDA", va="center", fontsize=9, color=AZUL, fontweight="bold")
    seta(ax, (13.4, 4.3), (12.2, 4.3), cor=VERDE); ax.text(13.5, 4.3, "SCL", va="center", fontsize=9, color=VERDE, fontweight="bold")
    ax.text(13.6, 3.3, "para o Uno\nou o ESP32:\nsó números", ha="center", va="top", fontsize=7.8, color=CINZA)
    ax.text(6.3, 3.35, "faixa de ±0,256 V\na ±6,144 V", ha="center", va="top", fontsize=7.5, color=LARANJA)
    ax.text(5.9, 1.95, "a tensão medida é\ncomparada com esta,\nnão com a alimentação", ha="center", va="center", fontsize=7.5, color=VERM)
    ax.text(7.6, 0.45, "tensão  →  uma entrada  →  ajuste da faixa  →  número de −32 768 a +32 767  →  enviado pelo I²C", ha="center", fontsize=8.2, color=CINZA)
    salvar(fig, "blocos.png")


# ---------------------------------------------------------------- 3: degraus
def degraus():
    fig, ax = plt.subplots(figsize=(7.6, 3.9))
    v = np.linspace(2.490, 2.510, 4000)
    def quant(v, passo): return np.floor(v / passo) * passo
    ax.plot(v, v, color=CINZA, lw=1.0, ls="--", label="tensão real")
    ax.plot(v, quant(v, 5.0 / 1023), color=VERM, lw=2.2, label="Uno, 10 bits: degrau de 4,89 mV")
    ax.plot(v, quant(v, 3.3 / 4095), color=LARANJA, lw=2.0, label="ESP32, 12 bits: degrau de 0,81 mV")
    ax.plot(v, quant(v, 6.144 / 32768), color=VERDE, lw=1.6, label="ADS1115, faixa ±6,144 V: degrau de 0,19 mV")
    ax.set_xlabel("tensão na entrada (V)"); ax.set_ylabel("tensão que o conversor informa (V)")
    ax.set_xlim(2.490, 2.510); ax.set_ylim(2.487, 2.511)
    virg = matplotlib.ticker.FuncFormatter(lambda x, _: f"{x:.3f}".replace(".", ","))
    ax.xaxis.set_major_formatter(virg); ax.yaxis.set_major_formatter(virg); ax.grid(alpha=0.3)
    ax.legend(fontsize=8, loc="upper left", framealpha=0.95)
    fig.tight_layout()
    salvar(fig, "degraus.png")


# ---------------------------------------------------------------- 4: faixas do PGA
def faixas():
    fig, ax = plt.subplots(figsize=(7.6, 3.3))
    fundos = [6.144, 4.096, 2.048, 1.024, 0.512, 0.256]
    nomes = ["GAIN_TWOTHIRDS", "GAIN_ONE", "GAIN_TWO", "GAIN_FOUR", "GAIN_EIGHT", "GAIN_SIXTEEN"]
    for i, (f, n) in enumerate(zip(fundos, nomes)):
        y = 5 - i
        ax.barh(y, f, color="#9dc3e6", ec=AZUL, height=0.62, zorder=3)
        ax.text(f + 0.08, y, f"até {f:.3f} V".replace(".", ",") + f"   degrau {f / 32768 * 1e6:.2f} µV".replace(".", ","), va="center", fontsize=8.3)
        ax.text(-0.08, y, n, va="center", ha="right", fontsize=8, family="monospace", color=CINZA)
    for x, t, c, ha in [(3.3, "limite com VDD = 3,3 V (ESP32) ", LARANJA, "right"), (5.0, " limite com VDD = 5 V (Uno)", VERM, "left")]:
        ax.axvline(x, color=c, ls="--", lw=1.4, zorder=4)
        ax.text(x, 5.75, t, color=c, fontsize=7.8, ha=ha, va="bottom")
    ax.set_xlim(0, 9.4); ax.set_ylim(-0.6, 6.3); ax.set_yticks([])
    ax.set_xlabel("tensão máxima que a faixa representa (V)")
    for s in ("top", "right", "left"): ax.spines[s].set_visible(False)
    fig.subplots_adjust(left=0.2, right=0.99, top=0.97, bottom=0.15)
    salvar(fig, "faixas.png")


# ---------------------------------------------------------------- 5: divisor da ponta de prova
def divisor():
    fig, ax = tela(7.6, 3.6, 15.2, 7.2)
    x = 5.0
    caixa(ax, 0.2, 5.3, 3.0, 1.2, "tensão a medir\n(até 18 V)", cor="#fdecea", borda=VERM, fs=8.5, negrito=True)
    fio(ax, [(3.2, 5.9), (x, 5.9), (x, 5.3)], cor=VERM, lw=2.2)
    for y0, r in ((5.3, "10 kΩ  (R1)"), (2.9, "2 kΩ  (R2)")):
        ax.add_patch(Rectangle((x - 0.22, y0 - 1.4), 0.44, 1.4, fc="white", ec="black", lw=1.6, zorder=3))
        ax.text(x - 0.4, y0 - 0.7, r, ha="right", va="center", fontsize=8.8)
    fio(ax, [(x, 3.9), (x, 2.9)]); fio(ax, [(x, 1.5), (x, 0.9)])
    fio(ax, [(x - 0.6, 0.9), (x + 0.6, 0.9)], lw=2.6); ax.text(x, 0.45, "GND (comum)", ha="center", fontsize=8.5)
    ax.add_patch(Circle((x, 3.4), 0.1, fc="black", zorder=4))
    fio(ax, [(x, 3.4), (8.0, 3.4)], cor="#8e44ad", lw=2.2)
    caixa(ax, 8.0, 2.9, 2.4, 1.0, "A2 do ADS1115", cor="#deeaf6", borda=AZUL, fs=8.5, negrito=True)
    ax.text(12.8, 5.7, "no pino chega  1/6  da tensão", ha="center", fontsize=9, fontweight="bold", color=AZUL)
    ax.text(12.8, 4.85, "V(A2) = V × R2 / (R1 + R2)\n= V × 2 / 12", ha="center", va="center", fontsize=8.8)
    ax.text(12.8, 2.3, "o sketch multiplica por 6\n\n9,00 V  →  1,500 V no pino\n12,0 V  →  2,000 V no pino\n18,0 V  →  3,000 V no pino", ha="center", va="center", fontsize=8.5, color=CINZA)
    salvar(fig, "divisor.png")


if __name__ == "__main__":
    pinagem(); blocos(); degraus(); faixas(); divisor()
