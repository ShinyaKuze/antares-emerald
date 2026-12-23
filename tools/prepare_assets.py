"""Prepare the Antares visual asset library.

- Grades the supplied industry artwork into one deep-navy / ion-blue palette.
- Trims the lower-edge generation artifacts from supplied imagery and exports three
  responsive WebP widths (480 / 960 / 1600 px).
- Copies the supplied partner marks and downloads the Noto Sans SC WOFF2 chunks so
  the site is fully self-hosted at runtime.
- Builds the brand favicon from the supplied Antares wordmark.

Usage: python tools/prepare_assets.py [--skip-fonts]
The source directory can be overridden with ANTARES_SOURCE_DIR.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import os
import re
import shutil
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
ASSETS = SITE / "assets"
SOURCE = Path(os.environ.get("ANTARES_SOURCE_DIR", r"C:\Users\ERIC\OneDrive\Desktop\2026-12-05 数据中心网站建设\9.2_Images_IDC_Websites"))
EXTRACT = ROOT.parent / "_source_extract"
WIDTHS = (480, 960, 1600)
INDUSTRY_SLUGS = {
    "cloud-services": "Industries_Cloud Services.png",
    "financial-services": "Industries_Financial Services.png",
    "healthcare": "Industries_Healthcare.png",
    "machine-learning": "Industries_Machine Learning.png",
    "media-entertainment": "Industries_Media & Entertainment.png",
    "other-industries": "Industries_Other Industries.png",
    "physical-ai-robotics": "Industries_Physical AI & Robotics.png",
    "retail-commerce": "Industries_Retail & Commerce.png",
}
SOLUTION_SLUGS = {
    "advanced-cooling-architecture": "Solutions_01_Advanced Cooling Architecture.png",
    "backup-power-continuity": "Solutions_01_Backup Power and Continuity Assurance.png",
    "high-reliability-power": "Solutions_01_High-Reliability Power Distribution.png",
    "high-speed-network-fabric": "Solutions_01_High-Speed and Low-Latency Network Fabric.png",
    "intelligent-monitoring-operations": "Solutions_01_Intelligent Monitoring and Operations.png",
    "layered-physical-security": "Solutions_01_Layered Physical Security.png",
    "redundancy-fault-tolerance": "Solutions_01_Redundancy and Fault Tolerance.png",
    "ai-accelerator-adoption": "Solutions_02_Continuous Adoption of State-of-the-Art AI Accelerators.png",
    "enterprise-customer-support": "Solutions_02_Enterprise-Grade Customer Support.png",
    "regulatory-compliance-governance": "Solutions_02_Regulatory Compliance and AI Governance.png",
    "scalable-data-center-footprint": "Solutions_02_Scalable Data Center Footprint.png",
    "security-model-asset-protection": "Solutions_02_Security and Model Asset Protection.png",
    "sustainability-energy-efficiency": "Solutions_02_Sustainability and Energy Efficiency.png",
}
PARTNERS = ["NVIDIA", "AMD", "ASUS", "GIGABYTE", "HPE", "INTEL"]
# One continuous, cool palette. All eight industries are graded from luminance so
# no red/green/purple outlier breaks the shared Antares visual language.
PALETTE = np.array([
    [0.000, 1.5, 5.0, 17.0],
    [0.140, 2.6, 10.0, 32.0],
    [0.300, 5.0, 21.0, 62.0],
    [0.470, 10.0, 40.0, 116.0],
    [0.630, 22.0, 71.0, 188.0],
    [0.770, 43.0, 116.0, 231.0],
    [0.885, 104.0, 192.0, 252.0],
    [1.000, 235.0, 249.0, 255.0],
])


def trim_to_ratio(im: Image.Image, ratio: float = 16 / 9, bottom_trim: float = 0.06) -> Image.Image:
    """Remove the bottom strip (source generation artifacts) then centre-crop to 16:9."""
    im = im.convert("RGB")
    w, h = im.size
    im = im.crop((0, 0, w, int(round(h * (1 - bottom_trim)))))
    w, h = im.size
    if w / h > ratio:
        nw = int(round(h * ratio))
        left = (w - nw) // 2
        im = im.crop((left, 0, left + nw, h))
    else:
        nh = int(round(w / ratio))
        top = (h - nh) // 2
        im = im.crop((0, top, w, top + nh))
    return im


def grade_industry(im: Image.Image) -> Image.Image:
    """Luminance re-mapping into a deep navy → ion blue → ice cyan colour ramp."""
    a = np.asarray(im.convert("RGB"), dtype=np.float32) / 255.0
    lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    lo, hi = np.percentile(lum, [1.5, 99.5])
    lum = np.clip((lum - lo) / max(hi - lo, 1e-5), 0.0, 1.0)
    # Gentle S curve keeps the source artwork's glassy midtones luminous.
    lum = np.power(lum, 0.86)
    lum = lum * lum * (3 - 2 * lum) * 0.28 + lum * 0.72
    out = np.stack([
        np.interp(lum, PALETTE[:, 0], PALETTE[:, i]) for i in (1, 2, 3)
    ], axis=-1)
    # Full luminance re-map: the source colours (red, green, violet) are deliberately
    # discarded so the entire grid reads as one Antares blue palette.
    # Soft lift on the darkest values for a richer blue-black, never flat grey.
    out = out + (1 - lum[..., None]) * np.array([0.0, 1.8, 5.8])
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")


def tune_solution(im: Image.Image) -> Image.Image:
    """Keep the supplied blue artwork; normalise exposure for a single grid."""
    a = np.asarray(im.convert("RGB"), dtype=np.float32) / 255.0
    lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    lo, hi = np.percentile(lum, [2, 99])
    scale = 0.95 / max(hi - lo, 1e-5)
    a = np.clip((a - lo * 0.35) * scale, 0, 1)
    a = np.power(a, 0.94)
    # Tiny highlight cooling, leaving the cyan/indigo source palette intact.
    a[..., 2] = np.clip(a[..., 2] * 1.025, 0, 1)
    return Image.fromarray((a * 255).astype(np.uint8), "RGB")


def export_variants(im: Image.Image, folder: Path, slug: str, quality: int = 84) -> None:
    for width in WIDTHS:
        height = round(width * 9 / 16)
        out = im.resize((width, height), Image.Resampling.LANCZOS)
        out.save(folder / f"{slug}-{width}.webp", "WEBP", quality=quality, method=5)


def prepare_images() -> None:
    industries_dir = ASSETS / "img" / "industries"
    solutions_dir = ASSETS / "img" / "solutions"
    industries_dir.mkdir(parents=True, exist_ok=True)
    solutions_dir.mkdir(parents=True, exist_ok=True)
    preview = {}
    for slug, name in INDUSTRY_SLUGS.items():
        src = SOURCE / name
        if not src.exists():
            raise FileNotFoundError(src)
        im = Image.open(src).convert("RGB")
        im = trim_to_ratio(im, 16 / 9, 0.075)
        im = grade_industry(im)
        export_variants(im, industries_dir, slug)
        preview[slug] = im.resize((480, 270), Image.Resampling.LANCZOS)
        print("industry", slug, "->", [f"{slug}-{w}.webp" for w in WIDTHS])
    for slug, name in SOLUTION_SLUGS.items():
        src = SOURCE / name
        if not src.exists():
            raise FileNotFoundError(src)
        im = Image.open(src).convert("RGB")
        im = trim_to_ratio(im, 16 / 9, 0.055)
        im = tune_solution(im)
        export_variants(im, solutions_dir, slug)
        preview[slug] = im.resize((480, 270), Image.Resampling.LANCZOS)
        print("solution", slug, "->", [f"{slug}-{w}.webp" for w in WIDTHS])

    # A review sheet (not shipped) for the palette consistency check.
    if EXTRACT.exists():
        from PIL import ImageDraw
        items = list(preview.items())
        cols, cw, ch, label_h = 4, 480, 270, 30
        rows = (len(items) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * cw, rows * (ch + label_h)), (4, 9, 24))
        draw = ImageDraw.Draw(sheet)
        for i, (slug, im) in enumerate(items):
            x = (i % cols) * cw
            y = (i // cols) * (ch + label_h)
            sheet.paste(im, (x, y))
            draw.text((x + 10, y + ch + 7), slug, fill=(170, 220, 255))
        sheet.save(EXTRACT / "graded_contact.jpg", quality=88)
        print("preview ->", EXTRACT / "graded_contact.jpg")


def download(url: str, dest: Path, timeout: int = 60) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Antares asset pipeline)"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        dest.write_bytes(r.read())


def prepare_fonts() -> None:
    font_dir = ASSETS / "fonts"
    font_dir.mkdir(parents=True, exist_ok=True)
    css_path = EXTRACT / "noto-sans-sc.css"
    if not css_path.exists():
        raise FileNotFoundError(f"Missing downloaded Google Fonts CSS: {css_path}")
    css = css_path.read_text(encoding="utf-8")
    urls = list(dict.fromkeys(re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", css)))
    if not urls:
        # Idempotent re-run: use the already rewritten local CSS.
        local_css = font_dir / "noto.css"
        if local_css.exists() and len(list(font_dir.glob("noto-sans-sc-*.woff2"))) > 90:
            print("fonts already local; skipping")
            return
        raise RuntimeError("No font URLs found in Google Fonts CSS")
    names = {}
    for i, url in enumerate(urls, 1):
        names[url] = f"noto-sans-sc-{i:03d}.woff2"
    print(f"Downloading {len(urls)} Noto Sans SC chunks ...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        futs = {pool.submit(download, url, font_dir / names[url]): url for url in urls}
        for fut in concurrent.futures.as_completed(futs):
            url = futs[fut]
            fut.result()
    for url, name in names.items():
        css = css.replace(url, f"./{name}")
    if "https://fonts." in css:
        raise RuntimeError("Unexpected remote font reference remains in noto.css")
    (font_dir / "noto.css").write_text(css, encoding="utf-8")
    try:
        download("https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/OFL.txt", font_dir / "OFL.txt")
        print("OFL license saved")
    except Exception as exc:  # license download is retried manually if offline
        print("WARN: OFL license download failed:", exc)
    print(f"fonts local -> {font_dir} ({len(urls)} chunks)")


def prepare_brand() -> None:
    brand = ASSETS / "brand"
    partners = brand / "partners"
    partners.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(SOURCE / "antares_logo.svg", brand / "antares-logo.svg")
    for name in PARTNERS:
        src = SOURCE / f"partner_logo_{name}.svg"
        if not src.exists():
            raise FileNotFoundError(src)
        shutil.copyfile(src, partners / f"{name.lower()}.svg")

    a_path = "M0,100 36,0 48,0 84,100ZM68.95,100 42,30.56 15.05,100ZM38.82,62.82 28.5,66 38.82,69.18 42,79.5 45.18,69.18 55.5,66 45.18,62.82 42,52.5Z"
    favicon = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0d2a6e"/>
      <stop offset="1" stop-color="#04102b"/>
    </linearGradient>
    <radialGradient id="halo" cx="82%" cy="14%" r="60%">
      <stop offset="0" stop-color="#59dcff" stop-opacity=".65"/>
      <stop offset="1" stop-color="#59dcff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="64" height="64" rx="15" fill="url(#bg)"/>
  <rect width="64" height="64" rx="15" fill="url(#halo)"/>
  <g transform="translate(9 6) scale(.56 .52)">
    <path d="{a_path}" fill="#ffffff" fill-rule="nonzero"/>
  </g>
  <circle cx="53" cy="12" r="2.4" fill="#86e9ff"/>
</svg>
'''
    (brand / "favicon.svg").write_text(favicon, encoding="utf-8")
    print("brand files ready")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-fonts", action="store_true")
    args = ap.parse_args()
    prepare_images()
    if not args.skip_fonts:
        prepare_fonts()
    prepare_brand()
    print("Asset preparation complete:", ASSETS)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("ASSET PREPARATION FAILED:", exc, file=sys.stderr)
        raise
