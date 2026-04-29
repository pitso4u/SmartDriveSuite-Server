import csv
from pathlib import Path

base = Path(__file__).parent
csv_file = base / "answers" / "manual_questions_template.csv"

# Find the controls image - TEST1 Q2 is controls, which is slide 3 (Q2 = slide 3)
img_dir = base / "extracted_images"

# Look for the controls diagram image - typically on slide 3 of TEST1
controls_image = None
for img_file in img_dir.glob("CompEditDone Class Test 1_slide_3_img_*.*"):
    controls_image = img_file
    break

# If not found, try slide 2
if not controls_image:
    for img_file in img_dir.glob("CompEditDone Class Test 1_slide_2_img_*.*"):
        controls_image = img_file
        break

# If still not found, use any TEST1 image
if not controls_image:
    test1_images = list(img_dir.glob("CompEditDone Class Test 1_slide_*_img_*.*"))
    if test1_images:
        controls_image = test1_images[0]

if not controls_image:
    print("ERROR: Could not find controls image!")
    exit(1)

controls_path = f"extracted_images/{controls_image.name}"
print(f"Using controls image: {controls_image.name}")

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
        if row['image_path'] != controls_path:
            row['image_path'] = controls_path
            updated += 1
            if updated <= 10:
                print(f"Updated {row['test_id']} Q{row['question_number']}: {row['image_path']}")

# Write back
with open(csv_file, 'w', encoding='utf-8', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(rows)

print(f"\nDone! Updated {updated} controls questions to use: {controls_path}")

