"""
Update CSV with slide image paths - simpler version
"""
import csv
import re
from pathlib import Path

BASE_DIR = Path(__file__).parent
CSV_FILE = BASE_DIR / "answers" / "manual_questions_template.csv"
IMAGES_DIR = BASE_DIR / "extracted_images"
LOG_FILE = BASE_DIR / "image_update_log.txt"

def main():
    import sys
    log_lines = []
    
    print("Starting image path update...", file=sys.stderr)
    print(f"CSV file: {CSV_FILE}", file=sys.stderr)
    print(f"Images directory: {IMAGES_DIR}", file=sys.stderr)
    
    # Find all slide images
    pattern = re.compile(r'CompEditDone Class Test (\d+)_slide_(\d+)_img_(\d+)\.(jpg|png|jpeg|gif)', re.IGNORECASE)
    images_by_test_slide = {}
    
    image_files = list(IMAGES_DIR.glob("CompEditDone Class Test *_slide_*_img_*.*"))
    print(f"Found {len(image_files)} slide image files", file=sys.stderr)
    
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
    
    print(f"Organized into {len(images_by_test_slide)} test/slide combinations", file=sys.stderr)
    log_lines.append(f"Found {len(images_by_test_slide)} test/slide combinations with images")
    
    # Read CSV
    rows = []
    with open(CSV_FILE, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        rows = list(reader)
    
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
            # Use relative path format: extracted_images/filename
            relative_path = f"extracted_images/{image_file.name}"
            
            old_path = row['image_path']
            # Update if path is different (handle both absolute and relative paths)
            old_path_normalized = old_path.replace('\\', '/').replace('C:/Users/sam/OneDrive/Desktop/SmartDriveSuite/Server/insertquestions/', '').replace('C:\\Users\\sam\\OneDrive\\Desktop\\SmartDriveSuite\\Server\\insertquestions\\', '')
            if old_path_normalized != relative_path:
                row['image_path'] = relative_path
                updated_count += 1
                log_lines.append(f"{test_id} Q{question_number} (Slide {slide_num}): {old_path} -> {relative_path}")
                if updated_count <= 10:  # Print first 10 updates
                    print(f"{test_id} Q{question_number} (Slide {slide_num}): {relative_path}", file=sys.stderr)
    
    # Write updated CSV
    if updated_count > 0:
        with open(CSV_FILE, 'w', encoding='utf-8', newline='') as f:
            fieldnames = ['test_id', 'question_number', 'category', 'question_text', 'correct_option', 
                         'image_path', 'option_a', 'option_b', 'option_c', 'notes']
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(rows)
        
        log_lines.append(f"\nUpdated {updated_count} image paths in CSV")
    else:
        log_lines.append(f"\nNo updates made. Found {len(images_by_test_slide)} slide images.")
    
    # Write log
    with open(LOG_FILE, 'w', encoding='utf-8') as f:
        f.write('\n'.join(log_lines))
    
    import sys
    print(f"Done! Updated {updated_count} image paths. See {LOG_FILE} for details.", file=sys.stderr)
    print(f"Done! Updated {updated_count} image paths. See {LOG_FILE} for details.")

if __name__ == "__main__":
    main()

