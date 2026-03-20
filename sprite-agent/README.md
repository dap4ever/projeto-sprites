# Sprite Agent

Local pixel-art sprite generation pipeline using Stable Diffusion.

The project keeps the existing agent flow intact and replaces the image source with a local Stable Diffusion WebUI endpoint.

## What it does

- Generates pixel-art sprite frames locally
- Builds a 4-direction or 8-direction sprite set
- Supports configurable motion styles: `realistic`, `dynamic`, `cinematic`
- Validates frames with Python
- Quantizes and sharpens frames when needed
- Exports a combined sprite sheet, individual frames, and metadata

## Requirements

- Node.js 18+
- Python 3
- A local Stable Diffusion WebUI compatible with the AUTOMATIC1111 API

Default API endpoint:

```text
http://127.0.0.1:7860
```

## Setup

```powershell
cd "C:\Users\dap_p\Documents\Projetos\creator pixel art\sprite-agent"
npm install
npm run setup
```

If needed, edit [.env](.env) and confirm:

```ini
SD_API_URLS=http://127.0.0.1:7860,http://127.0.0.1:7861
SD_CANVAS_SIZE=256
SD_STEPS=24
SD_CFG_SCALE=7.5
SD_SAMPLER=Euler
SPRITE_FRAME_SIZE=64
```

## Run

```powershell
node agent/index.js --character wizard --frames 12 --motion-style cinematic
```

Examples:

```powershell
node agent/index.js --character wizard
node agent/index.js --character warrior --frames 8 --motion-style realistic
node agent/index.js --character rogue --directions 8 --frames 12 --motion-style dynamic
node agent/index.js --doctor
```

For AUTOMATIC1111 and many Forge installs, start the WebUI with API mode enabled, for example:

```powershell
webui-user.bat --api
```

If your backend is not on the same machine or uses a different port, set `SD_API_URLS` in `.env` to the full base URL(s) the app should probe.

## Output

Generated assets are stored under:

```text
output/<character>/
  sprite.png
  frames/
  meta.json
  generation-manifest.json
```

The pipeline also produces a Godot-compatible `.tres` file in the same folder.

## Pipeline

1. Build a character profile and motion prompt
2. Generate each directional frame through local Stable Diffusion
3. Remove the chroma-key background and resize frames with nearest-neighbor
4. Validate and optionally repair frame quality
5. Export a final sprite sheet and metadata

## Prompt strategy

The prompt builder keeps character identity consistent by repeating:

- core outfit and silhouette
- motion phase per frame
- same seed across all frames
- strict pixel-art constraints

Negative prompt defaults to:

```text
blurry, smooth shading, realistic, 3d render, soft shadows, painterly, extra limbs, duplicate body parts, inconsistent face, background scenery, text, watermark, low contrast, photorealistic
```

## Notes

- The pipeline uses a chroma-key background and removes it after generation to produce transparency.
- Validation requires Pillow, NumPy, and SciPy.
- The local Stable Diffusion WebUI must be running before you start generation.
