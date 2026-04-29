"""
Fix and clean up the manual_questions_template.csv file.
Removes duplicate characters and attempts to clean up formatting issues.
"""

import re
import csv
from pathlib import Path

def remove_duplicate_chars(text: str) -> str:
    """Remove duplicate consecutive characters from PDF extraction."""
    if not text:
        return text
    
    result = text
    
    # First, handle spaced-out duplicates like "t d e e l v e i p c h e"
    # Remove spaces between duplicate characters
    result = re.sub(r'(\w)\s+\1', r'\1\1', result)
    # Do this multiple times to catch cascading patterns
    for _ in range(3):
        result = re.sub(r'(\w)\s+\1', r'\1\1', result)
    
    # Step 1: Reduce sequences of 4+ identical chars by half
    prev_result = ""
    passes = 0
    while prev_result != result and passes < 5:
        prev_result = result
        result = re.sub(r'(.)\1{3,}', 
                       lambda m: m.group(1) * (len(m.group(0)) // 2) 
                       if len(m.group(0)) % 2 == 0 else m.group(0), 
                       result)
        passes += 1
    
    # Step 2: Handle pairs more carefully - only if word appears duplicated
    def fix_word(match):
        word = match.group(0)
        if len(word) < 2:
            return word
        pairs_count = len(re.findall(r'(.)\1', word))
        if pairs_count >= len(word) / 2:
            return re.sub(r'(.)\1', r'\1', word)
        return word
    
    result = re.sub(r'[a-zA-Z]+', fix_word, result)
    
    # Clean up extra spaces
    result = re.sub(r'\s+', ' ', result)
    result = result.strip()
    
    return result

def clean_question_text(text: str) -> str:
    """Clean up question text."""
    if not text:
        return text
    
    # Remove duplicate characters
    text = remove_duplicate_chars(text)
    
    # Fix common issues
    text = text.replace('..', '.')
    text = text.replace('...', '...')
    text = text.replace('  ', ' ')
    
    # Remove patterns like "TEST 4" or "ROAD SIGNS" that got mixed in
    text = re.sub(r'\bTEST\s*\d+\b', '', text, flags=re.IGNORECASE)
    text = re.sub(r'\bROAD\s*SIGNS\b', '', text, flags=re.IGNORECASE)
    
    # Fix patterns like "( ( 1 1 1 1 ) 1 )" or "w w h h i i le le"
    # These are severely duplicated patterns
    text = re.sub(r'\(\s*\(\s*(\d+)\s+\1\s+\1\s+\1\s*\)\s+\1\s*\)', r'(\1)', text)
    text = re.sub(r'(\w)\s+\1\s+(\w)\s+\2\s+(\w)\s+\3', lambda m: m.group(1) + m.group(2) + m.group(3), text)
    
    # Clean up spacing around punctuation
    text = re.sub(r'\s+([,.!?;:])', r'\1', text)
    text = re.sub(r'([,.!?;:])\s*([,.!?;:])', r'\1\2', text)
    
    return text.strip()

def fix_csv_file(input_path: Path, output_path: Path = None):
    """Fix the CSV file."""
    if output_path is None:
        output_path = input_path
    
    rows = []
    
    with open(input_path, 'r', encoding='utf-8') as f:
        reader = csv.reader(f)
        header = next(reader)
        rows.append(header)
        
        for row in reader:
            if len(row) < 3:
                continue
            
            test_id = row[0]
            question_number = row[1]
            question_text = row[2] if len(row) > 2 else ""
            
            # Clean the question text
            cleaned_text = clean_question_text(question_text)
            
            # Create new row (preserve all columns)
            new_row = [test_id, question_number, cleaned_text]
            # Add remaining columns if they exist
            if len(row) > 3:
                new_row.extend(row[3:])
            else:
                # Pad with empty strings to match header length
                new_row.extend([''] * (len(header) - 3))
            
            rows.append(new_row)
    
    # Write fixed CSV
    with open(output_path, 'w', encoding='utf-8', newline='') as f:
        writer = csv.writer(f)
        writer.writerows(rows)
    
    print(f"Fixed CSV saved to: {output_path}")
    print(f"Processed {len(rows) - 1} questions")

if __name__ == "__main__":
    base = Path(__file__).parent
    csv_file = base / "answers" / "manual_questions_template.csv"
    
    if csv_file.exists():
        print(f"Fixing {csv_file}...")
        fix_csv_file(csv_file)
    else:
        print(f"File not found: {csv_file}")

