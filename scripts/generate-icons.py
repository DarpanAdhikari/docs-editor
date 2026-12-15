#!/usr/bin/env python3
"""Generate PWA/favicon/social images from the original Mero Document logo mark."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT / "legacy/assets/images/editor_logo.png"
OUT_ICONS = ROOT / "public/icons"
OUT_PUBLIC = ROOT / "public"
OUT_ICONS.mkdir(parents=True, exist_ok=True)

logo = Image.open(LOGO).convert("RGBA")

# The document-stack mark inside the logo (measured from the alpha channel).
mark = logo.crop((168, 80, 313, 307))
# Trim fully transparent padding.
bbox = mark.getbbox()
if bbox:
    mark = mark.crop(bbox)


def fit_mark(canvas_size, fraction):
    """Return a square RGBA canvas with the mark centered at `fraction` of the size."""
    canvas = Image.new("RGBA", (canvas_size, canvas_size), (255, 255, 255, 255))
    target_h = int(canvas_size * fraction)
    scale = target_h / mark.height
    target_w = max(1, int(mark.width * scale))
    resized = mark.resize((target_w, target_h), Image.Resampling.LANCZOS)
    canvas.alpha_composite(resized, ((canvas_size - target_w) // 2, (canvas_size - target_h) // 2))
    return canvas


def save_png(img, path):
    img.save(path, "PNG", optimize=True)
    print("wrote", path.relative_to(ROOT), img.size)


# Standard PWA icons on white (the logo's white background matches the brand).
for size, fraction in ((192, 0.62), (512, 0.62)):
    save_png(fit_mark(size, fraction).convert("RGB"), OUT_ICONS / f"icon-{size}.png")

# Maskable icon: full-bleed background, mark kept inside the safe zone.
maskable = Image.new("RGB", (512, 512), (255, 255, 255))
m = fit_mark(512, 0.52).convert("RGB")
maskable.paste(m, (0, 0))
save_png(maskable, OUT_ICONS / "icon-maskable-512.png")

# Apple touch icon.
save_png(fit_mark(180, 0.62).convert("RGB"), OUT_PUBLIC / "apple-touch-icon.png")

# Transparent logo mark for the app chrome.
transparent = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
target_h = int(512 * 0.82)
scale = target_h / mark.height
resized = mark.resize((max(1, int(mark.width * scale)), target_h), Image.Resampling.LANCZOS)
transparent.alpha_composite(resized, ((512 - resized.width) // 2, (512 - resized.height) // 2))
save_png(transparent, OUT_PUBLIC / "logo-mark.png")

# Favicon (transparent, rounded via CSS/OS).
favicon = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
target_h = 56
scale = target_h / mark.height
resized = mark.resize((max(1, int(mark.width * scale)), target_h), Image.Resampling.LANCZOS)
favicon.alpha_composite(resized, ((64 - resized.width) // 2, (64 - resized.height) // 2))
save_png(favicon, OUT_PUBLIC / "favicon.png")

# Open Graph card.
og = Image.new("RGB", (1200, 630), (248, 250, 252))
draw = ImageDraw.Draw(og)
draw.rectangle((0, 0, 1200, 630), fill=(248, 250, 252))
draw.rounded_rectangle((64, 64, 1136, 566), radius=36, fill=(255, 255, 255), outline=(226, 232, 240), width=2)
og_mark = fit_mark(360, 0.72).convert("RGB")
og.paste(og_mark, (110, 135))
try:
    heading = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 72)
    body = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 32)
except OSError:
    heading = ImageFont.load_default()
    body = ImageFont.load_default()
draw.text((520, 205), "Mero Document", font=heading, fill=(15, 23, 42))
draw.text((522, 300), "A fast, offline-ready document editor", font=body, fill=(71, 85, 105))
draw.text((522, 348), "with Nepali spell check and templates.", font=body, fill=(71, 85, 105))
draw.text((522, 430), "Write · Design · Export · Share", font=body, fill=(37, 99, 235))
og.save(OUT_PUBLIC / "og-image.png", "PNG", optimize=True)
print("wrote public/og-image.png", og.size)
