"""Draws Velyn's app icons into assets/: a white V with a coral "tone mark" above it, on a teal gradient.

Run from the repo root:  python3 tools/make_icons.py
"""
from PIL import Image, ImageDraw

TOP, BOTTOM = (20, 163, 131), (11, 94, 79)  # teal gradient
CORAL = (255, 122, 69, 255)
WHITE = (255, 255, 255, 255)


def gradient(size):
    im = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(im)
    for y in range(size):
        t = y / (size - 1)
        d.line([(0, y), (size, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM)) + (255,))
    return im


def round_line(d, pts, colour, width):
    d.line(pts, fill=colour, width=width, joint="curve")
    for x, y in (pts[0], pts[-1]):
        d.ellipse([x - width / 2, y - width / 2, x + width / 2, y + width / 2], fill=colour)


def mark(size, scale=1.0, colour=WHITE, accent=True):
    """The V and its accent on a transparent square. scale < 1 shrinks it into the middle."""
    big = size * 4  # draw large, then shrink, for smooth edges
    im = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c, s = big / 2, big * scale
    # Same shape as src/components/Logo.tsx (a 100x100 box), centred.
    p = lambda x, y: (c + (x - 50) / 100 * s, c + (y - 50) / 100 * s)
    round_line(d, [p(28, 38), p(50, 76), p(72, 38)], colour, round(0.11 * s))
    if accent:
        round_line(d, [p(54, 27), p(66, 15)], CORAL if colour == WHITE else colour, round(0.08 * s))
    return im.resize((size, size), Image.LANCZOS)


def save_icons():
    icon = gradient(1024)
    icon.alpha_composite(mark(1024, 0.95))
    icon.convert("RGB").save("assets/icon.png")

    gradient(512).save("assets/android-icon-background.png")
    mark(512, 0.62).save("assets/android-icon-foreground.png")  # inside the adaptive-icon safe zone
    mark(432, 0.62, accent=True, colour=WHITE).save("assets/android-icon-monochrome.png")

    splash = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    tile = gradient(640)
    rounded = Image.new("L", (640, 640), 0)
    ImageDraw.Draw(rounded).rounded_rectangle([0, 0, 639, 639], radius=166, fill=255)
    tile.putalpha(rounded)
    tile.alpha_composite(mark(640, 0.95))
    splash.alpha_composite(tile, (192, 192))
    splash.save("assets/splash-icon.png")

    fav = gradient(48)
    fav.alpha_composite(mark(48, 0.95))
    fav.save("assets/favicon.png")


if __name__ == "__main__":
    save_icons()
