#!/usr/bin/env python3
import csv
from pathlib import Path

base = Path(__file__).parent
csv_file = base / "answers" / "manual_questions_template.csv"
img_dir = base / "extracted_images"

# Find controls image
controls_img = None
for f in img_dir.glob("CompEditDone Class Test 1_slide_3_img_*.*"):
    controls_img = f
    break

if not controls_img:
    print("ERROR: No controls image found!")
    exit(1)

controls_path = f"extracted_images/{controls_img.name}"
print(f"Controls image: {controls_img.name}")

# Process CSV
with open(csv_file, 'r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    fieldnames = reader.fieldnames
    rows = list(reader)

updated = 0
for row in rows:
    if row['category'] == 'controls':
        if row['image_path'] != controls_path:
            row['image_path'] = controls_path
            updated += 1

with open(csv_file, 'w', encoding='utf-8', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(rows)

print(f"Updated {updated} controls questions to use: {controls_path}")











