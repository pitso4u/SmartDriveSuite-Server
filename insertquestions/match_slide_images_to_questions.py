"""
Match slide images to questions in the CSV template.
Since we skip first and last slides, slide 2 = question 1, slide 3 = question 2, etc.
"""

import csv
import re
from pathlib import Path
from collections import defaultdict

# Base directories
BASE_DIR = Path(__file__).parent
CSV_FILE = BASE_DIR / "answers" / "manual_questions_template.csv"
IMAGES_DIR = BASE_DIR / "extracted_images"
OUTPUT_CSV = BASE_DIR / "answers" / "manual_questions_template.csv"

# Map test IDs to PowerPoint file names
TEST_TO_PPTX = {
    "TEST1": "CompEditDone Class Test 1",
    "TEST2": "CompEditDone Class Test 2",
    "TEST3": "CompEditDone Class Test 3",
    "TEST4": "CompEditDone Class Test 4",
    "TEST5": "CompEditDone Class Test 5",
}

def find_slide_images():
    """Find all slide images and organize them by test and slide number."""
    images_by_test_slide = defaultdict(list)
    
    # Pattern: CompEditDone Class Test X_slide_Y_img_Z.ext
    pattern = re.compile(r'CompEditDone Class Test (\d+)_slide_(\d+)_img_(\d+)\.(jpg|png|jpeg|gif)', re.IGNORECASE)
    
    for image_file in IMAGES_DIR.glob("CompEditDone Class Test *_slide_*_img_*.*"):
        match = pattern.match(image_file.name)
        if match:
            test_num = int(match.group(1))
            slide_num = int(match.group(2))
            img_num = int(match.group(3))
            ext = match.group(4)
            
            test_id = f"TEST{test_num}"
            images_by_test_slide[(test_id, slide_num)].append({
                'path': image_file,
                'img_num': img_num,
                'ext': ext
            })
    
    # Sort images by img_num for each slide (in case there are multiple images per slide)
    for key in images_by_test_slide:
        images_by_test_slide[key].sort(key=lambda x: x['img_num'])
    
    return images_by_test_slide

def slide_to_question_number(slide_num):
    """
    Convert slide number to question number.
    Since we skip first and last slides:
    - Slide 2 = Question 1
    - Slide 3 = Question 2
    - etc.
    """
    # Slide 1 is skipped, so slide 2 becomes question 1
    if slide_num <= 1:
        return None
    return slide_num - 1

def update_csv_with_slide_images():
    """Update CSV with slide image paths."""
    
    # Find all slide images
    images_by_test_slide = find_slide_images()
    
    print(f"Found slide images for {len(images_by_test_slide)} test/slide combinations")
    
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
        
        # Calculate which slide this question corresponds to
        # Question 1 = Slide 2, Question 2 = Slide 3, etc.
        slide_num = question_number + 1
        
        # Find image for this test and slide
        key = (test_id, slide_num)
        if key in images_by_test_slide:
            # Use the first image (or you could use img_num to select specific one)
            image_info = images_by_test_slide[key][0]
            image_path = image_info['path']
            
            # Convert to relative path for CSV
            # Format: extracted_images/CompEditDone Class Test X_slide_Y_img_Z.ext
            relative_path = f"extracted_images/{image_path.name}"
            
            # Update the row
            old_path = row['image_path']
            row['image_path'] = relative_path
            
            if old_path != relative_path:
                updated_count += 1
                print(f"  {test_id} Q{question_number} (Slide {slide_num}): {old_path} -> {relative_path}")
        else:
            # No image found for this question
            if row['image_path']:
                print(f"  {test_id} Q{question_number} (Slide {slide_num}): No slide image found, keeping existing: {row['image_path']}")
    
    # Write updated CSV
    if updated_count > 0:
        with open(OUTPUT_CSV, 'w', encoding='utf-8', newline='') as f:
            fieldnames = ['test_id', 'question_number', 'category', 'question_text', 'correct_option', 
                         'image_path', 'option_a', 'option_b', 'option_c', 'notes']
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(rows)
        
        print(f"\n{'='*60}", flush=True)
        print(f"Updated {updated_count} image paths in CSV", flush=True)
        print(f"Output: {OUTPUT_CSV}", flush=True)
        print(f"{'='*60}", flush=True)
    else:
        print(f"\nNo image paths were updated. Found {len(images_by_test_slide)} slide images but matched {updated_count} questions.", flush=True)

if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(line_buffering=True)  # Force line buffering
    
    print("=" * 60, flush=True)
    print("Matching slide images to questions", flush=True)
    print("=" * 60, flush=True)
    print(f"CSV file: {CSV_FILE}", flush=True)
    print(f"Images directory: {IMAGES_DIR}", flush=True)
    print(f"CSV exists: {CSV_FILE.exists()}", flush=True)
    print(f"Images dir exists: {IMAGES_DIR.exists()}", flush=True)
    print(flush=True)
    
    try:
        update_csv_with_slide_images()
    except Exception as e:
        import traceback
        print(f"ERROR: {e}", flush=True)
        traceback.print_exc()
        sys.exit(1)

