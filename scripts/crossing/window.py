"""The window: the Immaculate Heart of Mary.
A red heart ringed with white roses, flames above, the sword of Simeon's
prophecy through it, gold rays on blue, and two lilies at the foot."""
import math, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops

W, H = 1500, 2020
S = 2                       # drawn at double size, then reduced
LEAD = '#070304'
CX, CY = 750, 1060          # middle of the heart
rnd = random.Random(7)


def draw_window():
    im = Image.new('RGB', (W * S, H * S), '#1d30b7')
    d = ImageDraw.Draw(im)
    sc = lambda pts: [(x * S, y * S) for x, y in pts]

    def shade(c, amount=.09):
        k = 1 + rnd.uniform(-amount, amount)
        return tuple(max(0, min(255, int(int(c[i:i + 2], 16) * k))) for i in (1, 3, 5))

    def line(pts, w=9):
        d.line(sc(pts), fill=LEAD, width=int(w * S), joint='curve')
        for x, y in (pts[0], pts[-1]):
            r = w / 2
            d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=LEAD)

    def piece(pts, c, w=9):
        d.polygon(sc(pts), fill=shade(c))
        line(pts + [pts[0], pts[1]], w)

    def bez(*p, n=24):
        out = []
        for i in range(n + 1):
            q, t = list(p), i / n
            while len(q) > 1:
                q = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(q, q[1:])]
            out.append(q[0])
        return out

    def at(r, a):
        return CX + r * math.cos(a), CY - 90 + r * math.sin(a) * 1.18

    # blue ground, deep behind the heart and paler towards the edge
    rings = [0, 400, 560, 730, 920, 1500]
    blues = [['#16259a'], ['#1d30b7', '#2338c0'], ['#2f55d2', '#2744cf'], ['#5a8dee', '#4d7fe6'], ['#9fd5f6', '#86c4f4']]
    n = 32
    for i, cols in enumerate(blues):
        for k in range(n):
            a0, a1 = 2 * math.pi * (k - .5) / n, 2 * math.pi * (k + .5) / n
            arc = lambda r: [at(r, a0 + (a1 - a0) * t / 5) for t in range(6)]
            piece(arc(rings[i]) + arc(rings[i + 1])[::-1], cols[k % len(cols)], 6)
    # gold rays, long and short in turn
    for k in range(n // 2):
        a, long = 2 * math.pi * (k + .5) / (n // 2), k % 2 == 0
        r1 = 900 if long else 690
        w0 = .085 if long else .06
        mid = 560
        q = lambda r, s: at(r, a + s * w0 * (1 - .62 * (r - 300) / (r1 - 300)))
        piece([q(300, -1), q(mid, -1), q(mid, 1), q(300, 1)], '#f5b22e' if long else '#f58a1f', 8)
        piece([q(mid, -1), at(r1, a), q(mid, 1)], '#ffd777' if long else '#f5a52a', 8)

    # border that follows the arch
    hs, hh = W / 2, 3.0 / 6.8 * H
    def edge(o):
        s, h = hs - o, hh - o * 1.05
        R = (h * h + s * s) / (2 * s)
        up = [(CX + u, hh - math.sqrt(max(0, R * R - (abs(u) + R - s) ** 2)))
              for u in [-s * math.cos(math.pi * i / 40) for i in range(41)]]
        side = [y for y in [hh + (H - o - hh) * i / 12 for i in range(13)]]
        return [(CX - s, y) for y in side[::-1]] + up[1:-1] + [(CX + s, y) for y in side]
    a, b, c = edge(-6), edge(62), edge(104)
    for k in range(0, len(a) - 1, 3):
        e = min(k + 3, len(a) - 1)
        piece(a[k:e + 1] + b[k:e + 1][::-1], ['#c4180c', '#e2260b'][k // 3 % 2], 8)
        piece(b[k:e + 1] + c[k:e + 1][::-1], ['#eaf1e8', '#ffe6a0'][k // 3 % 2], 7)

    # lilies at the foot
    for m in (-1, 1):
        f = lambda pts: [(CX + m * (x + 25), y + 55) for x, y in pts]
        piece(f(bez((300, 2010), (400, 1860), (470, 1790), (492, 1690)) + bez((516, 1690), (500, 1800), (430, 1880), (350, 2010))), '#2f7d4a', 8)
        piece(f(bez((420, 1880), (560, 1850), (620, 1900), (640, 2000)) + bez((640, 2000), (560, 1960), (470, 1950), (420, 1880))), '#3f9a58', 8)
        piece(f(bez((390, 1890), (300, 1810), (250, 1840), (190, 1930)) + bez((190, 1930), (270, 1920), (340, 1940), (390, 1890))), '#2f7d4a', 8)
        piece(f(bez((500, 1720), (400, 1690), (400, 1560), (330, 1500)) + bez((330, 1500), (450, 1490), (510, 1590), (500, 1720))), '#eaf1e8', 9)
        piece(f(bez((500, 1720), (610, 1690), (590, 1570), (635, 1490)) + bez((635, 1490), (530, 1500), (480, 1600), (500, 1720))), '#d7e8f2', 9)
        piece(f(bez((500, 1725), (420, 1620), (440, 1510), (488, 1420)) + bez((488, 1420), (560, 1510), (565, 1620), (500, 1725))), '#ffffff', 9)
        piece(f(bez((500, 1700), (486, 1640), (486, 1600), (494, 1570)) + bez((494, 1570), (512, 1600), (512, 1640), (500, 1700))), '#f5b22e', 6)

    # flames, back to front
    def flame(x, base, tip, w, lean, col):
        ty = base - tip
        piece(bez((x - w, base), (x - w * 1.5, base - tip * .45), (x + lean - w * .1, base - tip * .5), (x + lean, ty)) +
              bez((x + lean, ty), (x + lean + w * .5, base - tip * .55), (x + w * 1.6, base - tip * .4), (x + w, base)), col, 10)
    for x, t, w, l, c1 in ((-150, 400, 70, -70, '#c4180c'), (150, 400, 70, 70, '#c4180c'), (-85, 540, 78, -45, '#e2260b'),
                           (85, 540, 78, 45, '#e2260b'), (0, 650, 100, 0, '#f05a14'), (-52, 400, 48, -28, '#f58a1f'),
                           (52, 400, 48, 28, '#f58a1f'), (0, 470, 58, 0, '#ffc93c'), (0, 320, 34, 0, '#fff1c4')):
        flame(CX + x, CY - 170, t, w, l, c1)

    # sword, behind the heart: hilt upper right, point lower left
    ang = math.radians(135)
    ux, uy = math.cos(ang), math.sin(ang)
    sw = lambda t, o: (CX + 10 + ux * t - uy * o, CY + 10 + uy * t + ux * o)
    piece([sw(-560, 0), sw(-560, 38), sw(430, 38), sw(560, 0)], '#ffffff', 9)
    piece([sw(-560, 0), sw(-560, -38), sw(430, -38), sw(560, 0)], '#c4dcec', 9)
    piece([sw(-690, -22), sw(-690, 22), sw(-570, 22), sw(-570, -22)], '#75160e', 9)
    piece([sw(-582, -128), sw(-582, 128), sw(-534, 128), sw(-534, -128)], '#ffc93c', 11)
    piece([sw(-712 + 42 * math.cos(t * math.pi / 10), 42 * math.sin(t * math.pi / 10)) for t in range(20)], '#ffd777', 9)

    # heart, in facets: lit from the upper left
    top, foot = (CX, CY - 205), (CX, CY + 440)
    R_ = bez(top, (CX + 70, CY - 370), (CX + 400, CY - 370), (CX + 385, CY - 80), n=20) + \
         bez((CX + 385, CY - 80), (CX + 370, CY + 130), (CX + 110, CY + 270), foot, n=20)[1:]
    L_ = [(2 * CX - x, y) for x, y in R_]
    heart = Image.new('L', im.size, 0)
    ImageDraw.Draw(heart).polygon(sc(R_ + L_[::-1]), fill=255)
    hx, hy = CX, CY + 20
    for side, cols in ((L_, ['#f0402a', '#ee3418', '#e2260b', '#cf1d0c', '#b5150c']),
                       (R_, ['#e2260b', '#d3200c', '#bd170c', '#a51210', '#8a0f10'])):
        cut = [0, 9, 17, 24, 31, len(side) - 1]
        for k in range(5):
            piece([(hx, hy)] + side[cut[k]:cut[k + 1] + 1], cols[k], 8)
    line(R_, 17)
    line(L_, 17)

    # garland of roses round the heart
    band = lambda x: CY + 10 + 78 * (1 - (x / 400) ** 2)
    for x in range(-330, 331, 110):
        for s in (-1, 1):
            y = band(x)
            piece(bez((CX + x - 52, y), (CX + x - 20, y + s * 130), (CX + x + 40, y + s * 118), n=8) +
                  bez((CX + x + 40, y + s * 118), (CX + x + 60, y + s * 60), (CX + x + 40, y), n=8), ['#2f7d4a', '#4fae62'][(x // 110) % 2], 7)
    for x in (-345, 345, -207, 207, -69, 69):
        px, py, r = CX + x, band(x), 80
        p = lambda q, a: (px + q * math.cos(a), py + q * math.sin(a))
        o = x * .01
        for k in range(5):
            a = o + 2 * math.pi * k / 5
            piece([p(20, a)] + [p(r * (.9 + .12 * math.sin(math.pi * t / 8)), a + 2 * math.pi / 5 * t / 8) for t in range(9)] +
                  [p(20, a + 2 * math.pi / 5)], ['#ffffff', '#fbe9e4', '#f4f3ea'][k % 3], 7)
        piece([p(36, o + .5 + 2 * math.pi * t / 16) for t in range(16)], '#f7c9c4', 7)
        line([p(24 * t / 14, o + t * .5) for t in range(15)], 5)

    # iron bars that hold the panels
    for y in range(140, H, 235):
        d.line([0, y * S, W * S, y * S], fill=LEAD, width=5 * S)

    # uneven thickness of hand-made glass
    n1 = Image.effect_noise((60, 26), 60).resize(im.size, Image.BICUBIC)
    n2 = Image.effect_noise((300, 404), 38).resize(im.size, Image.BICUBIC)
    v = Image.blend(n1, n2, .4).point(lambda p: max(0, min(255, int(232 + (p - 128) * .5))))
    return ImageChops.multiply(im, v.convert('RGB')).resize((W, H), Image.LANCZOS)


if __name__ == '__main__':
    draw_window().save('out/window-preview.png')
