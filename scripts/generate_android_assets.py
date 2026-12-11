"""Generate the Android launcher icons and splash images from the flat brand mark.

The mark matches public/favicon.svg (56-unit viewBox): a teal rounded square
with a white open loop closing on a tick. Everything is drawn with Pillow at
4x and scaled down, so no browser is needed.

Run from the project root:  python scripts/generate_android_assets.py
"""
import glob
import math
import os

from PIL import Image, ImageDraw

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES_DIR = os.path.join(BASE_DIR, "android", "app", "src", "main", "res")

TEAL = (0x21, 0x75, 0x6B, 255)
WHITE = (255, 255, 255, 255)
PAPER = (0xF7, 0xF6, 0xF2, 255)
SS = 4  # supersampling factor

# Mark geometry in the 56-unit viewBox
LOOP_CENTER = (28.0, 28.0)
LOOP_RADIUS = 16.0
LOOP_START_DEG = 0.0     # (44, 28)
LOOP_END_DEG = 320.0     # (40.26, 17.72), the gap sits at the upper right
TICK = [(21.0, 28.5), (26.0, 33.5), (36.0, 23.0)]
STROKE = 4.0


def _dot(draw, x, y, r, fill):
    draw.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def draw_glyph(draw, ox, oy, scale, color=WHITE):
    """Draw the loop and tick with round caps. (ox, oy) is where viewBox 0,0 lands."""
    w = STROKE * scale
    cx, cy = ox + LOOP_CENTER[0] * scale, oy + LOOP_CENTER[1] * scale
    r = LOOP_RADIUS * scale
    # Drawn as a filled band (outer edge out, inner edge back): Pillow's thick arcs
    # drift from their end angles and thick polylines come out jagged
    steps = 360
    angles = [math.radians(LOOP_START_DEG + (LOOP_END_DEG - LOOP_START_DEG) * i / steps) for i in range(steps + 1)]
    outer = [(cx + (r + w / 2) * math.cos(a), cy + (r + w / 2) * math.sin(a)) for a in angles]
    inner = [(cx + (r - w / 2) * math.cos(a), cy + (r - w / 2) * math.sin(a)) for a in reversed(angles)]
    draw.polygon(outer + inner, fill=color)
    for deg in (LOOP_START_DEG, LOOP_END_DEG):
        a = math.radians(deg)
        _dot(draw, cx + r * math.cos(a), cy + r * math.sin(a), w / 2, color)
    pts = [(ox + x * scale, oy + y * scale) for x, y in TICK]
    draw.line(pts, fill=color, width=round(w), joint="curve")
    for x, y in pts:
        _dot(draw, x, y, w / 2, color)


def mark(size, shape="square", transparent_pad=0.0):
    """The full mark (teal tile + white glyph) at `size` px, optionally padded on transparency."""
    big = size * SS
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pad = big * transparent_pad
    tile = big - 2 * pad
    scale = tile / 56.0
    if shape == "circle":
        d.ellipse((pad, pad, pad + tile, pad + tile), fill=TEAL)
    else:
        d.rounded_rectangle((pad, pad, pad + tile, pad + tile), radius=16 * scale, fill=TEAL)
    draw_glyph(d, pad, pad, scale)
    return img.resize((size, size), Image.Resampling.LANCZOS)


def adaptive_foreground(size):
    """White glyph only, sized to sit well inside the 66dp safe zone of a 108dp canvas."""
    big = size * SS
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # The glyph spans about 36 units (loop plus stroke); make that ~46% of the canvas
    scale = (big * 0.46) / 36.0
    ox = big / 2 - 28 * scale
    oy = big / 2 - 28 * scale
    draw_glyph(d, ox, oy, scale)
    return img.resize((size, size), Image.Resampling.LANCZOS)


def splash(width, height):
    """Legacy (pre-Android 12) splash: the mark centred on warm paper."""
    img = Image.new("RGBA", (width, height), PAPER)
    m = round(min(width, height) * 0.22)
    tile = mark(m)
    img.alpha_composite(tile, ((width - m) // 2, (height - m) // 2))
    return img.convert("RGB")


def main():
    for folder, (icon_sz, fg_sz) in {
        "mipmap-mdpi": (48, 108),
        "mipmap-hdpi": (72, 162),
        "mipmap-xhdpi": (96, 216),
        "mipmap-xxhdpi": (144, 324),
        "mipmap-xxxhdpi": (192, 432),
    }.items():
        out = os.path.join(RES_DIR, folder)
        os.makedirs(out, exist_ok=True)
        mark(icon_sz, transparent_pad=0.04).save(os.path.join(out, "ic_launcher.png"))
        mark(icon_sz, shape="circle", transparent_pad=0.04).save(os.path.join(out, "ic_launcher_round.png"))
        adaptive_foreground(fg_sz).save(os.path.join(out, "ic_launcher_foreground.png"))
        print(f"{folder}: launcher {icon_sz}px, foreground {fg_sz}px")

    # Android 12+ splash icon: shown inside a circle that crops the outer third
    splash_icon = mark(1024, transparent_pad=0.25)
    for folder in ("drawable", "drawable-nodpi", "drawable-v24", "drawable-port-xxxhdpi"):
        out = os.path.join(RES_DIR, folder)
        if os.path.isdir(out):
            splash_icon.save(os.path.join(out, "splash_icon.png"))
    print("splash_icon.png written")

    # Legacy splash: regenerate every existing splash.png at its current size
    for path in glob.glob(os.path.join(RES_DIR, "drawable*", "splash.png")):
        with Image.open(path) as old:
            w, h = old.size
        splash(w, h).save(path)
        print(f"{os.path.relpath(path, RES_DIR)} {w}x{h}")


if __name__ == "__main__":
    main()
