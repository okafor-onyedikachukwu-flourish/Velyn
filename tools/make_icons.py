"""Draws Velyn's app icons into assets/.

The mark is a white speech bubble holding a violet V with an orange tone mark,
on a violet-to-sunset-orange gradient. Same shape as src/components/Logo.tsx.

Run from the repo root:  python3 tools/make_icons.py
"""
from PIL import Image, ImageDraw

VIOLET, ORANGE = (124, 58, 237), (255, 122, 26)
DEEP_VIOLET = (91, 33, 182, 255)
WHITE = (255, 255, 255, 255)


def gradient(size):
    """Violet at the top left, sunset orange at the bottom right."""
    im = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(im)
    for i in range(size * 2):
        t = i / (size * 2 - 1)
        d.line([(i, 0), (0, i)], width=2, fill=tuple(round(a + (b - a) * t) for a, b in zip(VIOLET, ORANGE)) + (255,))
    return im


def stroke(d, points, colour, width):
    """A line with round ends, like the app's SVG logo."""
    d.line(points, fill=colour, width=width, joint="curve")
    for x, y in (points[0], points[-1]):
        d.ellipse([x - width / 2, y - width / 2, x + width / 2, y + width / 2], fill=colour)


def mark(size, scale=1.0, bubble=WHITE, v=DEEP_VIOLET, accent=ORANGE + (255,)):
    """The speech bubble and its V on a transparent square."""
    big = size * 4  # draw large, then shrink, for smooth edges
    im = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # A 100x100 design box, centred and scaled, same as the SVG logo.
    p = lambda x, y: (big / 2 + (x - 50) / 100 * big * scale, big / 2 + (y - 52) / 100 * big * scale)
    s = big * scale / 100

    box = [p(10, 12), p(90, 76)]
    d.rounded_rectangle([box[0][0], box[0][1], box[1][0], box[1][1]], radius=24 * s, fill=bubble)
    d.polygon([p(26, 70), p(50, 70), p(22, 95)], fill=bubble)  # the bubble's tail

    stroke(d, [p(32, 29), p(50, 62), p(68, 29)], v, round(13 * s))
    stroke(d, [p(56, 23), p(68, 11)], accent, round(9 * s))
    return im.resize((size, size), Image.LANCZOS)


def rounded(im, radius_fraction=0.24):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=im.width * radius_fraction, fill=255)
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def save_icons():
    icon = gradient(1024)
    icon.alpha_composite(mark(1024, 0.86))
    icon.convert("RGB").save("assets/icon.png")

    gradient(512).save("assets/android-icon-background.png")
    mark(512, 0.58).save("assets/android-icon-foreground.png")  # inside the adaptive-icon safe zone
    # The monochrome icon is a one-colour silhouette: just the bubble, no V.
    mark(432, 0.58, bubble=WHITE, v=(0, 0, 0, 0), accent=(0, 0, 0, 0)).save("assets/android-icon-monochrome.png")

    splash = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    tile = rounded(gradient(640))
    tile.alpha_composite(mark(640, 0.86))
    splash.alpha_composite(tile, (192, 192))
    splash.save("assets/splash-icon.png")

    fav = gradient(64)
    fav.alpha_composite(mark(64, 0.86))
    fav.save("assets/favicon.png")


if __name__ == "__main__":
    save_icons()
