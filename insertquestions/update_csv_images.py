"""
Update CSV with slide image paths
"""
import csv
import re
from pathlib import Path

BASE_DIR = Path(__file__).parent
CSV_FILE = BASE_DIR / "answers" / "manual_questions_template.csv"
IMAGES_DIR = BASE_DIR / "extracted_images"
OUTPUT_FILE = BASE_DIR / "update_results.txt"

def main():
    results = []
    results.append("=" * 60)
    results.append("Updating CSV with slide images")
    results.append("=" * 60)
    
    # Find all slide images
    pattern = re.compile(r'CompEditDone Class Test (\d+)_slide_(\d+)_img_(\d+)\.(jpg|png|jpeg|gif)', re.IGNORECASE)
    images_by_test_slide = {}
    
    image_files = list(IMAGES_DIR.glob("CompEditDone Class Test *_slide_*_img_*.*"))
    results.append(f"\nFound {len(image_files)} slide image files")
    
    for image_file in image_files:
        match = pattern.match(image_file.name)
        if match:
            test_num = int(match.group(1))
            slide_num = int(match.group(2))
            test_id = f"TEST{test_num}"
            key = (test_id, slide_num)
            
            if key not in images_by_test_slide:
                images_by_test_slide[key] = []
            images_by_test_slide[key].append(image_file)
    
    results.append(f"Organized into {len(images_by_test_slide)} test/slide combinations")
    results.append(f"\nSample mappings:")
    for i, (key, files) in enumerate(list(images_by_test_slide.items())[:5]):
        results.append(f"  {key[0]} Slide {key[1]}: {files[0].name}")
    
    # Read CSV
    rows = []
    with open(CSV_FILE, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        rows = list(reader)
    
    results.append(f"\nRead {len(rows)} rows from CSV")
    
    # Update image paths
    updated_count = 0
    for row in rows:
        test_id = row['test_id']
        question_number = int(row['question_number'])
        slide_num = question_number + 1  # Q1 = Slide 2, Q2 = Slide 3, etc.
        
        key = (test_id, slide_num)
        if key in images_by_test_slide:
            # Use first image found
            image_file = images_by_test_slide[key][0]
            relative_path = f"extracted_images/{image_file.name}"
            
            old_path = row['image_path']
            # Check if update is needed (normalize paths for comparison)
            old_basename = Path(old_path).name if old_path else ""
            new_basename = image_file.name
            
            if old_basename != new_basename:
                row['image_path'] = relative_path
                updated_count += 1
                if updated_count <= 20:  # Log first 20 updates
                    results.append(f"  {test_id} Q{question_number} (Slide {slide_num}): {old_basename} -> {new_basename}")
    
    # Write updated CSV
    if updated_count > 0:
        with open(CSV_FILE, 'w', encoding='utf-8', newline='') as f:
            fieldnames = ['test_id', 'question_number', 'category', 'question_text', 'correct_option', 
                         'image_path', 'option_a', 'option_b', 'option_c', 'notes']
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(rows)
        
        results.append(f"\n{'=' * 60}")
        results.append(f"SUCCESS: Updated {updated_count} image paths in CSV")
        results.append(f"{'=' * 60}")
    else:
        results.append(f"\nWARNING: No updates made. Found {len(images_by_test_slide)} slide images but matched {updated_count} questions.")
        results.append("This might mean the slide numbers don't match the question numbers.")
    
    # Write results
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        f.write('\n'.join(results))
    
    # Also print to console
    print('\n'.join(results))
    print(f"\nResults saved to: {OUTPUT_FILE}")

if __name__ == "__main__":
    main()











