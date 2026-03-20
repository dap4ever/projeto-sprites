#!/usr/bin/env python3
"""
export_sprite.py
================
Sprite sheet assembler and game-engine export utility.

Can be called standalone to:
  a) Assemble a sprite sheet from a directory of frame PNGs
  b) Re-export Godot .tres and meta.json from an existing sprite sheet

Usage:
  python export_sprite.py --frames-dir ./output/wizard/frames
                          --out-dir    ./output/wizard
                          --char-name  wizard
                          --fps        8
                          --frame-size 48

  python export_sprite.py --sheet ./output/wizard/sprite_sheet.png
                          --cols  4
                          --rows  4
                          --char-name wizard
                          --fps   8
"""

import sys
import json
import argparse
from pathlib import Path

try:
    from PIL import Image
    import numpy as np
except ImportError:
    print(json.dumps({
        "success": False,
        "error": "Pillow not installed. Run: pip install Pillow numpy"
    }))
    sys.exit(0)

# Direction order matching Godot AnimatedSprite2D convention
DIRECTION_ORDER = ["south", "west", "east", "north",
                   "south-west", "south-east", "north-west", "north-east"]


# ─── CLI ─────────────────────────────────────────────────────────────────────

def parse_args():
    p = argparse.ArgumentParser(add_help=False)
    p.add_argument("--frames-dir", type=str,  dest="frames_dir", default=None)
    p.add_argument("--out-dir",    type=str,  dest="out_dir",    default=None)
    p.add_argument("--char-name",  type=str,  dest="char_name",  default="character")
    p.add_argument("--fps",        type=int,  default=8)
    p.add_argument("--frame-size", type=int,  dest="frame_size", default=None)
    p.add_argument("--sheet",      type=str,  default=None)  # existing sheet path
    p.add_argument("--cols",       type=int,  default=4)
    p.add_argument("--rows",       type=int,  default=4)
    return p.parse_args()


# ─── Assembler ────────────────────────────────────────────────────────────────

def assemble_sheet(frames_dir: Path, frame_size: int) -> tuple:
    """
    Load all frame PNGs from frames_dir, sorted by direction then frame number,
    and assemble them into a sprite sheet image.

    Returns: (sheet_image, layout_dict)
    """
    png_files = sorted(frames_dir.glob("*.png"))
    if not png_files:
        raise ValueError(f"No PNG files found in {frames_dir}")

    # Group by direction prefix: south_frame00.png → south
    direction_frames: dict[str, list[Path]] = {}
    for f in png_files:
        stem  = f.stem  # e.g. "south_frame00"
        parts = stem.split("_frame")
        dir_  = parts[0] if len(parts) == 2 else "unknown"
        direction_frames.setdefault(dir_, []).append(f)

    # Sort directions by canonical order
    sorted_dirs = sorted(
        direction_frames.keys(),
        key=lambda d: DIRECTION_ORDER.index(d) if d in DIRECTION_ORDER else 99
    )

    # Sort frames within each direction
    for d in sorted_dirs:
        direction_frames[d].sort()

    # Detect frame size from first image
    sample = Image.open(direction_frames[sorted_dirs[0]][0]).convert("RGBA")
    fw, fh = sample.size
    if frame_size:
        fw = fh = frame_size

    max_frames = max(len(direction_frames[d]) for d in sorted_dirs)
    rows       = len(sorted_dirs)
    cols       = max_frames

    sheet = Image.new("RGBA", (fw * cols, fh * rows), (0, 0, 0, 0))

    layout = {}
    for row_idx, direction in enumerate(sorted_dirs):
        layout[direction] = {"row": row_idx, "frames": []}
        for col_idx, frame_path in enumerate(direction_frames[direction]):
            frame = Image.open(frame_path).convert("RGBA")
            if (frame.width, frame.height) != (fw, fh):
                frame = frame.resize((fw, fh), Image.NEAREST)  # hard resize, no aliasing
            sheet.paste(frame, (col_idx * fw, row_idx * fh))
            layout[direction]["frames"].append({
                "index": col_idx,
                "x": col_idx * fw,
                "y": row_idx * fh,
                "w": fw,
                "h": fh,
                "source": str(frame_path),
            })

    return sheet, layout, fw, fh


# ─── Godot .tres builder ──────────────────────────────────────────────────────

def build_godot_tres(char_name: str, layout: dict, fw: int, fh: int,
                     fps: int, sheet_relative_path: str) -> str:
    """Generate Godot 4 SpriteFrames .tres resource content."""
    directions = sorted(layout.keys(),
                        key=lambda d: DIRECTION_ORDER.index(d) if d in DIRECTION_ORDER else 99)

    # Build sub-resources for each frame
    sub_resources = []
    sub_res_index = 1

    for row_idx, direction in enumerate(directions):
        frames = layout[direction]["frames"]
        for frame in frames:
            sub_resources.append(
                f'[sub_resource type="AtlasTexture" id="AtlasTexture_{sub_res_index}"]\n'
                f'atlas = ExtResource("1_sheet")\n'
                f'region = Rect2({frame["x"]}, {frame["y"]}, {fw}, {fh})\n'
            )
            frame["_sub_res_id"] = f"AtlasTexture_{sub_res_index}"
            sub_res_index += 1

    # Build animation blocks
    anim_blocks = []
    for direction in directions:
        anim_name = f"walk_{direction.replace('-', '_')}"
        frames    = layout[direction]["frames"]

        frame_entries = "\n".join(
            f'{{"duration": 1.0, "texture": SubResource("{f["_sub_res_id"]}")}}'
            for f in frames
        )

        anim_blocks.append(
            f'{{\n'
            f'"frames": [{frame_entries}],\n'
            f'"loop": true,\n'
            f'"name": &"{anim_name}",\n'
            f'"speed": {fps}.0\n'
            f'}}'
        )

    lines = [
        '[gd_resource type="SpriteFrames" format=3]',
        '',
        f'[ext_resource type="Texture2D" path="res://assets/characters/{char_name}/sprite_sheet.png" id="1_sheet"]',
        '',
    ]
    lines.extend(sub_resources)
    lines.append('[resource]')
    lines.append(f'animations = [{", ".join(anim_blocks)}]')

    return "\n".join(lines)


# ─── Meta JSON builder ────────────────────────────────────────────────────────

def build_meta_json(char_name: str, layout: dict, fw: int, fh: int,
                    fps: int, sheet_path: Path) -> dict:
    directions = sorted(layout.keys(),
                        key=lambda d: DIRECTION_ORDER.index(d) if d in DIRECTION_ORDER else 99)
    rows = len(directions)
    cols = max(len(layout[d]["frames"]) for d in directions)

    return {
        "character": {"name": char_name},
        "spriteSheet": {
            "file":        sheet_path.name,
            "width":       fw * cols,
            "height":      fh * rows,
            "frameWidth":  fw,
            "frameHeight": fh,
            "rows":        rows,
            "cols":        cols,
        },
        "animations": {
            d: {
                "row":        layout[d]["row"],
                "frameCount": len(layout[d]["frames"]),
                "fps":        fps,
            } for d in directions
        },
        "godot": {
            "animatedSprite2D": True,
            "resourceFile":     f"{char_name}_sprite_frames.tres",
            "animationNames":   [f"walk_{d.replace('-','_')}" for d in directions],
        },
        "generator": "sprite-agent export_sprite.py",
    }


# ─── Entry-point ─────────────────────────────────────────────────────────────

def main():
    args = parse_args()

    if not args.frames_dir and not args.sheet:
        print(json.dumps({"success": False, "error": "--frames-dir or --sheet required"}))
        return

    out_dir = Path(args.out_dir) if args.out_dir else None

    if args.frames_dir:
        frames_dir = Path(args.frames_dir)
        if not frames_dir.exists():
            print(json.dumps({"success": False, "error": f"frames_dir not found: {frames_dir}"}))
            return

        out_dir = out_dir or frames_dir.parent

        try:
            sheet, layout, fw, fh = assemble_sheet(frames_dir, args.frame_size)
        except Exception as e:
            print(json.dumps({"success": False, "error": str(e)}))
            return

        sheet_path = out_dir / "sprite_sheet.png"
        out_dir.mkdir(parents=True, exist_ok=True)
        sheet.save(str(sheet_path), "PNG")

    elif args.sheet:
        sheet_path = Path(args.sheet)
        if not sheet_path.exists():
            print(json.dumps({"success": False, "error": f"Sheet not found: {sheet_path}"}))
            return
        out_dir = out_dir or sheet_path.parent
        # Build synthetic layout from rows/cols
        img = Image.open(sheet_path)
        fw  = img.width  // args.cols
        fh  = img.height // args.rows
        layout = {}
        for row in range(args.rows):
            dir_ = DIRECTION_ORDER[row] if row < len(DIRECTION_ORDER) else f"dir_{row}"
            layout[dir_] = {"row": row, "frames": [
                {"index": col, "x": col * fw, "y": row * fh, "w": fw, "h": fh}
                for col in range(args.cols)
            ]}

    # ── Write Godot .tres ──────────────────────────────────────────────────
    tres_path = out_dir / f"{args.char_name}_sprite_frames.tres"
    tres_content = build_godot_tres(args.char_name, layout, fw, fh, args.fps, sheet_path.name)
    tres_path.write_text(tres_content, encoding="utf-8")

    # ── Write meta.json ────────────────────────────────────────────────────
    meta_path    = out_dir / "meta.json"
    meta_content = build_meta_json(args.char_name, layout, fw, fh, args.fps, sheet_path)
    meta_path.write_text(json.dumps(meta_content, indent=2), encoding="utf-8")

    result = {
        "success":       True,
        "spriteSheet":   str(sheet_path),
        "godotResource": str(tres_path),
        "metaJson":      str(meta_path),
        "frameWidth":    fw,
        "frameHeight":   fh,
        "rows":          len(layout),
        "cols":          max(len(v["frames"]) for v in layout.values()),
    }
    print(json.dumps(result))


if __name__ == "__main__":
    main()
