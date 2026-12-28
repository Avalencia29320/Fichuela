"""Genera los dibujos de cabecera en public/dibujos y, solo con línea, en public/dibujos/negro. Uso: python3 herramientas/dibujos.py"""
import math
import pathlib
import re
from piezas import *

W, H = 744, 206
CIELO = '#eaf6f5'

def sol(x=700, y=34): return c(x, y, 20, GOLD) + ''.join(g(x, y, 1, p('M26 0 h8', w=2.6), a) for a in range(0, 360, 45))
def nube(x, y, s): return g(x, y, s, p('M0 0 Q-14 0 -12 -11 Q-9 -21 2 -17 Q8 -30 22 -23 Q36 -28 38 -14 Q50 -12 46 0Z', '#fff'))
def suelo(color, y=172): return p(f'M-6 {y+8} Q150 {y-12} 330 {y+4} T{W+6} {y-2} V{H+6} H-6Z', color)
def hierba(x, y): return p(f'M{x-6} {y} l-3 -8 M{x} {y} v-11 M{x+6} {y} l3 -8', w=2)
def ojos(d=7, y=-3): return dot(-d, y) + dot(d, y)

def estrella(x, y, r, f=GOLD):
    pts = ' '.join(('M' if i == 0 else 'L') + f'{x+(r if i%2==0 else r*.45)*math.cos(math.radians(-90+36*i)):.1f} {y+(r if i%2==0 else r*.45)*math.sin(math.radians(-90+36*i)):.1f}' for i in range(10))
    return p(pts + 'Z', f, 2)

def nino(piel, ropa, pelo, melena=False, mochila=None):
    o = p('M-26 -66 Q-34 -40 -25 -26 H25 Q34 -40 26 -66Z', mochila) if mochila else ''
    for s in (-1, 1):
        o += limb(f'M{s*8} -28 V-8', TEAL if ropa != TEAL else SAND, 10)
        o += p(f'M{s*8-8} 0 V-7 Q{s*8} -12 {s*8+8} -7 V0Z', WOOD2)
        o += limb(f'M{s*15} -60 Q{s*27} -48 {s*22} -36', ropa) + c(s*22, -33, 5, piel)
    o += p('M-17 -66 Q0 -72 17 -66 L20 -26 H-20Z', ropa)
    if mochila: o += p('M-10 -68 V-44 M10 -68 V-44', w=4)
    if melena: o += p('M-24 -88 Q-32 -58 -20 -56 L20 -56 Q32 -58 24 -88Z', pelo)
    o += c(0, -88, 21, piel)
    o += p('M-22 -86 Q-24 -114 0 -114 Q24 -114 22 -86 Q14 -100 0 -99 Q-10 -98 -22 -86Z', pelo)
    return o + g(0, -88, 1, ojos(7, 1) + p('M-7 8 Q0 16 7 8', w=2.2) + dot(-13, 8, 3, CORAL) + dot(13, 8, 3, CORAL))

def animal(col, orejas, hocico, patas='#fff'):
    """Animal sentado, de frente."""
    o = p('M20 -14 Q46 -14 40 -40 Q38 -50 32 -44 Q34 -24 16 -24Z', col)
    o += p('M-24 0 Q-30 -46 0 -52 Q30 -46 24 0Z', col) + p('M-11 0 Q-14 -32 0 -34 Q14 -32 11 0Z', patas)
    o += p('M-22 0 Q-22 -11 -12 -11 Q-4 -11 -4 0Z', col) + p('M22 0 Q22 -11 12 -11 Q4 -11 4 0Z', col)
    return o + g(0, -64, 1, orejas + c(0, 0, 23, col) + hocico)

def gato():
    ore = p('M-22 -6 L-22 -32 L-6 -21Z', CORAL) + p('M22 -6 L22 -32 L6 -21Z', CORAL)
    return animal(CORAL, ore, ojos(9, -3) + p('M-3 4 H3 L0 8Z', K) + p('M0 8 Q-3 13 -8 11 M0 8 Q3 13 8 11 M-14 5 l-14 -3 M-14 9 l-13 3 M14 5 l14 -3 M14 9 l13 3', w=2))
def perro():
    ore = p('M-17 -16 Q-38 -20 -34 8 Q-24 16 -18 2Z', WOOD2) + p('M17 -16 Q38 -20 34 8 Q24 16 18 2Z', WOOD2)
    return animal(SAND, '', p('M-4 -22 Q-24 -22 -20 0 Q-8 2 -4 -22Z', WOOD) + ojos(9, -4) + p('M-9 9 Q0 -2 9 9 Q0 20 -9 9Z', '#fff') + p('M-5 3 H5 L0 8Z', K) + ore)
def zorro():
    ore = p('M-21 -8 L-24 -36 L-5 -22Z', CORAL) + p('M21 -8 L24 -36 L5 -22Z', CORAL)
    return animal(CORAL, ore, p('M-22 4 Q-10 -2 0 6 Q10 -2 22 4 Q14 23 0 23 Q-14 23 -22 4Z', '#fff') + ojos(9, -4) + p('M-4 7 H4 L0 12Z', K) + p('M-5 16 Q0 19 5 16', w=2))
def oveja():
    o = ''.join(limb(f'M{x} -16 V-3', K, 5) for x in (-20, -8, 14, 26))
    o += ''.join(c(x, y, 15, '#fff') for x, y in ((-26, -30), (-14, -44), (6, -48), (24, -42), (32, -28), (18, -18), (-4, -16), (-20, -18)))
    o += f'<ellipse cx="3" cy="-31" rx="30" ry="17" fill="#fff"/>'
    return o + g(-34, -46, .8, p('M-14 -6 L-30 -2 L-15 6Z', WOOD) + p('M14 -6 L30 -2 L15 6Z', WOOD) + p('M-15 -14 Q0 -24 15 -14 Q16 20 0 22 Q-16 20 -15 -14Z', SAND) + c(0, -16, 9, '#fff') + ojos(6, 0) + p('M-4 12 Q0 15 4 12', w=2))
def buho():
    return (p('M-22 -12 Q-26 -52 0 -54 Q26 -52 22 -12 Q14 0 0 0 Q-14 0 -22 -12Z', WOOD) + p('M-20 -46 L-22 -60 L-8 -52 M20 -46 L22 -60 L8 -52', WOOD)
        + p('M-12 -8 Q-14 -28 0 -28 Q14 -28 12 -8 Q0 0 -12 -8Z', SAND) + c(-9, -38, 9, '#fff') + c(9, -38, 9, '#fff') + dot(-8, -38, 3.4) + dot(8, -38, 3.4) + p('M-4 -32 H4 L0 -25Z', GOLD))

def arbol(col=GREEN, s=1): return g(0, 0, s, p('M-7 0 L-5 -44 H5 L7 0Z', WOOD2) + p('M-34 -52 Q-44 -78 -20 -86 Q-14 -112 8 -106 Q36 -108 34 -80 Q48 -60 28 -48 Q0 -34 -34 -52Z', col) + p('M-12 -70 q6 6 12 0 M8 -84 q6 6 12 0', w=2))
def pino(s=1): return g(0, 0, s, p('M-6 0 V-20 H6 V0Z', WOOD2) + p('M-34 -18 L0 -62 L34 -18Z', TEAL) + p('M-28 -44 L0 -84 L28 -44Z', TEAL) + p('M-20 -70 L0 -104 L20 -70Z', TEAL))
def seta(col=CORAL): return p('M-7 0 Q-5 -14 -7 -22 H7 Q5 -14 7 0Z', '#fff') + p('M-22 -20 Q-20 -44 0 -44 Q20 -44 22 -20 Q0 -14 -22 -20Z', col) + dot(-9, -30, 3.4, '#fff') + dot(5, -36, 3.4, '#fff') + dot(12, -26, 3, '#fff')

def cohete():
    return (p('M-10 34 Q-14 56 0 66 Q14 56 10 34Z', GOLD) + p('M-5 34 Q-6 46 0 52 Q6 46 5 34Z', CORAL) + p('M-20 8 L-38 34 L-18 32Z', CORAL) + p('M20 8 L38 34 L18 32Z', CORAL)
        + p('M0 -66 Q26 -34 20 34 H-20 Q-26 -34 0 -66Z', '#fff') + p('M0 -66 Q14 -50 18.5 -30 H-18.5 Q-14 -50 0 -66Z', CORAL) + c(0, -8, 11, TEAL) + p('M-20 22 H20'))
def planeta(r, f, anillo=False):
    o = c(0, 0, r, f) + p(f'M{-r*.5} {-r*.3} q{r*.3} {r*.2} {r*.6} 0 M{-r*.1} {r*.4} q{r*.3} {r*.2} {r*.5} 0', w=2)
    return o + (p(f'M{-r*.95} {r*.1} Q{-r*2} {r*.75} 0 {r*.45} Q{r*2} {-r*.1} {r*.98} {-r*.2}', w=4) if anillo else '')
def astronauta():
    o = p('M-24 -66 H24 V-28 H-24Z', '#c9cfd6')
    for s in (-1, 1): o += limb(f'M{s*9} -28 V-8', '#fff', 13) + p(f'M{s*9-10} 0 V-9 H{s*9+10} V0Z', CORAL)
    o += limb('M-15 -58 Q-32 -50 -28 -36', '#fff', 11) + limb('M15 -58 Q34 -62 36 -82', '#fff', 11) + c(-28, -33, 6, CORAL) + c(36, -87, 6, CORAL)
    o += p('M-19 -66 H19 L21 -24 H-21Z', '#fff') + p('M-9 -50 H9 V-38 H-9Z', TEAL, 2)
    return o + c(0, -86, 27, '#fff') + g(0, -86, 1, p('M-19 -4 Q-18 -19 0 -19 Q18 -19 19 -4 Q19 16 0 17 Q-19 16 -19 -4Z', '#f6d3b3') + ojos(7, -1) + p('M-6 6 Q0 13 6 6', w=2.2) + dot(-13, 6, 2.8, CORAL) + dot(13, 6, 2.8, CORAL))

def cole():
    o = p('M-92 0 V-62 H92 V0Z', SAND) + p('M-98 -62 L-84 -84 H84 L98 -62Z', CORAL) + p('M-30 0 V-92 L0 -114 L30 -92 V0Z', '#fff') + p('M-36 -88 L0 -116 L36 -88', w=5)
    o += c(0, -80, 11, GOLD) + p('M0 -80 V-87 M0 -80 H5', w=2) + p('M-13 0 V-32 Q0 -46 13 -32 V0Z', WOOD) + p('M0 0 V-38') + dot(-5, -16, 2) + dot(5, -16, 2)
    for x in (-78, -54, 40, 64): o += p(f'M{x} -22 V-46 H{x+15} V-22Z', TEAL) + p(f'M{x+7.5} -22 V-46', w=1.8)
    return o + p('M0 -114 V-138') + p('M0 -138 L22 -131 L0 -124Z', TEAL)
def lapiz(): return p('M-8 0 H8 V-62 H-8Z', GOLD) + p('M-8 -62 L0 -80 L8 -62Z', SAND) + p('M-3 -73 L0 -80 L3 -73Z', K) + p('M0 0 V-62', w=1.8) + p('M-8 0 H8 V9 H-8Z', CORAL)
def libros(): return p('M-30 0 H30 V-12 H-30Z', TEAL) + p('M-26 -12 H26 V-24 H-26Z', CORAL) + p('M-28 -24 H22 V-35 H-28Z', GOLD) + p('M-18 0 V-12 M-14 -12 V-24 M-18 -24 V-35', w=2)

def montana(s=1):
    return g(0, 0, s, p('M-78 0 L-6 -112 Q0 -120 6 -112 L78 0Z', '#b9c4d6') + p('M-29 -76 L-6 -112 Q0 -120 6 -112 L29 -76 L16 -84 L6 -70 L-6 -82 L-16 -70Z', '#fff'))
def pato():
    o = p('M-36 -24 Q-36 6 0 6 Q38 6 36 -20 L34 -36 H10 Q14 -22 4 -20 Q-14 -24 -22 -16 Q-30 -16 -36 -24Z', '#fff') + p('M-14 -10 Q-2 -18 12 -8 Q4 4 -10 0Z', SAND)
    return o + p('M36 -40 L54 -36 L36 -31Z', GOLD) + c(24, -36, 16, '#fff') + dot(29, -39, 3)
def junco(x, y): return p(f'M{x} {y} V{y-44} M{x+11} {y} V{y-34} M{x-9} {y} Q{x-10} {y-16} {x-18} {y-24}', '#fff0', 2.6) + p(f'M{x-4} {y-40} V{y-58} H{x+4} V{y-40}Z', WOOD) + p(f'M{x+7} {y-30} V{y-46} H{x+15} V{y-30}Z', WOOD)

def cangrejo():
    o = ''.join(p(f'M{s*20} -14 Q{s*36} -14 {s*38} 0 M{s*18} -9 Q{s*28} -8 {s*28} 0') for s in (-1, 1))
    for s in (-1, 1): o += p(f'M{s*20} -22 Q{s*36} -24 {s*36} -38', w=4) + p(f'M{s*36} -36 Q{s*20} -46 {s*30} -62 L{s*36} -50 L{s*46} -60 Q{s*52} -42 {s*36} -36Z', CORAL)
    o += p('M-9 -30 V-42 M9 -30 V-42') + c(-9, -45, 6, '#fff') + c(9, -45, 6, '#fff') + dot(-8, -45) + dot(8, -45)
    return o + p('M-27 -18 Q-26 -36 0 -36 Q26 -36 27 -18 Q22 -3 0 -3 Q-22 -3 -27 -18Z', CORAL) + p('M-8 -18 Q0 -10 8 -18', w=2.2)
def sombrilla():
    return (p('M-3 0 V-92 H3 V0Z', WOOD2) + p('M-66 -78 Q-58 -134 0 -136 Q58 -134 66 -78 Q55 -88 44 -78 Q33 -88 22 -78 Q11 -88 0 -78 Q-11 -88 -22 -78 Q-33 -88 -44 -78 Q-55 -88 -66 -78Z', CORAL)
        + p('M-22 -78 Q-20 -122 0 -136 Q20 -122 22 -78 Q11 -88 0 -78 Q-11 -88 -22 -78Z', '#fff') + p('M0 -136 V-144', w=4))
def cubo(): return p('M-17 -30 Q0 -58 17 -30') + p('M-20 -30 H20 L14 0 H-14Z', GOLD) + p('M-18 -20 H18', w=2)
def velero(): return p('M0 -8 V-60') + p('M4 -58 Q30 -38 32 -14 H4Z', '#fff') + p('M-4 -48 Q-22 -30 -24 -14 H-4Z', GOLD) + p('M-34 -8 H38 Q30 8 18 8 H-18 Q-30 8 -34 -8Z', WOOD)

capitan = pirate(24, 34, 36, '#e0a982', CORAL, 'cap', hair=WOOD2, arm='tele')
barco = g(570, 148, 1.12, g(-48, 2, .95, capitan) + ship() + g(86, -32, .62, parrot(), 0, -1))

ESCENAS = {
    'piratas': (CIELO, sol() + nube(385, 52, .9) + wave(W, 168, 7, 62, '#c9ebe7', 60, 10) + barco + wave(W, 186, 8, 74, TEAL, 60)),
    'animales': (CIELO, sol() + nube(410, 50, .9) + nube(560, 40, .7) + suelo(GREEN) + g(436, 178, 1.05, gato()) + g(536, 186, 1.2, perro()) + g(652, 180, 1.2, oveja())
        + g(600, 72, .8, bee()) + g(488, 56, .7, flyer(GOLD)) + hierba(380, 188) + hierba(486, 196) + hierba(588, 196) + hierba(716, 192)),
    'espacio': ('#e9ecf8', ''.join(estrella(x, y, r) for x, y, r in ((470, 26, 6), (560, 44, 9), (722, 96, 7), (412, 126, 6), (618, 120, 6), (300, 170, 5))) + p('M-6 196 Q190 170 420 182 T750 172 V212 H-6Z', '#c9cfd6')
        + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.36}" fill="#e9ecf8" stroke="{K}" stroke-width="2"/>' for x, y, r in ((390, 194, 16), (612, 192, 20), (520, 198, 10))) + g(676, 46, 1, planeta(26, SAND, True)) + g(428, 78, 1, planeta(14, TEAL)) + g(676, 150, .9, cohete(), 14) + g(520, 184, 1.12, astronauta())),
    'bosque': (CIELO, sol(712, 32) + nube(396, 46, .7) + g(424, 178, 1.05, pino()) + g(684, 180, 1.1, pino()) + suelo('#cfe6bb') + g(486, 182, 1.32, arbol()) + g(626, 178, 1.2, arbol('#8fc27a')) + g(558, 188, 1.12, zorro())
        + g(656, 192, .95, buho()) + g(430, 192, .9, seta()) + g(714, 194, .8, seta(GOLD)) + hierba(388, 190) + hierba(604, 198)),
    'agua': (CIELO, sol() + nube(392, 50, .7) + g(596, 134, .82, montana()) + g(508, 136, 1, montana()) + p(f'M-6 186 Q150 172 320 170 Q430 128 520 126 T{W+6} 128 V{H+6} H-6Z', '#cfe6bb')
        + p(f'M514 125 Q548 136 522 144 Q478 152 520 162 Q560 170 420 {H+6} H{W+6} V158 Q640 160 596 152 Q560 146 572 137 Q574 128 530 125Z', TEAL) + p('M624 170 q8 -6 16 0 t16 0 M618 194 q9 -6 18 0 t18 0 M534 150 q7 -4 14 0', '#fff0', 2.2)
        + g(452, 164, .8, arbol()) + g(690, 146, .72, arbol('#8fc27a')) + g(716, 150, .6, pino()) + g(562, 185, .68, pato()) + g(694, 178, .8, fish(CORAL)) + junco(424, 202) + hierba(388, 184)),
    'mar': (CIELO, sol(712, 32) + nube(540, 40, .7) + g(474, 138, .8, velero()) + wave(W, 144, 5, 62, '#c9ebe7', 70, 10) + g(404, 124, .85, fish(CORAL), -24) + wave(W, 164, 7, 74, TEAL, 60)
        + p(f'M330 {H+6} Q420 164 540 170 T{W+6} 158 V{H+6}Z', SAND) + g(650, 182, .92, sombrilla()) + g(550, 187, .8, cangrejo()) + g(704, 185, .82, cubo()) + estrella(610, 179, 9, CORAL)),
    'colegio': (CIELO, sol() + nube(398, 52, .8) + suelo('#cfe6bb') + g(540, 178, 1.12, cole()) + g(690, 180, .95, arbol()) + g(428, 192, .92, nino('#e0a982', CORAL, WOOD2, True, GOLD)) + g(646, 194, .92, nino('#b87a52', TEAL, K, False, CORAL)) + g(366, 190, .8, libros()) + g(710, 192, .7, lapiz(), 8)),
}

destino = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'dibujos'
(destino / 'negro').mkdir(parents=True, exist_ok=True)
for nombre, (fondo, cuerpo) in ESCENAS.items():
    dibujo = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><rect width="{W}" height="{H}" fill="{fondo}"/>{cuerpo}</svg>')
    (destino / f'{nombre}.svg').write_text(dibujo)
    # Para fotocopiar y colorear: todo lo que no es línea pasa a blanco.
    (destino / 'negro' / f'{nombre}.svg').write_text(re.sub(r'#[0-9a-f]{6}\b', lambda color: '#000' if color[0] == K else '#fff', dibujo))
