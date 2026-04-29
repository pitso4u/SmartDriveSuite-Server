import sys
from pathlib import Path

BASE_DIR = Path(__file__).parent
IMAGES_DIR = BASE_DIR / "extracted_images"

# Test finding images
files = list(IMAGES_DIR.glob("CompEditDone Class Test *_slide_*_img_*.*"))
print(f"Found {len(files)} slide image files", file=sys.stderr, flush=True)
if files:
    print(f"Example: {files[0].name}", file=sys.stderr, flush=True)











