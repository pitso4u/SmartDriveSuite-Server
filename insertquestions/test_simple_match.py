#!/usr/bin/env python3
"""Simple test to verify image matching logic"""

import sys
from pathlib import Path
import re

BASE_DIR = Path(__file__).parent
IMAGES_DIR = BASE_DIR / "extracted_images"
CSV_FILE = BASE_DIR / "answers" / "manual_questions_template.csv"

# Test: Find image for TEST3, question 41 (should be slide 42)
test_id = "TEST3"
question_num = 41
slide_num = question_num + 1  # Question 1 = Slide 2, so Q41 = Slide 42

print(f"Looking for: {test_id} Question {question_num} (Slide {slide_num})")
print()

# Find matching image
pattern = re.compile(rf'CompEditDone Class Test 3_slide_{slide_num}_img_\d+\.(jpg|png)', re.IGNORECASE)
matching_files = [f for f in IMAGES_DIR.glob(f"CompEditDone Class Test 3_slide_{slide_num}_img_*.*") if pattern.match(f.name)]

print(f"Found {len(matching_files)} matching image(s):")
for f in matching_files:
    print(f"  {f.name}")
    relative_path = f"extracted_images/{f.name}"
    print(f"  Relative path: {relative_path}")











