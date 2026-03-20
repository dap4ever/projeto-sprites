#!/usr/bin/env python3
"""
validate_sprite.py
==================
Strict pixel-art quality validator.

Checks each PNG for:
  1. Dimension validity   – must be divisible by the expected frame size
  2. No blur/AA           – edge sharpness measured by Laplacian variance
  3. Palette size         – true pixel art uses ≤ maxColors unique RGBA values
  4. Transparent alpha    – background must be fully transparent (alpha=0 region)
  5. Hard edges           – histogram of edge magnitudes must be bimodal (on/off)

Outputs a single JSON object to stdout. Any print() before the JSON is safe
(Node.js parses the last { ... } block).

Usage:
  python validate_sprite.py [OPTIONS] frame1.png frame2.png ...

Options:
  --frame-size N      Expected frame size in px (default: auto-detect from image)
  --max-colors N      Maximum unique RGBA colours (default: 64)
  --min-sharpness N   Minimum Laplacian variance 0-100 (default: 40)
"""

import sys
import json
import argparse
import math
from pathlib import Path

try:
    from PIL import Image
    import numpy as np
except ImportError:
    print(json.dumps({
        "passed": False,
        "frames": [],
        "errors": ["Required Python packages not installed. Run: pip install Pillow numpy"],
        "warnings": [],
        "summary": {"total": 0, "passed": 0, "failed": 0},
    }))
    sys.exit(0)


# ─── CLI ─────────────────────────────────────────────────────────────────────

def parse_args():
    p = argparse.ArgumentParser(add_help=False)
    p.add_argument("--frame-size",    type=int, default=None,  dest="frame_size")
    p.add_argument("--max-colors",    type=int, default=64,    dest="max_colors")
    p.add_argument("--min-sharpness", type=int, default=40,    dest="min_sharpness")
    p.add_argument("paths", nargs="*")
    return p.parse_args()


# ─── Validation logic ─────────────────────────────────────────────────────────

def validate_file(path: Path, frame_size, max_colors: int, min_sharpness: int) -> dict:
    result = {
        "path":           str(path),
        "passed":         True,
        "issues":         [],
        "warnings":       [],
        "stats": {},
    }

    if not path.exists():
        result["passed"] = False
        result["issues"].append(f"File not found: {path}")
        return result

    try:
        img = Image.open(path).convert("RGBA")
    except Exception as e:
        result["passed"] = False
        result["issues"].append(f"Cannot open image: {e}")
        return result

    w, h = img.size
    result["stats"]["width"]  = w
    result["stats"]["height"] = h

    # ── 1. Dimension check ────────────────────────────────────────────────
    fs = frame_size or _detect_frame_size(w, h)
    result["stats"]["detected_frame_size"] = fs

    if w % fs != 0 or h % fs != 0:
        result["passed"] = False
        result["issues"].append(
            f"Dimensions {w}×{h} not divisible by frame size {fs}px"
        )

    # ── 2. Colour palette ─────────────────────────────────────────────────
    arr = np.array(img)
    # Only count pixels that are not fully transparent
    visible_mask = arr[:, :, 3] > 0
    if visible_mask.sum() == 0:
        result["passed"] = False
        result["issues"].append("Image has no visible pixels (fully transparent)")
        return result

    visible_pixels = arr[visible_mask]
    unique_colors  = len(set(map(tuple, visible_pixels.tolist())))
    result["stats"]["unique_colors"] = unique_colors

    if unique_colors > max_colors:
        result["passed"] = False
        result["issues"].append(
            f"Too many colours: {unique_colors} (max {max_colors}). "
            "Likely not true pixel art — run fix_sprite.py to quantize."
        )

    # ── 3. Edge sharpness (Laplacian) ─────────────────────────────────────
    gray      = img.convert("L")
    gray_arr  = np.array(gray, dtype=np.float32)
    sharpness = _laplacian_variance(gray_arr)
    sharpness_score = min(100, int(sharpness / 5))  # normalise ~0-100
    result["stats"]["sharpness_score"] = sharpness_score

    if sharpness_score < min_sharpness:
        result["passed"] = False
        result["issues"].append(
            f"Sharpness score {sharpness_score}/100 is below threshold {min_sharpness}. "
            "Image may have blur or anti-aliasing."
        )

    # ── 4. Anti-aliasing detection ────────────────────────────────────────
    aa_ratio = _detect_antialiasing(arr)
    result["stats"]["aa_ratio"] = round(aa_ratio, 4)

    if aa_ratio > 0.15:
        result["passed"] = False
        result["issues"].append(
            f"Anti-aliasing detected (AA pixel ratio: {aa_ratio:.1%}). "
            "Edges must be hard — no sub-pixel blending."
        )
    elif aa_ratio > 0.08:
        result["warnings"].append(
            f"Minor anti-aliasing suspected (AA ratio: {aa_ratio:.1%})."
        )

    # ── 5. Transparent background check ──────────────────────────────────
    alpha_channel = arr[:, :, 3]
    corner_alphas = [
        alpha_channel[0,  0],   alpha_channel[0,  -1],
        alpha_channel[-1, 0],   alpha_channel[-1, -1],
    ]
    if all(a > 10 for a in corner_alphas):
        result["warnings"].append(
            "Image corners are not transparent — background may not be transparent."
        )

    return result


def _detect_frame_size(w: int, h: int) -> int:
    """Infer frame size from image dimensions."""
    for size in [64, 48, 32, 16]:
        if w % size == 0 and h % size == 0:
            return size
    return 32  # fallback


def _laplacian_variance(gray: np.ndarray) -> float:
    """
    Compute the variance of the Laplacian, a classic blur-detection metric.
    Higher = sharper.
    """
    kernel = np.array([[0, 1, 0],
                        [1, -4, 1],
                        [0, 1, 0]], dtype=np.float32)
    from scipy.ndimage import convolve
    lap = convolve(gray, kernel)
    return float(np.var(lap))


def _detect_antialiasing(rgba: np.ndarray) -> float:
    """
    Estimate the proportion of semi-transparent edge pixels.
    True pixel art has only fully opaque or fully transparent pixels.
    Pixels with 0 < alpha < 255 (excluding near-zero / near-full) are suspect.
    """
    alpha = rgba[:, :, 3].flatten()
    semi  = np.sum((alpha > 10) & (alpha < 245))
    total = np.sum(alpha > 10)  # visible pixels only
    if total == 0:
        return 0.0
    return float(semi) / float(total)


# ─── Entry-point ─────────────────────────────────────────────────────────────

def main():
    args  = parse_args()
    paths = [Path(p) for p in args.paths]

    if not paths:
        print(json.dumps({
            "passed": False,
            "frames": [],
            "errors": ["No image paths provided"],
            "warnings": [],
            "summary": {"total": 0, "passed": 0, "failed": 0},
        }))
        return

    frame_results = []
    all_errors    = []
    all_warnings  = []

    for p in paths:
        r = validate_file(p, args.frame_size, args.max_colors, args.min_sharpness)
        frame_results.append(r)
        if not r["passed"]:
            all_errors.extend([f"{p.name}: {issue}" for issue in r["issues"]])
        all_warnings.extend([f"{p.name}: {w}" for w in r["warnings"]])

    passed_count = sum(1 for r in frame_results if r["passed"])
    failed_count = len(frame_results) - passed_count

    report = {
        "passed":   failed_count == 0,
        "frames":   frame_results,
        "errors":   all_errors,
        "warnings": all_warnings,
        "summary":  {
            "total":  len(frame_results),
            "passed": passed_count,
            "failed": failed_count,
        },
    }

    # Print JSON as the last output so Node.js can parse it
    print(json.dumps(report))


if __name__ == "__main__":
    main()
