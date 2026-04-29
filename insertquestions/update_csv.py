import csv
import re
import sys
from pathlib import Path

base = Path(__file__).parent
csv_file = base / "answers" / "manual_questions_template.csv"
img_dir = base / "extracted_images"
log_file = base / "update_log.txt"

log = []

# Build mapping
mapping = {}
pattern = re.compile(r'CompEditDone Class Test (\d+)_slide_(\d+)_img_\d+\.(jpg|png)', re.I)

img_files = list(img_dir.glob("CompEditDone Class Test *_slide_*_img_*.*"))
log.append(f"Found {len(img_files)} image files")

for img_file in img_files:
    m = pattern.match(img_file.name)
    if m:
        test_id = f"TEST{m.group(1)}"
        slide_num = int(m.group(2))
        key = (test_id, slide_num)
        if key not in mapping:
            mapping[key] = img_file

log.append(f"Mapped {len(mapping)} test/slide combinations")

# Read CSV
rows = []
with open(csv_file, 'r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    fieldnames = reader.fieldnames
    for row in reader:
        rows.append(row)

log.append(f"Read {len(rows)} rows from CSV")

# Update
updated = 0
for row in rows:
    test_id = row['test_id']
    q_num = int(row['question_number'])
    slide_num = q_num + 1
    key = (test_id, slide_num)
    if key in mapping:
        new_path = f"extracted_images/{mapping[key].name}"
        old_name = Path(row['image_path']).name
        if old_name != mapping[key].name:
            row['image_path'] = new_path
            updated += 1
            if updated <= 10:
                log.append(f"Updated {test_id} Q{q_num} (Slide {slide_num}): {old_name} -> {mapping[key].name}")

# Write
with open(csv_file, 'w', encoding='utf-8', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(rows)

log.append(f"\nDone! Updated {updated} image paths")

# Write log and print
log_text = '\n'.join(log)
with open(log_file, 'w', encoding='utf-8') as f:
    f.write(log_text)
print(log_text)
sys.stdout.flush()
