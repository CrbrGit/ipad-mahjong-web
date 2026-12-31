#!/usr/bin/env python3
"""Draws the 42 faces of the tiles as SVG files, 60 by 80, into the folder given (default site/tiles).

Needs fontTools and Noto Serif CJK (SIL Open Font License); the characters end up as outlines, so the apps need no font:
  docker run --rm -v "$PWD:/w" -w /w IMAGE python3 scripts/tiles.py
"""
import math, pathlib, sys
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTCollection

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent / "site/tiles")
font = TTCollection("/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc").fonts[0]
glyphs, names = font.getGlyphSet(), font.getBestCmap()
RED, GREEN, BLUE, INK, PINK, GOLD, ORANGE = "#c8202f", "#15803d", "#1d4f9c", "#20242c", "#d6457f", "#d99a08", "#d9660f"
n = lambda v: f"{v:.2f}".rstrip("0").rstrip(".")


def text(chars, x, y, height, colour, width=None):
    """The characters as an outline of this height (and width), centred at x, y."""
    glyph = glyphs[names[ord(chars)]]
    bounds = BoundsPen(glyphs)
    glyph.draw(bounds)
    x0, y0, x1, y1 = bounds.bounds
    sy = height / (y1 - y0)
    sx = width / (x1 - x0) if width else sy
    pen = SVGPathPen(glyphs, ntos=n)
    glyph.draw(TransformPen(pen, (sx, 0, 0, -sy, x - sx * (x0 + x1) / 2, y + sy * (y0 + y1) / 2)))
    return f'<path fill="{colour}" d="{pen.getCommands()}"/>'


def circle(x, y, r, colour, more=""):
    return f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="{colour}"{more}/>'


def path(d, fill="none", stroke=None, width=0):
    line = f' stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"' if stroke else ""
    return f'<path d="{d}" fill="{fill}"{line}/>'


def wheel(x, y, r, colour):
    """A circle as on the tiles: rings around a star of dots."""
    parts = [circle(x, y, r, colour), circle(x, y, r * 0.76, "#fff"), circle(x, y, r * 0.6, colour), circle(x, y, r * 0.2, "#fff")]
    if r > 6.5:
        parts += [circle(x + math.cos(a) * r * 0.4, y + math.sin(a) * r * 0.4, r * 0.09, "#fff") for a in (math.pi * i / 4 for i in range(8))]
    return "".join(parts)


def circles(count):
    B, G, R = BLUE, GREEN, RED
    if count == 1:
        petals = "".join(circle(30 + math.cos(a) * 14.5, 40 + math.sin(a) * 14.5, 3.6, R) for a in (math.pi * i / 5 for i in range(10)))
        return circle(30, 40, 25, G) + circle(30, 40, 21.5, "#fff") + petals + circle(30, 40, 8.5, B) + circle(30, 40, 5, "#fff") + circle(30, 40, 2.6, R)
    spots = {
        2: [(30, 22, G), (30, 58, B)], 3: [(15, 16, B), (30, 40, R), (45, 64, G)],
        4: [(17, 21, B), (43, 21, G), (17, 59, G), (43, 59, B)], 5: [(15, 17, B), (45, 17, G), (30, 40, R), (15, 63, G), (45, 63, B)],
        6: [(18, 15, G), (42, 15, G), (18, 42, R), (42, 42, R), (18, 64, R), (42, 64, R)],
        7: [(13, 12, G), (30, 19, G), (47, 26, G), (18, 47, R), (42, 47, R), (18, 67, R), (42, 67, R)],
        8: [(x, y, B) for y in (13, 31, 49, 67) for x in (18, 42)],
        9: [(x, y, c) for y, c in ((15, G), (40, R), (65, B)) for x in (12, 30, 48)],
    }[count]
    r = {2: 14, 3: 11.5, 4: 11.5, 5: 11, 6: 10, 7: 8.6, 8: 8.6, 9: 8.4}[count]
    return "".join(wheel(x, y, r, c) for x, y, c in spots)


def cane(x, y, h, colour, turn=0):
    """A piece of bamboo with knots at its ends and in the middle."""
    w = 6.4
    parts = f'<rect x="{n(x - w / 2)}" y="{n(y - h / 2)}" width="{w}" height="{n(h)}" rx="2.6" fill="{colour}"/>'
    for k in (-h / 2 + 1.6, 0, h / 2 - 1.6):
        parts += f'<rect x="{n(x - w / 2 - 1.3)}" y="{n(y + k - 1.6)}" width="{n(w + 2.6)}" height="3.2" rx="1.6" fill="{colour}"/>'
    for k in (-h / 4, h / 4):
        parts += f'<rect x="{n(x - 0.8)}" y="{n(y + k - h / 9)}" width="1.6" height="{n(h / 4.5)}" rx=".8" fill="#fff"/>'
    return f'<g transform="rotate({turn} {n(x)} {n(y)})">{parts}</g>' if turn else parts


def bamboo(count):
    G, B, R = GREEN, BLUE, RED
    if count == 1:  # a bird on a branch, as is the custom
        return "".join([
            path("M6 66C20 61 40 61 55 65", stroke="#7a4a1e", width=4), path("M47 63c3-5 8-6 9-6-1 4-4 7-9 6zM12 64c-3-5-7-5-8-5 1 4 4 6 8 5z", G),
            path("M37 38C46 45 53 54 55 60 47 59 39 54 33 49z", BLUE), path("M36 42C42 49 46 56 47 62 40 59 34 54 30 48z", RED),
            path("M12 27C11 15 23 11 30 18 41 25 45 40 36 50 28 58 14 54 11 43 9 37 12 33 12 27z", G),
            path("M12 36C11 47 17 53 25 53 20 47 18 41 19 33z", "#f4d35e"), path("M24 29C35 30 41 39 38 48 30 47 24 40 24 29z", "#0b5a2a"),
            path("M29 34c3 3 5 6 6 10M27 38c2 3 4 5 6 7", stroke="#fff", width=1.2), path("M13 22L3 26l9 5z", GOLD),
            circle(18.5, 23, 3.4, "#fff"), circle(18, 23, 1.7, INK), path("M22 13c0-5 3-8 6-8-1 3-1 5-1 9zM26 14c2-4 5-5 8-4-3 2-4 4-5 6z", RED),
            path("M20 54v8M27 54v7", stroke=GOLD, width=2.2)])
    three = lambda y, h, colours: "".join(cane(x, y, h, c) for x, c in zip((13, 30, 47), colours))
    two = lambda y, h, colours: "".join(cane(x, y, h, c) for x, c in zip((19, 41), colours))
    return {
        2: lambda: cane(30, 22, 30, B) + cane(30, 58, 30, G), 3: lambda: cane(30, 21, 30, B) + two(58, 30, [G, G]),
        4: lambda: two(22, 30, [B, G]) + two(58, 30, [G, B]), 5: lambda: cane(13, 22, 30, G) + cane(47, 22, 30, B) + cane(30, 40, 30, R) + cane(13, 58, 30, B) + cane(47, 58, 30, G),
        6: lambda: three(22, 30, [G] * 3) + three(58, 30, [B] * 3), 7: lambda: cane(30, 15, 21, R) + three(40, 21, [G, B, G]) + three(65, 21, [G, B, G]),
        8: lambda: cane(10, 22, 30, G) + cane(50, 22, 30, G) + cane(23, 22, 28, B, 24) + cane(37, 22, 28, B, -24) + cane(10, 58, 30, G) + cane(50, 58, 30, G) + cane(23, 58, 28, B, -24) + cane(37, 58, 28, B, 24),
        9: lambda: three(15, 21, [R, B, G]) + three(40, 21, [R, B, G]) + three(65, 21, [R, B, G]),
    }[count]()


def number(count, colour):
    """A small figure in the corner, for those who do not read the characters."""
    return text(str(count), 53, 9.5, 11, colour)


def character(count):
    return text("一二三四五六七八九"[count - 1], 27, 23, 5 if count == 1 else 25 if count != 2 else 19, BLUE, 32) + text("萬", 30, 58, 34, RED) + number(count, BLUE)


def flower(which):
    """Plum, orchid, chrysanthemum and bamboo, each in a colour of its own."""
    colour = [PINK, "#8b45b5", GOLD, GREEN][which]
    stem = path("M31 70C28 58 31 46 30 38", stroke="#3f8f3f", width=3) + path("M29 60c-9-1-14-6-15-12 8 0 14 4 15 12zM31 54c8 0 14-5 15-11-8 0-14 3-15 11z", "#4aa24a")
    if which == 0:
        petals = "".join(circle(30 + math.sin(a) * 10.5, 28 - math.cos(a) * 10.5, 8.6, colour) for a in (2 * math.pi * i / 5 for i in range(5)))
        art = stem + petals + circle(30, 28, 5, "#ffe08a") + "".join(circle(30 + math.sin(a) * 7.5, 28 - math.cos(a) * 7.5, 1.3, "#fff") for a in (2 * math.pi * (i + .5) / 5 for i in range(5)))
    elif which == 1:
        petal = "M30 28C22 20 24 11 30 7 36 11 38 20 30 28z"
        art = stem + "".join(f'<g transform="rotate({a} 30 28)">{path(petal, colour)}</g>' for a in (0, 72, 144, 216, 288)) + path("M25 29c0 8 3 11 5 12 2-1 5-4 5-12z", "#f0c3ff") + circle(30, 28, 3.6, GOLD)
    elif which == 2:
        petal = "M30 28C27.500 20 28 12 30 9 32 12 32.500 20 30 28z"
        art = stem + "".join(f'<g transform="rotate({n(a * 22.5)} 30 28)">{path(petal, colour if a % 2 else "#f2b91d")}</g>' for a in range(16)) + circle(30, 28, 5.5, "#a85b00")
    else:
        leaf = "M0 0C7-5 15-5 21 0 15 4 7 4 0 0z"
        art = "".join(f'<g transform="translate({x} {y}) rotate({a})">{path(leaf, c)}</g>' for x, y, a, c in ((30, 30, -35, "#2f9a4c"), (30, 30, -145, GREEN), (30, 44, -20, GREEN), (30, 44, -160, "#2f9a4c"), (30, 56, -30, "#2f9a4c"), (30, 18, -60, GREEN), (30, 18, -125, "#2f9a4c")))
        art = "".join(f'<rect x="27" y="{y}" width="6" height="12.500" rx="2" fill="#5aae4a"/>' for y in (17, 30.5, 44, 57.5)) + art
    return f'<g transform="translate(4.500 12) scale(.85)">{art}</g>' + text("梅蘭菊竹"[which], 11, 12, 13, INK) + number(which + 1, colour)


def season(which):
    colour = [GREEN, RED, ORANGE, BLUE][which]
    if which == 0:  # a sprouting branch in blossom
        spots = ((21, 38), (41, 29), (35, 52))
        art = path("M17 72C22 58 32 50 33 38 34 30 38 24 46 19M31 50C25 47 22 43 21 38M30 56c5 0 8-2 10-6", stroke="#7a4a1e", width=2.8)
        for x, y in spots:
            art += "".join(circle(x + math.sin(a) * 5, y - math.cos(a) * 5, 4.2, "#f38bb0") for a in (2 * math.pi * i / 5 for i in range(5))) + circle(x, y, 2.3, "#ffe08a")
        art += path("M46 19c0-6 4-9 9-9 0 6-4 9-9 9zM21 60c-6 1-10-2-12-6 6-1 10 1 12 6z", "#4aa24a")
    elif which == 1:  # the sun
        art = "".join(f'<g transform="rotate({a * 30} 30 43)">{path("M30 17L34 27H26z", ORANGE)}</g>' for a in range(12)) + circle(30, 43, 14.5, GOLD) + circle(30, 43, 11, "#ffd23f")
    elif which == 2:  # a maple leaf
        art = path("M30 17L35 27 42 23 41 33 53 33 47 41 52 47 41 50 42 57 32 54 31 72H29L28 54 18 57 19 50 8 47 13 41 7 33 19 33 18 23 25 27z", ORANGE) + path("M30 28V60M30 50L42 38M30 50L18 38", stroke="#9c3d06", width=1.5)
    else:  # a snowflake
        arm = "M30 43V19M30 26L24 20M30 26L36 20M30 33L25 28M30 33L35 28"
        art = "".join(f'<g transform="rotate({a * 60} 30 43)">{path(arm, stroke="#3d8bd6", width=2.6)}</g>' for a in range(6))
    return f'<g transform="translate({3 if which else 1.5} {8 if which else 11}) scale({.9 if which else .86})">{art}</g>' + text("春夏秋冬"[which], 11, 12, 13, INK) + number(which + 1, colour)


faces = [circles(i) for i in range(1, 10)] + [bamboo(i) for i in range(1, 10)] + [character(i) for i in range(1, 10)]
faces += [text(c, 30, 40, 48, INK) for c in "東南西北"]
faces += [text("中", 30, 40, 54, RED), text("發", 30, 40, 50, GREEN),
          f'<rect x="10" y="12" width="40" height="56" rx="4" fill="none" stroke="{BLUE}" stroke-width="5"/><rect x="17" y="19" width="26" height="42" rx="2" fill="none" stroke="{BLUE}" stroke-width="2"/>']
faces += [flower(i) for i in range(4)] + [season(i) for i in range(4)]
out.mkdir(parents=True, exist_ok=True)
for i, face in enumerate(faces):
    (out / f"{i}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="60" height="80" viewBox="0 0 60 80">{face}</svg>\n')
print(len(faces), "faces,", sum(p.stat().st_size for p in out.glob("*.svg")) // 1024, "KB")
