#!/usr/bin/env python3
"""Update all CSV image paths to use slide images"""
import csv
import re
from pathlib import Path

base = Path(__file__).parent
csv_file = base / "answers" / "manual_questions_template.csv"
img_dir = base / "extracted_images"
log_file = base / "image_update_log.txt"

log_lines = []
log_lines.append("=" * 60)
log_lines.append("Updating CSV with slide images")
log_lines.append("=" * 60)

# Build mapping: (test_id, slide_num) -> image_file
mapping = {}
pattern = re.compile(r'CompEditDone Class Test (\d+)_slide_(\d+)_img_\d+\.(jpg|png|jpeg)', re.I)

img_files = list(img_dir.glob("CompEditDone Class Test *_slide_*_img_*.*"))
log_lines.append(f"\nFound {len(img_files)} total image files")

for img_file in img_files:
    m = pattern.match(img_file.name)
    if m:
        test_id = f"TEST{m.group(1)}"
        slide_num = int(m.group(2))
        key = (test_id, slide_num)
        if key not in mapping:
            mapping[key] = img_file

log_lines.append(f"Mapped {len(mapping)} test/slide combinations")
log_lines.append(f"\nSample mappings:")
for i, (key, img) in enumerate(list(mapping.items())[:5]):
    log_lines.append(f"  {key[0]} Slide {key[1]}: {img.name}")

# Read CSV
rows = []
with open(csv_file, 'r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    fieldnames = reader.fieldnames
    for row in reader:
        rows.append(row)

log_lines.append(f"\nRead {len(rows)} rows from CSV")

# Update image paths
updated = 0
for row in rows:
    test_id = row['test_id']
    q_num = int(row['question_number'])
    slide_num = q_num + 1  # Q1 = Slide 2, Q2 = Slide 3, etc.
    
    key = (test_id, slide_num)
    if key in mapping:
        new_path = f"extracted_images/{mapping[key].name}"
        old_path = row['image_path']
        
        # Normalize old path for comparison (handle both absolute and relative)
        old_basename = Path(old_path).name if old_path else ""
        new_basename = mapping[key].name
        
        if old_basename != new_basename:
            row['image_path'] = new_path
            updated += 1
            if updated <= 20:
                log_lines.append(f"  {test_id} Q{q_num} (Slide {slide_num}): {old_basename} -> {new_basename}")

# Write updated CSV
if updated > 0:
    with open(csv_file, 'w', encoding='utf-8', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
    
    log_lines.append(f"\n{'=' * 60}")
    log_lines.append(f"SUCCESS: Updated {updated} image paths in CSV")
    log_lines.append(f"{'=' * 60}")
else:
    log_lines.append(f"\nWARNING: No updates made!")
    log_lines.append(f"Found {len(mapping)} slide images but matched {updated} questions.")

# Write log
with open(log_file, 'w', encoding='utf-8') as f:
    f.write('\n'.join(log_lines))

# Print to console
print('\n'.join(log_lines))
print(f"\nLog saved to: {log_file}")











