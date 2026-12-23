"""Re-tone the Antares image library for the Emerald / Peacock / Lava edition.

Source masters are the 1600px WebPs shipped with the site. Each image is
luminance-normalised (so every slate has the same visual weight), mapped to a
deep-emerald → peacock-jade ramp, then only its warmest pin-point highlights
are stitched with lava-orange embers. The orange remains a signature detail,
not a field colour. All three responsive widths are exported together.

Usage: python tools/recolor_images.py [--dry-run]
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
IMG = ROOT / "site" / "assets" / "img"
QA = ROOT / "qa"
WIDTHS = (480, 960, 1600)

# Deep emerald → peacock green → jade glass → mint highlight.
EMERALD = np.array([
    [0.000,   4.0,  15.0,  14.0],
    [0.095,   7.0,  29.0,  27.0],
    [0.230,  11.0,  52.0,  48.0],
    [0.395,  15.0,  82.0,  76.0],   # #0F524C · deep emerald
    [0.545,  22.0, 103.0,  94.0],
    [0.680,  30.0, 126.0, 116.0],   # #1E7E74 · peacock green
    [0.800,  58.0, 160.0, 144.0],
    [0.895, 125.0, 208.0, 187.0],
    [0.960, 195.0, 240.0, 226.0],
    [1.000, 243.0, 255.0, 248.0],
], dtype=np.float32)

LAVA = np.array([255.0, 90.0, 31.0], dtype=np.float32)   # #FF5A1F
PEACH = np.array([255.0, 223.0, 200.0], dtype=np.float32)


def smoothstep(a: float, b: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - a) / max(b - a, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def recolor(im: Image.Image) -> tuple[Image.Image, dict]:
    """Return the emerald version of a blue-toned master and its accent stats."""
    a = np.asarray(im.convert("RGB"), dtype=np.float32) / 255.0
    h, w = a.shape[:2]
    lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    lo, hi = np.percentile(lum, [1.0, 99.8])
    n = np.clip((lum - lo) / max(float(hi - lo), 1e-5), 0.0, 1.0)

    # Lift the glassy mids a little, then a very light S-curve for definition.
    n = np.power(n, 0.88)
    n = n * 0.82 + (n * n * (3.0 - 2.0 * n)) * 0.18

    out = np.stack(
        [np.interp(n, EMERALD[:, 0], EMERALD[:, i]) for i in (1, 2, 3)], axis=-1
    )

    # Lava embers: the top 1.6% of local energy + a soft warm halo.
    q_hi = float(np.percentile(n, 98.4))
    heat = smoothstep(q_hi, 0.999, n)
    heat = np.power(heat, 1.12)
    # Remove isolated sensor-like specks from the core by only trusting coherent
    # structure; keep the crisp core and let the blur carry the glow.
    heat_img = Image.fromarray(np.clip(heat * 255.0, 0, 255).astype(np.uint8), "L")
    halo = np.asarray(heat_img.filter(ImageFilter.GaussianBlur(radius=5.2)), dtype=np.float32) / 255.0
    halo = np.clip(halo * 1.75, 0.0, 1.0)
    heat2 = np.clip(heat * 0.95 + halo * 0.30, 0.0, 1.0)

    warm_mix = (heat * 0.48)[..., None]
    warm = LAVA[None, None, :] * (1.0 - warm_mix) + PEACH[None, None, :] * warm_mix
    out = out * (1.0 - heat2[..., None] * 0.96) + warm * (heat2[..., None] * 0.96)

    # A hairline of warm lift near the hottest core so it reads as molten glass.
    out = np.clip(out, 0.0, 255.0).astype(np.uint8)
    warm_pixels = float((heat2 > 0.22).mean()) * 100.0
    stats = {"warm_pct": round(warm_pixels, 2), "q99": round(q_hi, 3), "w": w, "h": h}
    return Image.fromarray(out, "RGB"), stats


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true", help="only build a review sheet")
    args = ap.parse_args()
    QA.mkdir(parents=True, exist_ok=True)
    previews: list[tuple[str, Image.Image]] = []

    for kind in ("industries", "solutions"):
        folder = IMG / kind
        for src in sorted(folder.glob("*-1600.webp")):
            slug = src.stem.removesuffix("-1600")
            master = Image.open(src).convert("RGB")
            toned, stats = recolor(master)
            previews.append((slug, toned.resize((480, 270), Image.Resampling.LANCZOS)))
            print(kind, slug, stats)
            if args.dry_run:
                continue
            for width in WIDTHS:
                height = round(width * 9 / 16)
                dest = folder / f"{slug}-{width}.webp"
                toned.resize((width, height), Image.Resampling.LANCZOS).save(
                    dest, "WEBP", quality=86, method=6
                )

    cols, cw, ch, lab = 3, 480, 270, 28
    rows = (len(previews) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cw, rows * (ch + lab)), "#062a26")
    dr = ImageDraw.Draw(sheet)
    for i, (slug, im) in enumerate(previews):
        x, y = (i % cols) * cw, (i // cols) * (ch + lab)
        sheet.paste(im, (x, y))
        dr.text((x + 8, y + ch + 6), slug, fill="#c8f5e8")
    out = QA / ("ember-contact-dry.jpg" if args.dry_run else "ember-contact.jpg")
    sheet.save(out, quality=90)
    print("contact sheet ->", out)


if __name__ == "__main__":
    main()
