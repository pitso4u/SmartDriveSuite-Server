#!/usr/bin/env python3
"""Directly update CSV image paths"""
import csv
import re
import sys
from pathlib import Path

base = Path(__file__).parent
csv_file = base / "answers" / "manual_questions_template.csv"
img_dir = base / "extracted_images"

sys.stderr.write("Starting update...\n")
sys.stderr.flush()

# Build mapping: (test_id, slide_num) -> image_file
mapping = {}
pattern = re.compile(r'CompEditDone Class Test (\d+)_slide_(\d+)_img_\d+\.(jpg|png)', re.I)

img_files = list(img_dir.glob("CompEditDone Class Test *_slide_*_img_*.*"))
sys.stderr.write(f"Found {len(img_files)} image files\n")
sys.stderr.flush()

for img_file in img_files:
    m = pattern.match(img_file.name)
    if m:
        test_id = f"TEST{m.group(1)}"
        slide_num = int(m.group(2))
        key = (test_id, slide_num)
        if key not in mapping:
            mapping[key] = img_file

sys.stderr.write(f"Mapped {len(mapping)} test/slide combinations\n")
sys.stderr.flush()

# Read and update CSV
rows = []
updated = 0
with open(csv_file, 'r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    fieldnames = reader.fieldnames
    for row in reader:
        test_id = row['test_id']
        q_num = int(row['question_number'])
        slide_num = q_num + 1  # Q1 = Slide 2
        
        key = (test_id, slide_num)
        if key in mapping:
            new_path = f"extracted_images/{mapping[key].name}"
            old_path = row['image_path']
            if old_path != new_path:
                row['image_path'] = new_path
                updated += 1
                if updated <= 10:
                    sys.stderr.write(f"Updated {test_id} Q{q_num} (Slide {slide_num}): {mapping[key].name}\n")
                    sys.stderr.flush()
        rows.append(row)

# Write back
with open(csv_file, 'w', encoding='utf-8', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(rows)

sys.stderr.write(f"Done! Updated {updated} image paths in CSV\n")
sys.stderr.flush()
print(f"Updated {updated} image paths")

