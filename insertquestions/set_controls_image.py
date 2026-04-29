import csv
from pathlib import Path

base = Path(__file__).parent
csv_file = base / "answers" / "manual_questions_template.csv"
img_dir = base / "extracted_images"

# Find the controls diagram image - TEST1 slide 3 (Q2 = slide 3)
controls_image = None
for img_file in img_dir.glob("CompEditDone Class Test 1_slide_3_img_*.*"):
    controls_image = img_file
    break

if not controls_image:
    print("ERROR: Controls image not found!")
    exit(1)

controls_path = f"extracted_images/{controls_image.name}"
print(f"Using controls image: {controls_image.name}")
print(f"Path: {controls_path}\n")

# Read CSV
rows = []
with open(csv_file, 'r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    fieldnames = reader.fieldnames
    for row in reader:
        rows.append(row)

# Update all controls questions
updated = 0
for row in rows:
    if row['category'] == 'controls':
        old_path = row['image_path']
        if old_path != controls_path:
            row['image_path'] = controls_path
            updated += 1
            if updated <= 10:
                print(f"Updated {row['test_id']} Q{row['question_number']}: {old_path} -> {controls_path}")

# Write back
with open(csv_file, 'w', encoding='utf-8', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(rows)

print(f"\n{'='*60}")
print(f"SUCCESS: Updated {updated} controls questions")
print(f"All controls questions now use: {controls_path}")
print(f"{'='*60}")











