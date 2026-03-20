#!/usr/bin/env python3
"""
fix_sprite.py
=============
Pixel-art sprite repair pipeline.

Applies the following corrections IN ORDER per image:
  1. Snap dimensions  – resize canvas to nearest valid grid size (no scaling)
  2. Kill alpha AA    – quantize alpha channel to 0 or 255 only
  3. Colour quantize  – reduce to ≤ maxColors using median-cut (Pillow)
  4. Sharpen edges    – apply a sharpening convolution kernel
  5. Normalise alpha  – remove near-transparent artefacts from edges

Writes a JSON report to stdout as the final line.

Usage:
  python fix_sprite.py [OPTIONS] frame1.png frame2.png ...

Options:
  --max-colors N       Target palette size (default: 64)
  --frame-size N       Force target frame size (default: auto-detect)
  --dither             Use ordered dithering during quantization
  --no-in-place        Do NOT overwrite originals (requires --out-dir)
  --out-dir PATH       Output directory when not in-place
"""

import sys
import json
import argparse
import shutil
from pathlib import Path

try:
    from PIL import Image, ImageFilter, ImageChops
    import numpy as np
except ImportError:
    print(json.dumps({
        "success": False,
        "fixedPaths": [],
        "changes": [],
        "errors": ["Required Python packages not installed. Run: pip install Pillow numpy"],
    }))
    sys.exit(0)


# ─── CLI ─────────────────────────────────────────────────────────────────────

def parse_args():
    p = argparse.ArgumentParser(add_help=False)
    p.add_argument("--max-colors",  type=int,  default=64,   dest="max_colors")
    p.add_argument("--frame-size",  type=int,  default=None, dest="frame_size")
    p.add_argument("--dither",      action="store_true")
    p.add_argument("--no-in-place", action="store_true",     dest="no_in_place")
    p.add_argument("--out-dir",     type=str,  default=None, dest="out_dir")
    p.add_argument("paths", nargs="*")
    return p.parse_args()


# ─── Fix pipeline ─────────────────────────────────────────────────────────────

def fix_image(src: Path, dest: Path, max_colors: int, frame_size, dither: bool) -> dict:
    """
    Apply all fixes to a single image and write to dest.
    Returns a dict describing what was changed.
    """
    changes = []
    errors  = []

    try:
        img = Image.open(src).convert("RGBA")
    except Exception as e:
        return {"path": str(src), "changes": [], "errors": [f"Cannot open: {e}"]}

    orig_w, orig_h = img.size
    fs = frame_size or _detect_frame_size(orig_w, orig_h)

    # ── 1. Snap canvas to grid (pad, not scale) ────────────────────────────
    new_w = _round_up(orig_w, fs)
    new_h = _round_up(orig_h, fs)
    if (new_w, new_h) != (orig_w, orig_h):
        padded = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        padded.paste(img, (0, 0))
        img = padded
        changes.append(f"Padded canvas from {orig_w}×{orig_h} to {new_w}×{new_h}")

    # ── 2. Kill semi-transparent (alpha AA) pixels ─────────────────────────
    arr   = np.array(img)
    alpha = arr[:, :, 3]
    semi_mask  = (alpha > 0) & (alpha < 255)
    semi_count = int(semi_mask.sum())
    if semi_count > 0:
        # Pixels with alpha ≥ 128 → fully opaque; below → fully transparent
        arr[:, :, 3] = np.where(alpha >= 128, 255, 0)
        img = Image.fromarray(arr, "RGBA")
        changes.append(f"Removed {semi_count} semi-transparent pixels (alpha AA)")

    # ── 3. Colour quantization ─────────────────────────────────────────────
    # Count visible unique colours
    visible_pixels = arr[arr[:, :, 3] > 0]
    unique_before  = len(set(map(tuple, visible_pixels.tolist()))) if len(visible_pixels) else 0

    if unique_before > max_colors:
        dither_mode = Image.Dither.FLOYDSTEINBERG if dither else Image.Dither.NONE
        # Quantize RGB channels while preserving alpha
        rgb   = img.convert("RGB")
        quant = rgb.quantize(colors=max_colors, dither=dither_mode).convert("RGB")

        # Re-apply original alpha
        alpha_ch  = img.split()[3]
        quant_arr = np.array(quant)
        orig_arr  = np.array(img)
        quant_arr_rgba = np.dstack([quant_arr, np.array(alpha_ch)])
        img = Image.fromarray(quant_arr_rgba.astype(np.uint8), "RGBA")
        changes.append(f"Quantized palette: {unique_before} → ≤{max_colors} colours")

    # ── 4. Sharpen edges ───────────────────────────────────────────────────
    rgb_for_sharpen = img.convert("RGB")
    sharpened       = rgb_for_sharpen.filter(ImageFilter.Kernel(
        size=3,
        kernel=[ 0, -1,  0,
                -1,  5, -1,
                 0, -1,  0],
        scale=1,
        offset=0,
    ))
    # Composite sharpened RGB back onto original RGBA
    sharpen_arr   = np.array(sharpened)
    final_arr     = np.array(img)
    final_arr[:, :, :3] = sharpen_arr
    img = Image.fromarray(final_arr, "RGBA")
    changes.append("Applied edge sharpening kernel")

    # ── 5. Final alpha cleanup ─────────────────────────────────────────────
    final = np.array(img)
    near_zero = (final[:, :, 3] > 0) & (final[:, :, 3] < 10)
    if near_zero.sum() > 0:
        final[:, :, 3][near_zero] = 0
        img = Image.fromarray(final, "RGBA")
        changes.append(f"Cleaned {int(near_zero.sum())} near-zero alpha artefacts")

    # ── Save ───────────────────────────────────────────────────────────────
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(str(dest), "PNG", optimize=True)

    return {"path": str(dest), "changes": changes, "errors": errors}


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _detect_frame_size(w: int, h: int) -> int:
    for size in [64, 48, 32, 16]:
        if w % size == 0 and h % size == 0:
            return size
    return 32


def _round_up(val: int, multiple: int) -> int:
    if val % multiple == 0:
        return val
    return val + (multiple - val % multiple)


# ─── Entry-point ─────────────────────────────────────────────────────────────

def main():
    args  = parse_args()
    paths = [Path(p) for p in args.paths]

    if not paths:
        print(json.dumps({
            "success": False,
            "fixedPaths": [],
            "changes": [],
            "errors": ["No image paths provided"],
        }))
        return

    if args.no_in_place and not args.out_dir:
        print(json.dumps({
            "success": False,
            "fixedPaths": [],
            "changes": [],
            "errors": ["--no-in-place requires --out-dir"],
        }))
        return

    out_dir    = Path(args.out_dir) if args.out_dir else None
    fixed_paths = []
    all_changes = []
    all_errors  = []

    for src in paths:
        if not src.exists():
            all_errors.append(f"File not found: {src}")
            continue

        dest = src if not args.no_in_place else (out_dir / src.name)

        r = fix_image(src, dest, args.max_colors, args.frame_size, args.dither)
        fixed_paths.append(str(dest))
        all_changes.extend([f"{src.name}: {c}" for c in r.get("changes", [])])
        all_errors.extend(r.get("errors", []))

    report = {
        "success":    len(all_errors) == 0,
        "fixedPaths": fixed_paths,
        "changes":    all_changes,
        "errors":     all_errors,
    }

    print(json.dumps(report))


if __name__ == "__main__":
    main()
