"""Resize the generated project previews to a web-friendly 1000x540 JPEG."""

from pathlib import Path

from PIL import Image

PREVIEWS = Path(__file__).resolve().parent.parent / "assets" / "previews"

for path in sorted(PREVIEWS.glob("*.jpg")):
    with Image.open(path) as image:
        image = image.convert("RGB").resize((1000, 540), Image.LANCZOS)
        image.save(path, "JPEG", quality=82, optimize=True, progressive=True)
    print(f"{path.name}: {path.stat().st_size // 1024} KB")
