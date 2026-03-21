from __future__ import annotations

import argparse
from pathlib import Path
from PIL import Image


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True)
    parser.add_argument("--frame-width", type=int, required=True)
    parser.add_argument("--frame-height", type=int, required=True)
    parser.add_argument("--rows", type=int, required=True)
    parser.add_argument("--columns", type=int, required=True)
    parser.add_argument("--padding", type=int, required=True)
    parser.add_argument("--frames", nargs="+", required=True)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    output_path = Path(args.output)
    expected = args.rows * args.columns

    if len(args.frames) != expected:
        raise SystemExit(f"Expected {expected} frames but received {len(args.frames)}")

    width = (args.columns * args.frame_width) + ((args.columns - 1) * args.padding)
    height = (args.rows * args.frame_height) + ((args.rows - 1) * args.padding)
    sheet = Image.new("RGBA", (width, height), (0, 0, 0, 0))

    for index, frame_path in enumerate(args.frames):
        file_path = Path(frame_path)
        if not file_path.exists():
            raise SystemExit(f"Missing frame file: {file_path}")

        with Image.open(file_path) as raw_frame:
            frame = raw_frame.convert("RGBA")
            if frame.size != (args.frame_width, args.frame_height):
                raise SystemExit(
                    f"Unexpected frame size for {file_path}. "
                    f"Expected {(args.frame_width, args.frame_height)} but got {frame.size}"
                )

            row = index // args.columns
            column = index % args.columns
            x = column * (args.frame_width + args.padding)
            y = row * (args.frame_height + args.padding)
            sheet.alpha_composite(frame, (x, y))

    output_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(output_path)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
